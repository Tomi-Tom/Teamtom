import { describe, expect, it } from 'vitest';

import type { MessageServeur, VueSalon } from './protocole.js';
import { genererCode, normaliserCode } from './protocole.js';
import { DELAI_LIBERER_MS, Salon } from './salon.js';

let t = 1_000;
const neuf = () => new Salon('KZQB', { maintenant: () => t, graine: () => 5 });

let n = 0;
class Tel {
  recus: MessageServeur[] = [];
  cx = `t${++n}`;
  constructor(readonly s: Salon) {
    s.connecter(this.cx, (m) => this.recus.push(JSON.parse(JSON.stringify(m)) as MessageServeur));
  }
  dire(m: unknown) {
    this.s.recevoir(this.cx, m);
    return this;
  }
  jouer(action: unknown) {
    return this.dire({ t: 'jouer', action });
  }
  get vue(): VueSalon {
    const e = this.recus.filter((m) => m.t === 'etat').at(-1);
    if (e?.t !== 'etat') throw new Error('pas de vue');
    return e.vue;
  }
  get jeton() {
    const b = this.recus.find((m) => m.t === 'bienvenue');
    return b?.t === 'bienvenue' ? b.jeton : '';
  }
  get erreur() {
    const e = this.recus.filter((m) => m.t === 'erreur').at(-1);
    return e?.t === 'erreur' ? e.code : null;
  }
}
const deux = (s = neuf()) => {
  const a = new Tel(s).dire({ t: 'entrer', nom: 'Léa' });
  const b = new Tel(s).dire({ t: 'entrer', nom: 'Tom' });
  return { s, a, b, tels: [a, b] as const };
};

describe('entrer', () => {
  it('la partie commence à deux, le troisième est refusé', () => {
    const s = neuf();
    const a = new Tel(s).dire({ t: 'entrer', nom: 'Léa' });
    expect(a.vue).toMatchObject({ moi: 0, partie: null });
    const b = new Tel(s).dire({ t: 'entrer', nom: 'Tom' });
    expect(b.vue.moi).toBe(1);
    expect(a.vue.partie?.phase).toBe('preparation');
    expect(new Tel(s).dire({ t: 'entrer', nom: 'Zoé' }).erreur).toBe('salon-plein');
  });

  it('refuse un prénom vide ou déjà pris', () => {
    const s = neuf();
    new Tel(s).dire({ t: 'entrer', nom: 'Léa' });
    expect(new Tel(s).dire({ t: 'entrer', nom: ' ' }).erreur).toBe('nom');
    expect(new Tel(s).dire({ t: 'entrer', nom: 'LEA' }).erreur).toBe('nom');
  });
});

describe('une partie complète, sans fuite', () => {
  it('se joue jusqu’au bout, et personne ne reçoit la team d’en face avant la fin', () => {
    const { a, b, tels } = deux();
    const teams = [a.vue.partie!.joueurs[0].team!, b.vue.partie!.joueurs[1].team!];
    a.jouer({ t: 'pret' });
    b.jouer({ t: 'pret' });
    for (let i = 0; a.vue.partie!.phase !== 'fini' && i < 100; i++) {
      const p = a.vue.partie!;
      const [act, face] = [tels[p.actif], tels[p.actif === 0 ? 1 : 0]];
      if (p.phase === 'proposer') act.jouer({ t: 'proposer', nom: `Perso ${i}` });
      else if (p.phase === 'juger') face.jouer({ t: 'juger', verdict: i % 3 ? 'dedans' : 'dehors' });
      else if (p.phase === 'deviner') act.jouer({ t: 'deviner', texte: 'ceux qui volent' });
      else if (p.phase === 'valider') face.jouer({ t: 'valider', juste: p.tour >= 4 && p.actif === 0 });
    }
    expect(a.vue.partie!.phase).toBe('fini');
    expect(a.vue.partie!.joueurs.map((j) => j.team)).toEqual(teams);
    tels.forEach((tel, c) => {
      for (const m of tel.recus) if (m.t === 'etat' && m.vue.partie?.phase !== 'fini') expect(JSON.stringify(m)).not.toContain(teams[1 - c]!);
    });
  });

  it('ignore les messages faux ou hors tour sans changer la partie', () => {
    const { a, b } = deux();
    const avant = JSON.stringify(a.vue.partie);
    for (const x of [null, 3, { t: 'jouer' }, { t: 'jouer', action: { t: 'juger', verdict: 'peut-être' } }, { t: 'jouer', action: { t: 'proposer', nom: 'X' } }, { t: 'niveau', niveau: 'tout' }, { t: '???' }]) {
      b.dire(x);
      expect(b.erreur).not.toBeNull();
    }
    expect(JSON.stringify(a.vue.partie)).toBe(avant);
  });
});

describe('perdre le réseau', () => {
  it('le jeton rend la place, un second onglet remplace le premier', () => {
    const { s, a, b } = deux();
    s.deconnecter(a.cx);
    expect(b.vue.membres[0]).toEqual({ nom: 'Léa', connecte: false });
    const a2 = new Tel(s).dire({ t: 'entrer', jeton: a.jeton });
    expect(a2.vue.moi).toBe(0);
    expect(b.vue.membres[0]!.connecte).toBe(true);
    new Tel(s).dire({ t: 'entrer', jeton: a.jeton });
    expect(a2.recus.at(-1)).toEqual({ t: 'adieu', raison: 'remplace' });
    s.deconnecter(a2.cx);
    expect(b.vue.membres[0]!.connecte).toBe(true);
  });

  it('la place d’un absent se libère après un délai, pas avant', () => {
    const { s, a, b } = deux();
    s.deconnecter(a.cx);
    b.dire({ t: 'liberer' });
    expect(b.erreur).toBe('message');
    t += DELAI_LIBERER_MS;
    s.tic();
    expect(b.vue.peutLiberer).toBe(true);
    b.dire({ t: 'liberer' });
    expect(b.vue).toMatchObject({ partie: null, moi: 1 });
    expect(new Tel(s).dire({ t: 'entrer', jeton: a.jeton }).erreur).toBe('jeton-inconnu');
    new Tel(s).dire({ t: 'entrer', nom: 'Zoé' });
    expect(b.vue.partie!.joueurs.map((j) => j.nom)).toEqual(['Zoé', 'Tom']);
  });

  it('partir libère la place tout de suite ; le salon se recharge depuis son état', () => {
    const { s, a, b } = deux();
    const copie = new Salon('KZQB', { maintenant: () => t }, s.serialiser());
    expect(new Tel(copie).dire({ t: 'entrer', jeton: b.jeton }).vue.partie).toEqual(b.vue.partie);
    a.dire({ t: 'partir' });
    expect(a.recus.at(-1)).toEqual({ t: 'adieu', raison: 'parti' });
    expect(b.vue.membres).toEqual([null, { nom: 'Tom', connecte: true }]);
  });
});

it('les codes se lisent à voix haute et se tapent de travers', () => {
  for (let i = 0; i < 200; i++) expect(normaliserCode(genererCode())).not.toBeNull();
  expect(normaliserCode(' kz-qb ')).toBe('KZQB');
  expect(normaliserCode('KIOB')).toBeNull();
});

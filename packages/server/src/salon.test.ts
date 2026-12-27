import { describe, expect, it } from 'vitest';

import { EDITION, OPTIONS_DEFAUT, OPTIONS_ORIGINE, TEAM_MAX, trouverTeam } from '@teamtom/engine';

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

describe('les réglages en ligne', () => {
  const neuve = (s: Salon, nom: string) => new Tel(s).dire({ t: 'entrer', nom, edition: EDITION });
  const reglages = (options: object, niveau = 'tout') => ({ t: 'reglages', niveau, options });
  const enFace = (v: VueSalon) => v.partie!.joueurs[v.moi === 0 ? 1 : 0];

  it('le salon les applique et ne croit pas ce qui n’est pas prévu', () => {
    const s = neuf();
    const a = neuve(s, 'Léa').dire(reglages({ donne: 'trois', essais: 99, sans: ['nom'], pirate: true }, 'corse'));
    expect(a.vue).toMatchObject({ niveau: 'corse', options: { ...OPTIONS_DEFAUT, donne: 'trois', sans: ['nom'] } });
    a.dire(reglages({}, 'impossible'));
    expect(a.erreur).toBe('message');
    const b = neuve(s, 'Tom');
    expect(a.vue.partie).toMatchObject({ niveau: 'corse', options: { donne: 'trois' } });
    b.dire(reglages({ donne: 'tirage' }));
    expect(b.erreur).toBe('message');
    expect(b.vue.partie!.options.donne).toBe('trois');
  });

  it('une sur trois : ni les cartes ni le choix ne passent en face, et on ne prend pas la carte d’un autre', () => {
    const s = neuf();
    const a = neuve(s, 'Léa').dire(reglages({ donne: 'trois', indice: 5 }));
    const b = neuve(s, 'Tom');
    const cartes = a.vue.partie!.joueurs[0].choix;
    expect(cartes).toHaveLength(3);
    b.jouer({ t: 'choisir', id: cartes[0] });
    expect(b.erreur).toBe('moteur');
    a.jouer({ t: 'choisir', id: cartes[0] }).jouer({ t: 'pret' });
    b.jouer({ t: 'choisir', id: b.vue.partie!.joueurs[1].choix[0] }).jouer({ t: 'pret' });
    expect(b.vue.partie!.phase).toBe('proposer');
    const tels = [a, b] as const;
    for (let i = 0; a.vue.partie!.tour < 6; i++) {
      const p = a.vue.partie!;
      const [act, face] = [tels[p.actif], tels[p.actif === 0 ? 1 : 0]];
      expect(enFace(a.vue).indice === null).toBe(p.tour < 5);
      if (p.phase === 'proposer') act.jouer({ t: 'proposer', nom: `Perso ${i}` });
      else if (p.phase === 'juger') face.jouer({ t: 'juger', verdict: 'dedans' });
      else act.jouer({ t: 'passer' });
    }
    const tout = JSON.stringify(b.recus);
    for (const id of cartes) {
      expect(tout).not.toContain(id);
      expect(tout).not.toContain(trouverTeam(id)!.texte);
    }
    expect(enFace(b.vue).indice).toBe(trouverTeam(cartes[0]!)!.famille);
  });

  it('une team écrite est nettoyée, bornée, et reste secrète jusqu’à la fin', () => {
    const s = neuf();
    const a = neuve(s, 'Léa').dire(reglages({ donne: 'libre' }));
    const b = neuve(s, 'Tom');
    a.jouer({ t: 'ecrire', texte: 'x'.repeat(900) });
    expect(a.erreur).toBe('message');
    a.jouer({ t: 'ecrire', texte: `qui adorent\u200b   les pamplemousses ${'vraiment '.repeat(9)}` }).jouer({ t: 'pret' });
    expect(a.vue.partie!.joueurs[0].texte).toMatch(/^adorent les pamplemousses vraiment/);
    expect(a.vue.partie!.joueurs[0].texte!.length).toBeLessThanOrEqual(TEAM_MAX);
    b.jouer({ t: 'ecrire', texte: 'ont une cape' }).jouer({ t: 'pret' });
    expect(JSON.stringify(b.recus)).not.toContain('pamplemousses');
    b.jouer({ t: 'abandonner' });
    expect(enFace(b.vue).texte).toContain('pamplemousses');
  });

  it('avec une page d’avant la mise à jour : que des teams qu’elle connaît, réglages d’origine, et l’autre est prévenu', () => {
    for (let g = 0; g < 60; g++) {
      const s = new Salon('KZQB', { maintenant: () => t, graine: () => g });
      const a = neuve(s, 'Léa').dire(reglages({ donne: 'libre', essais: 3 }));
      const vieille = new Tel(s).dire({ t: 'entrer', nom: 'Tom', v: 1 });
      expect(vieille.vue.partie!.options).toEqual(OPTIONS_ORIGINE);
      expect(trouverTeam(vieille.vue.partie!.joueurs[1].team)?.edition).toBe(1);
      expect(trouverTeam(a.vue.partie!.joueurs[0].team)?.edition).toBe(1);
      expect(a.vue.ancienne).toBe(true);
      // Une fois sa page rechargée, la manche suivante profite de tout.
      vieille.jouer({ t: 'pret' });
      a.jouer({ t: 'pret' }).jouer({ t: 'abandonner' });
      const neuveDeTom = new Tel(s).dire({ t: 'entrer', jeton: vieille.jeton, edition: EDITION });
      expect(a.vue.ancienne).toBe(false);
      neuveDeTom.jouer({ t: 'rejouer', niveau: 'tout', options: { donne: 'libre' } });
      expect(neuveDeTom.vue.partie).toMatchObject({ manche: 2, edition: EDITION, options: { donne: 'libre' } });
    }
  });

  it('une vieille page qui reprend une partie récente est priée de recharger, sans perdre la place', () => {
    const s = neuf();
    const a = neuve(s, 'Léa');
    neuve(s, 'Tom');
    expect(new Tel(s).dire({ t: 'entrer', jeton: a.jeton, v: 1 }).erreur).toBe('version');
    expect(new Tel(s).dire({ t: 'entrer', jeton: a.jeton, edition: EDITION }).vue.moi).toBe(0);
  });

  it('un salon rangé avant la mise à jour se réveille et se joue', () => {
    const { s, a, b } = deux();
    // Du JSON d'une autre époque : son type d'alors n'existe plus.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const e = JSON.parse(JSON.stringify(s.serialiser())) as any;
    delete e.options;
    for (const x of e.places) delete x.edition;
    delete e.partie.options;
    delete e.partie.edition;
    for (const j of e.partie.joueurs) for (const k of ['texte', 'choix', 'indice']) delete j[k];
    const reveil = new Salon('KZQB', { maintenant: () => t }, e);
    const b2 = new Tel(reveil).dire({ t: 'entrer', jeton: b.jeton, edition: EDITION }).jouer({ t: 'pret' });
    expect(b2.vue.partie).toMatchObject({ options: OPTIONS_ORIGINE, joueurs: [{ pret: false }, { pret: true }] });
    expect(b2.erreur).toBeNull();
    // Et la page restée ouverte pendant la mise à jour retrouve sa place, elle aussi.
    const a2 = new Tel(reveil).dire({ t: 'entrer', jeton: a.jeton, v: 1 }).jouer({ t: 'pret' });
    expect(a2.erreur).toBeNull();
    expect(a2.vue.partie!.phase).toBe('proposer');
  });
});

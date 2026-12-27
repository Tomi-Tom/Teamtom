/** La réserve élargie et les réglages : ce qu'ils changent, et ce qu'ils ne trahissent pas. */
import { describe, expect, it } from 'vitest';

import { CHOIX, OPTIONS_DEFAUT, OPTIONS_ORIGINE, lireOptions, type Options } from './options.js';
import { aQui, autre, completer, essaisRestants, gagnants, indiceDe, jouer, nouvellePartie, texteDe, vainqueur, vuePour, type Camp, type Partie } from './partie.js';
import { CLES_FAMILLES, TEAMS, trouverTeam, type Difficulte } from './teams.js';
import { TEAM_MAX, cle } from './texte.js';

const ouvrir = (o: Partial<Options>, graine = 4) => nouvellePartie(['Léa', 'Tom'], graine, 'tout', { ...OPTIONS_DEFAUT, ...o });
const prete = (o: Partial<Options>, graine = 4) => jouer(jouer(ouvrir(o, graine), 0, { t: 'pret' }), 1, { t: 'pret' });

let n = 0;
/** Un tour complet de celui qui joue : `essai` dit s'il tente la règle, et ce que ça donne. */
function tour(p: Partie, essai?: boolean): Partie {
  const c = p.actif;
  p = jouer(jouer(p, c, { t: 'proposer', nom: `Perso ${++n}` }), autre(c), { t: 'juger', verdict: 'dedans' });
  if (p.phase !== 'deviner') return p;
  if (essai === undefined) return jouer(p, c, { t: 'passer' });
  return jouer(jouer(p, c, { t: 'deviner', texte: 'ont une cape' }), autre(c), { t: 'valider', juste: essai });
}

describe('la réserve', () => {
  it('garde les 172 teams d’origine et leurs identifiants', () => {
    const anciennes = TEAMS.filter((t) => t.edition === 1);
    expect(anciennes).toHaveLength(172);
    for (const id of ['portent-un-chapeau', 'sont-gros', 'ont-un-frere-ou-une-sur', 'sont-des-rois-des-reines-des-princes-ou-des-prin']) expect(trouverTeam(id)?.edition).toBe(1);
  });

  it('chaque famille offre de quoi jouer seule, à chaque niveau', () => {
    for (const f of CLES_FAMILLES) {
      const l = TEAMS.filter((t) => t.famille === f);
      expect(l.length, f).toBeGreaterThanOrEqual(30);
      for (const d of ['facile', 'moyen', 'corse'] as Difficulte[]) expect(l.filter((t) => t.difficulte === d).length, `${f} ${d}`).toBeGreaterThanOrEqual(6);
    }
  });

  it('donne trois exemples différents par team, sans rien laisser traîner', () => {
    for (const t of TEAMS) {
      expect(new Set(t.exemples.map(cle)).size, t.id).toBe(3);
      for (const e of t.exemples) expect(e, t.id).toMatch(/^\S(.*\S)?$/);
      expect(t.texte, t.id).not.toMatch(/['.]$|^qui |'/);
    }
  });

  it('les exemples des teams de lettres sont justes', () => {
    const plat = (s: string) => cle(s.replace(/^(le |la |l’)/, ''));
    const regles: [string, (nom: string) => boolean][] = [
      ['ont un V dans leur nom', (x) => /v/.test(plat(x))],
      ['ont un K dans leur nom', (x) => /k/.test(plat(x))],
      ['ont un Z dans leur nom', (x) => /z/.test(plat(x))],
      ['ont un M dans leur nom', (x) => /m/.test(plat(x))],
      ['ont un H dans leur nom', (x) => /h/.test(plat(x))],
      ['ont un W ou un X dans leur nom', (x) => /[wx]/.test(plat(x))],
      ['ont une lettre double dans leur nom', (x) => /([a-z])\1/.test(plat(x))],
      ['ont un nom qui commence par une voyelle', (x) => /^[aeiouy]/.test(plat(x))],
      ['ont un nom qui finit par un O', (x) => /o$/.test(plat(x))],
      ['ont un nom qui finit par un A', (x) => /a$/.test(plat(x))],
      ['ont un nom qui finit par un E', (x) => /e$/.test(plat(x))],
      ['ont un nom qui finit par un I', (x) => /i$/.test(plat(x))],
      ['ont un nom qui commence par un S', (x) => /^s/.test(plat(x))],
      ['ont un nom qui commence par un B', (x) => /^b/.test(plat(x))],
      ['ont un nom qui commence par un M', (x) => /^m/.test(plat(x))],
      ['ont un nom qui commence par un P', (x) => /^p/.test(plat(x))],
      ['ont un nom en deux mots ou plus', (x) => / /.test(x)],
      ['ont un nom très court, quatre lettres au plus', (x) => plat(x).length <= 4],
      ['ont « le » ou « la » devant leur nom', (x) => /^(le|la) /.test(x)],
      ['ont un accent dans leur nom', (x) => /\p{M}/u.test(x.normalize('NFD'))],
      ['ont « man » ou « woman » dans leur nom', (x) => /man/.test(plat(x))],
      ['ont un nom d’au moins huit lettres', (x) => plat(x).length >= 8],
      ['ont un nom qui finit par une consonne', (x) => /[^aeiouy]$/.test(plat(x))],
      ['ont un nom sans la lettre A', (x) => !/a/.test(plat(x))],
      ['ont un nom sans la lettre E', (x) => !/e/.test(plat(x))],
      ['ont un chiffre ou un nombre dans leur nom', (x) => /\d/.test(x)],
      ['ont la même initiale à leur prénom et à leur nom', (x) => new Set(x.split(' ').map((m) => m[0])).size === 1],
    ];
    for (const [texte, juste] of regles) {
      const t = TEAMS.find((x) => x.texte === texte);
      expect(t, texte).toBeDefined();
      for (const e of t!.exemples) expect(juste(e), `${texte} : ${e}`).toBe(true);
    }
  });
});

describe('les réglages', () => {
  it('ce qui n’est pas prévu reprend sa valeur par défaut', () => {
    expect(lireOptions(null)).toEqual(OPTIONS_DEFAUT);
    expect(lireOptions({ regle: 0, essais: 1e9, indice: 'x', manches: -1, donne: 'triche', sans: ['nom', 'nom', 'inconnue', 3], intrus: 1 })).toEqual({ ...OPTIONS_DEFAUT, sans: ['nom'] });
    expect(lireOptions({ sans: [...CLES_FAMILLES] }).sans).toEqual([]);
    for (const k of Object.keys(CHOIX) as (keyof typeof CHOIX)[]) for (const v of CHOIX[k]) expect(lireOptions({ [k]: v })[k]).toBe(v);
  });

  it('les familles écartées ne sortent jamais, le niveau est tenu', () => {
    const sans = CLES_FAMILLES.filter((f) => f !== 'nom' && f !== 'drole');
    for (let g = 0; g < 150; g++) {
      let p = nouvellePartie(['a', 'b'], g, 'moyen', { ...OPTIONS_DEFAUT, sans });
      p = jouer(p, 0, { t: 'changer' });
      for (const j of p.joueurs) expect(trouverTeam(j.team)).toMatchObject({ difficulte: 'moyen', famille: expect.stringMatching(/^(nom|drole)$/) as string });
    }
  });

  it('face à une page d’avant, ne sort que des teams qu’elle connaît', () => {
    for (let g = 0; g < 200; g++) for (const j of nouvellePartie(['a', 'b'], g, 'tout', OPTIONS_ORIGINE, 1).joueurs) expect(trouverTeam(j.team)?.edition).toBe(1);
  });

  it('une sur trois : on garde la sienne, jamais une autre, et les six sont différentes', () => {
    let p = ouvrir({ donne: 'trois' });
    const [a, b] = p.joueurs.map((j) => j.choix) as [string[], string[]];
    expect(new Set([...a, ...b]).size).toBe(6);
    expect(() => jouer(p, 0, { t: 'pret' })).toThrow(/Choisis/);
    expect(() => jouer(p, 0, { t: 'choisir', id: b[0]! })).toThrow();
    expect(() => jouer(p, 0, { t: 'changer' })).toThrow();
    p = jouer(p, 0, { t: 'choisir', id: a[1]! });
    p = jouer(p, 0, { t: 'choisir', id: a[2]! });
    expect(p.joueurs[0].team).toBe(a[2]);
    // Ni les trois cartes d'en face, ni celle qu'il a gardée.
    for (const id of a) {
      expect(JSON.stringify(vuePour(p, 1))).not.toContain(id);
      expect(JSON.stringify(vuePour(p, 1))).not.toContain(trouverTeam(id)!.texte);
    }
    p = jouer(jouer(jouer(p, 0, { t: 'pret' }), 1, { t: 'choisir', id: b[0]! }), 1, { t: 'pret' });
    expect(p.phase).toBe('proposer');
    expect(p.joueurs.map((j) => j.choix)).toEqual([[], []]);
  });

  it('écrire la sienne : nettoyée, bornée, refusée si vide, et bien gardée', () => {
    let p = ouvrir({ donne: 'libre' });
    for (const texte of ['', '  ', 'qui ', '!!!', '\u200b\u200b', '12345']) expect(() => jouer(p, 0, { t: 'ecrire', texte })).toThrow();
    p = jouer(p, 0, { t: 'ecrire', texte: '  Ceux qui\u200b  ont mangé\n une <b>pomme</b>. ' });
    expect(texteDe(p.joueurs[0])).toBe('qui ont mangé une <b>pomme</b>');
    p = jouer(p, 1, { t: 'ecrire', texte: `ont ${'très '.repeat(60)}faim` });
    expect([...p.joueurs[1].texte!].length).toBeLessThanOrEqual(TEAM_MAX);
    const vue = JSON.stringify(vuePour(p, 1));
    expect(vue).not.toContain('pomme');
    p = jouer(jouer(p, 0, { t: 'pret' }), 1, { t: 'pret' });
    expect(() => jouer(p, 0, { t: 'ecrire', texte: 'ont faim' })).toThrow();
    p = jouer(p, 1, { t: 'abandonner' });
    expect(texteDe(vuePour(p, 1).joueurs[0])).toBe('qui ont mangé une <b>pomme</b>');
    expect(() => jouer(ouvrir({}), 0, { t: 'ecrire', texte: 'ont faim' })).toThrow();
    // En panne d'idée, le hasard dépanne.
    expect(trouverTeam(jouer(ouvrir({ donne: 'libre' }), 0, { t: 'changer' }).joueurs[0].team)).not.toBeNull();
  });

  it('la règle se tente au tour choisi', () => {
    for (const regle of CHOIX.regle) {
      let p = prete({ regle });
      while (p.tour < regle) p = tour(p);
      const c = p.actif;
      p = jouer(jouer(p, c, { t: 'proposer', nom: 'Zorro' }), autre(c), { t: 'juger', verdict: 'dehors' });
      expect(p).toMatchObject({ phase: 'deviner', actif: c, tour: regle });
    }
  });

  it('l’indice dit la famille d’en face au bon tour, et rien d’autre', () => {
    let p = prete({ indice: 5 });
    while (p.phase !== 'fini' && p.tour < 7) {
      for (const c of [0, 1] as Camp[]) {
        const v = vuePour(p, c);
        const vrai = trouverTeam(p.joueurs[autre(c)].team)!;
        expect(indiceDe(v, autre(c))).toBe(p.tour >= 5 ? vrai.famille : null);
        expect(v.joueurs[autre(c)]).toMatchObject({ team: null, texte: null, choix: [] });
        expect(JSON.stringify(v)).not.toContain(vrai.texte);
      }
      p = tour(p);
    }
    let sans = prete({ indice: 0 });
    while (sans.tour < 12) sans = tour(sans);
    expect(vuePour(sans, 0).joueurs[1].indice).toBeNull();
  });

  it('essais comptés : qui n’en a plus passe son tour, et si personne n’en a plus la manche est nulle', () => {
    let p = prete({ essais: 3, regle: 1 });
    const [a, b] = [p.premier, autre(p.premier)];
    for (let i = 0; i < 3; i++) p = tour(tour(p, false), undefined);
    expect(essaisRestants(p, a)).toBe(0);
    expect(p.actif).toBe(b);
    for (let i = 0; i < 2; i++) {
      p = tour(p, false);
      expect(p).toMatchObject({ actif: b, phase: 'proposer' });
    }
    p = tour(p, false);
    expect(p.phase).toBe('fini');
    expect(gagnants(p)).toEqual([]);
    expect(p.joueurs.map((j) => j.victoires)).toEqual([0, 0]);
  });

  it('essais comptés : le second trouve au bout de ses essais, ou n’a plus de dernière chance', () => {
    let p = prete({ essais: 3, regle: 1 });
    const [a, b] = [p.premier, autre(p.premier)];
    for (let i = 0; i < 3; i++) p = tour(tour(p), false);
    expect(aQui(p)).toBe(a);
    p = tour(p, true);
    expect(p.phase).toBe('fini');
    expect(gagnants(p)).toEqual([a]);
    expect(essaisRestants(p, b)).toBe(0);
  });

  it('en deux manches gagnantes : la partie se gagne, puis tout repart de zéro', () => {
    let p = prete({ manches: 2 });
    p = jouer(p, 0, { t: 'abandonner' });
    expect(vainqueur(p)).toBeNull();
    p = jouer(p, 0, { t: 'rejouer' });
    expect(p).toMatchObject({ manche: 2, options: { manches: 2 } });
    p = jouer(jouer(jouer(p, 0, { t: 'pret' }), 1, { t: 'pret' }), 0, { t: 'abandonner' });
    expect(vainqueur(p)).toBe(1);
    p = jouer(p, 1, { t: 'rejouer', niveau: 'corse', options: { ...OPTIONS_DEFAUT, manches: 3 } });
    expect(p).toMatchObject({ manche: 1, niveau: 'corse', options: { manches: 3 } });
    expect(p.joueurs.map((j) => j.victoires)).toEqual([0, 0]);
  });

  it('une partie d’avant les réglages se continue comme elle a commencé', () => {
    const vieille = JSON.parse(JSON.stringify(nouvellePartie(['Léa', 'Tom'], 9))) as Partie;
    for (const k of ['options', 'edition'] as const) delete (vieille as Partial<Partie>)[k];
    for (const j of vieille.joueurs) for (const k of ['texte', 'choix', 'indice'] as const) delete (j as Partial<typeof j>)[k];
    let p = jouer(jouer(vieille, 0, { t: 'pret' }), 1, { t: 'pret' });
    expect(p.options).toEqual(OPTIONS_ORIGINE);
    expect(texteDe(completer(vieille).joueurs[0])).toMatch(/^qui /);
    while (p.tour < 10) p = tour(p);
    expect(indiceDe(p, 0)).toBeNull();
  });
});

import { describe, expect, it } from 'vitest';

import { aQui, autre, derniereChance, gagnants, jouer, nouvellePartie, vuePour, type Camp, type Partie } from './partie.js';
import { TEAMS, texteTeam } from './teams.js';
import { cle, nettoyer } from './texte.js';

const prete = (graine = 1): Partie => jouer(jouer(nouvellePartie(['Léa', 'Tom'], graine), 0, { t: 'pret' }), 1, { t: 'pret' });

let n = 0;
/** Un tour complet : un personnage, une réponse, et l'essai s'il y en a un. */
function tour(p: Partie, regle?: { juste: boolean }): Partie {
  const c = p.actif;
  p = jouer(p, c, { t: 'proposer', nom: `Perso ${++n}` });
  p = jouer(p, autre(c), { t: 'juger', verdict: n % 2 ? 'dedans' : 'dehors' });
  if (p.phase !== 'deviner') return p;
  if (!regle) return jouer(p, c, { t: 'passer' });
  p = jouer(p, c, { t: 'deviner', texte: 'ceux qui volent' });
  return jouer(p, autre(c), { t: 'valider', juste: regle.juste });
}
const jusquAuTour3 = (p = prete()): Partie => {
  while (p.tour < 3) p = tour(p);
  return p;
};

describe('la distribution', () => {
  it('donne deux teams différentes, et la même graine donne la même partie', () => {
    for (let g = 0; g < 300; g++) {
      const p = nouvellePartie(['a', 'b'], g);
      expect(p.joueurs[0].team).not.toBe(p.joueurs[1].team);
    }
    expect(nouvellePartie(['a', 'b'], 7)).toEqual(nouvellePartie(['a', 'b'], 7));
  });

  it('au niveau facile, ne sort que des teams faciles', () => {
    const faciles = new Set(TEAMS.filter((t) => t.difficulte === 'facile').map((t) => t.id));
    for (let g = 0; g < 200; g++) for (const j of nouvellePartie(['a', 'b'], g).joueurs) expect(faciles.has(j.team!)).toBe(true);
  });

  it('laisse changer de team avant de se dire prêt, jamais pour celle d’en face, même longtemps', () => {
    let p = nouvellePartie(['a', 'b'], 3);
    for (let i = 0; i < 400; i++) {
      const avant = p.joueurs[0].team;
      p = jouer(p, 0, { t: 'changer' });
      expect(p.joueurs[0].team).not.toBe(avant);
      expect(p.joueurs[0].team).not.toBe(p.joueurs[1].team);
    }
    p = jouer(p, 0, { t: 'pret' });
    expect(() => jouer(p, 0, { t: 'changer' })).toThrow();
  });

  it('refuse un prénom vide ou deux fois le même', () => {
    expect(() => nouvellePartie(['', 'b'], 1)).toThrow();
    expect(() => nouvellePartie(['Léa', 'lea'], 1)).toThrow();
  });
});

describe('un tour', () => {
  it('propose, fait juger par l’autre, puis passe la main', () => {
    let p = prete();
    const c = p.actif;
    p = jouer(p, c, { t: 'proposer', nom: '  Dark   Vador ' });
    expect(aQui(p)).toBe(autre(c));
    p = jouer(p, autre(c), { t: 'juger', verdict: 'dehors' });
    expect(p.joueurs[autre(c)].porte).toMatchObject([{ nom: 'Dark Vador', verdict: 'dehors', tour: 1 }]);
    expect(p.actif).toBe(autre(c));
    expect(p.phase).toBe('proposer');
  });

  it('refuse qu’on se réponde à soi-même, ou qu’on joue hors de son tour', () => {
    let p = prete();
    expect(() => jouer(p, autre(p.actif), { t: 'proposer', nom: 'X' })).toThrow();
    p = jouer(p, p.actif, { t: 'proposer', nom: 'X' });
    expect(() => jouer(p, p.actif, { t: 'juger', verdict: 'dedans' })).toThrow();
  });

  it('« je ne connais pas » ne coûte pas le tour', () => {
    let p = prete();
    const c = p.actif;
    p = jouer(jouer(p, c, { t: 'proposer', nom: 'Zorglub' }), autre(c), { t: 'juger', verdict: 'inconnu' });
    expect(p).toMatchObject({ phase: 'proposer', actif: c, tour: 1, inconnu: 'Zorglub' });
    expect(p.joueurs[autre(c)].porte).toHaveLength(0);
  });

  it('refuse un personnage déjà collé, même écrit autrement', () => {
    let p = prete();
    const c = p.actif;
    p = jouer(jouer(p, c, { t: 'proposer', nom: 'Pikachu' }), autre(c), { t: 'juger', verdict: 'dedans' });
    p = tour(p);
    expect(() => jouer(p, c, { t: 'proposer', nom: 'PIKACHÛ' })).toThrow(/déjà/);
  });

  it('une erreur se corrige, seulement par le propriétaire de la porte, et se voit', () => {
    let p = tour(prete());
    const cible = autre(p.premier);
    const e = p.joueurs[cible].porte[0]!;
    const inverse = e.verdict === 'dedans' ? 'dehors' : 'dedans';
    expect(() => jouer(p, p.premier, { t: 'corriger', id: e.id, verdict: inverse })).toThrow();
    p = jouer(p, cible, { t: 'corriger', id: e.id, verdict: inverse });
    expect(p.joueurs[cible].porte[0]).toMatchObject({ verdict: inverse, corrigee: true });
  });
});

describe('deviner la team', () => {
  it('pas avant le 3e tour, puis toujours après un personnage', () => {
    let p = prete();
    for (let i = 0; i < 4; i++) {
      p = tour(p);
      expect(p.phase).toBe('proposer');
    }
    expect(p.tour).toBe(3);
    const c = p.actif;
    expect(() => jouer(p, c, { t: 'deviner', texte: 'x' })).toThrow();
    p = jouer(jouer(p, c, { t: 'proposer', nom: 'Goku' }), autre(c), { t: 'juger', verdict: 'dedans' });
    expect(p.phase).toBe('deviner');
    expect(aQui(p)).toBe(c);
  });

  it('une mauvaise règle passe la main et reste écrite', () => {
    const p = tour(jusquAuTour3(), { juste: false });
    expect(p.phase).toBe('proposer');
    expect(p.joueurs[p.actif].essais).toMatchObject([{ juste: false }]);
  });

  it('le premier trouve : le second a une dernière chance, puis perd', () => {
    let p = tour(jusquAuTour3(), { juste: true });
    expect(p.phase).toBe('proposer');
    expect(derniereChance(p)).toBe(true);
    p = tour(p, { juste: false });
    expect(p.phase).toBe('fini');
    expect(gagnants(p)).toEqual([p.premier]);
    expect(p.joueurs[p.premier].victoires).toBe(1);
  });

  it('les deux trouvent au même tour : égalité', () => {
    const p = tour(tour(jusquAuTour3(), { juste: true }), { juste: true });
    expect(gagnants(p)).toEqual([0, 1]);
  });

  it('le second trouve seul : c’est fini tout de suite', () => {
    const p = tour(tour(jusquAuTour3(), { juste: false }), { juste: true });
    expect(p.phase).toBe('fini');
    expect(gagnants(p)).toEqual([autre(p.premier)]);
  });

  it('abandonner donne la manche à l’autre ; rejouer garde le score, change de team et de premier', () => {
    let p = jouer(prete(), 0, { t: 'abandonner' });
    expect(gagnants(p)).toEqual([1]);
    const avant = p;
    p = jouer(p, 0, { t: 'rejouer', niveau: 'tout' });
    expect(p).toMatchObject({ phase: 'preparation', manche: 2, tour: 1, niveau: 'tout', premier: autre(avant.premier) });
    expect(p.joueurs.map((j) => j.victoires)).toEqual([0, 1]);
    for (const j of p.joueurs) expect([avant.joueurs[0].team, avant.joueurs[1].team]).not.toContain(j.team);
  });
});

describe('le secret', () => {
  it('ma vue ne contient nulle part la team d’en face, jusqu’à la fin', () => {
    for (const camp of [0, 1] as Camp[]) {
      let p = nouvellePartie(['Léa', 'Tom'], 11);
      const secret = p.joueurs[autre(camp)].team!;
      const verifier = () => {
        const v = JSON.stringify(vuePour(p, camp));
        expect(v).not.toContain(secret);
        expect(v).not.toContain(texteTeam(secret)!.slice(4));
        expect(vuePour(p, camp).rng).toBe(0);
        expect(v).toContain(p.joueurs[camp].team!);
      };
      verifier();
      p = jouer(jouer(p, 0, { t: 'pret' }), 1, { t: 'pret' });
      while (p.tour < 5) {
        p = tour(p);
        verifier();
      }
      p = jouer(p, 0, { t: 'abandonner' });
      expect(vuePour(p, camp).joueurs[autre(camp)].team).toBe(secret);
    }
  });
});

describe('la réserve et les textes', () => {
  it('compte assez de teams, toutes différentes, qui se lisent après « qui »', () => {
    expect(TEAMS.length).toBeGreaterThanOrEqual(450);
    expect(new Set(TEAMS.map((t) => t.id)).size).toBe(TEAMS.length);
    expect(new Set(TEAMS.map((t) => cle(t.texte))).size).toBe(TEAMS.length);
    expect(texteTeam('portent-un-chapeau')).toBe('qui portent un chapeau');
    expect(texteTeam(null)).toBeNull();
  });

  it('nettoie la saisie sans casser les écritures non latines', () => {
    expect(nettoyer('  a\u200b  b\n', 10)).toBe('a b');
    expect(nettoyer('😀'.repeat(50), 3)).toBe('😀😀😀');
    expect(cle('ルフィ')).toBe('ルフィ'.normalize('NFKD').replace(/\p{M}/gu, ''));
  });
});

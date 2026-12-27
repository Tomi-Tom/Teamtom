/**
 * Les réglages d'une manche. Tout ce qui vient d'ailleurs (réseau, mémoire du
 * navigateur) passe par `lireOptions` : ce qui n'est pas prévu reprend sa valeur
 * par défaut, et une partie ne peut donc jamais recevoir un réglage inconnu.
 */

import { CLES_FAMILLES, NIVEAUX, type Famille, type Niveau } from './teams.js';

/** Comment on reçoit sa team : au hasard, une à choisir sur trois, ou écrite soi-même. */
export type Donne = 'tirage' | 'trois' | 'libre';

export interface Options {
  /** Les familles écartées. Une famille ajoutée plus tard est donc jouée d'office. */
  sans: Famille[];
  donne: Donne;
  /** On peut tenter la règle à partir de ce tour. */
  regle: number;
  /** Combien d'essais chacun ; 0 : autant qu'on veut. */
  essais: number;
  /** À ce tour, la famille de chaque team s'affiche ; 0 : jamais. */
  indice: number;
  /** Combien de manches gagnées pour remporter la partie ; 0 : on joue sans compter. */
  manches: number;
}

/** Les valeurs qu'on propose, dans l'ordre. */
export const CHOIX = {
  donne: ['tirage', 'trois', 'libre'],
  regle: [1, 3, 5],
  essais: [0, 5, 3],
  indice: [0, 5, 8],
  manches: [0, 2, 3, 5],
} as const;

/** Le jeu d'avant les réglages : pour une partie déjà commencée, ou une page pas à jour. */
export const OPTIONS_ORIGINE: Options = { sans: [], donne: 'tirage', regle: 3, essais: 0, indice: 0, manches: 0 };

/** Pareil, avec un coup de pouce quand une manche s'éternise. */
export const OPTIONS_DEFAUT: Options = { ...OPTIONS_ORIGINE, indice: 8 };

export const estNiveau = (x: unknown): x is Niveau => NIVEAUX.includes(x as Niveau);

export function lireOptions(x: unknown): Options {
  const o = (typeof x === 'object' && x !== null ? x : {}) as Record<string, unknown>;
  const parmi = <T>(liste: readonly T[], v: unknown, defaut: T): T => (liste.includes(v as T) ? (v as T) : defaut);
  const sans = Array.isArray(o.sans) ? CLES_FAMILLES.filter((f) => (o.sans as unknown[]).includes(f)) : [];
  return {
    // Tout écarter ne laisserait rien à jouer.
    sans: sans.length < CLES_FAMILLES.length ? sans : [],
    donne: parmi<Donne>(CHOIX.donne, o.donne, OPTIONS_DEFAUT.donne),
    regle: parmi<number>(CHOIX.regle, o.regle, OPTIONS_DEFAUT.regle),
    essais: parmi<number>(CHOIX.essais, o.essais, OPTIONS_DEFAUT.essais),
    indice: parmi<number>(CHOIX.indice, o.indice, OPTIONS_DEFAUT.indice),
    manches: parmi<number>(CHOIX.manches, o.manches, OPTIONS_DEFAUT.manches),
  };
}

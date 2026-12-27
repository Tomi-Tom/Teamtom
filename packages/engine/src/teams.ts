/**
 * Les teams. Chaque texte complète « La team des personnages qui… ».
 *
 * Trois exigences pour en ajouter une dans `reserve.ts` : on peut répondre oui
 * ou non sur presque n'importe quel personnage, on en trouve sans peine dix qui
 * y sont, et on peut la deviner.
 */

import { RESERVE } from './reserve.js';

/** Facile : ça se voit ou s'entend du premier coup. Corsée : il faut ruser. */
export type Difficulte = 'facile' | 'moyen' | 'corse';
/** Les teams qu'on veut voir sortir. `facile` et `tout` existaient avant les autres. */
export type Niveau = Difficulte | 'tout';
export const NIVEAUX: readonly Niveau[] = ['facile', 'moyen', 'corse', 'tout'];

/** Dans l'ordre du catalogue. */
export const FAMILLES = {
  apparence: 'Apparence',
  tenue: 'Tenue',
  objet: 'Objets',
  metier: 'Métier et rang',
  pouvoir: 'Pouvoirs et talents',
  caractere: 'Caractère',
  relations: 'Famille et amis',
  lieu: 'Lieux et époques',
  creature: 'Animaux et créatures',
  origine: 'D’où ils viennent',
  nom: 'Nom et lettres',
  destin: 'Ce qui leur arrive',
  drole: 'Pour rire',
} as const;
export type Famille = keyof typeof FAMILLES;
export const CLES_FAMILLES = Object.keys(FAMILLES) as readonly Famille[];

/**
 * L'édition de la réserve que ce code connaît. Page et salon ne sont pas
 * publiés à la même seconde : le salon ne distribue que des teams connues des
 * deux pages.
 */
export const EDITION = 2;

export interface Team {
  id: string;
  famille: Famille;
  difficulte: Difficulte;
  edition: number;
  /** La suite de « des personnages qui ». */
  texte: string;
  exemples: readonly [string, string, string];
}

export const TEAMS: readonly Team[] = CLES_FAMILLES.flatMap((famille) =>
  RESERVE[famille].map(([id, edition, difficulte, texte, exemples]) => ({ id, famille, difficulte, edition, texte, exemples })),
);

const PAR_ID = new Map(TEAMS.map((t) => [t.id, t]));

export const trouverTeam = (id: string | null): Team | null => (id === null ? null : (PAR_ID.get(id) ?? null));

/** « qui portent un chapeau », ou `null` si la team est cachée ou inconnue. */
export function texteTeam(id: string | null): string | null {
  const t = trouverTeam(id);
  return t ? `qui ${t.texte}` : null;
}

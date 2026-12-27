import { nouvellePartie, type Partie } from '@teamtom/engine';

import { ecrirePartie, ecrirePrenoms } from './memoire.js';
import type { Reglages } from './reglages.js';

const graine = (): number => crypto.getRandomValues(new Uint32Array(1))[0] ?? 1;

/** Une partie sur le même appareil, rangée aussitôt. Lève une `ErreurTeamtom` si un prénom ne va pas. */
export function ouvrirPartie(noms: [string, string], { niveau, options }: Reglages): Partie {
  const p = nouvellePartie(noms, graine(), niveau, options);
  ecrirePartie(p);
  ecrirePrenoms(noms);
  return p;
}

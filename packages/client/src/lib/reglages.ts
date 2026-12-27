/**
 * Les réglages, côté page : ce qu'on choisit, comment ça se dit, où ça se range.
 * Rien ici ne dessine quoi que ce soit.
 */
import {
  CHOIX,
  CLES_FAMILLES,
  FAMILLES,
  OPTIONS_DEFAUT,
  lireOptions,
  type Famille,
  type Niveau,
  type Options,
} from '@teamtom/engine';

export interface Reglages {
  niveau: Niveau;
  options: Options;
}

export const REGLAGES_DEFAUT: Reglages = { niveau: 'facile', options: OPTIONS_DEFAUT };

export const NOMS_NIVEAUX: Record<Niveau, string> = { facile: 'Faciles', moyen: 'Moyennes', corse: 'Corsées', tout: 'Toutes' };

/** Les réglages à quelques valeurs, dans l'ordre où on les montre. */
export type CleRangee = keyof typeof CHOIX;
export interface Rangee {
  cle: CleRangee;
  titre: string;
  /** Le mot de chaque valeur de `CHOIX`, dans le même ordre. */
  mots: readonly string[];
  /** Ce que change la valeur choisie, en une phrase. */
  detail: (o: Options) => string;
}

export const RANGEES: readonly Rangee[] = [
  {
    cle: 'donne',
    titre: 'Ta team',
    mots: ['Au sort', 'Une sur trois', 'Écrite'],
    detail: (o) =>
      o.donne === 'trois' ? 'Trois teams sortent, tu gardes ta préférée.' : o.donne === 'libre' ? 'Chacun invente la sienne.' : 'Elle ne te plaît pas ? Tu peux la changer.',
  },
  {
    cle: 'manches',
    titre: 'Pour gagner',
    mots: ['Sans fin', '2', '3', '5'],
    detail: (o) => (o.manches === 0 ? 'On enchaîne les manches, le score suit.' : `La partie va au premier à ${o.manches} manches.`),
  },
  {
    cle: 'indice',
    titre: 'Un indice',
    mots: ['Jamais', 'Tour 5', 'Tour 8'],
    detail: (o) =>
      o.donne === 'libre'
        ? 'Sans effet sur une team écrite : elle n’a pas de famille.'
        : o.indice === 0
          ? 'On se débrouille jusqu’au bout.'
          : `Au tour ${o.indice}, la famille de chaque team s’affiche.`,
  },
  {
    cle: 'essais',
    titre: 'Essais',
    mots: ['Sans limite', '5', '3'],
    detail: (o) => (o.essais === 0 ? 'Un par tour, autant de tours qu’il faut.' : `${o.essais} chacun pour toute la manche.`),
  },
  {
    cle: 'regle',
    titre: 'Tenter la règle',
    mots: ['Tout de suite', 'Tour 3', 'Tour 5'],
    detail: (o) => (o.regle === 1 ? 'Dès la première réponse.' : `À partir du tour ${o.regle}.`),
  },
];

/** La famille change de camp ; la dernière cochée ne se décoche pas. */
export function basculerFamille(o: Options, f: Famille): Options {
  const sans = o.sans.includes(f) ? o.sans.filter((x) => x !== f) : [...o.sans, f];
  return sans.length < CLES_FAMILLES.length ? lireOptions({ ...o, sans }) : o;
}

/** Ce qui sort de l'ordinaire, en quelques mots. Vide : les réglages d'origine. */
export function particularites(o: Options): string[] {
  const l: string[] = [];
  if (o.donne === 'trois') l.push('une team sur trois');
  if (o.donne === 'libre') l.push('teams écrites');
  if (o.manches !== OPTIONS_DEFAUT.manches) l.push(`premier à ${o.manches} manches`);
  if (o.indice !== OPTIONS_DEFAUT.indice && o.donne !== 'libre') l.push(o.indice === 0 ? 'sans indice' : `indice au tour ${o.indice}`);
  if (o.essais !== OPTIONS_DEFAUT.essais) l.push(`${o.essais} essais`);
  if (o.regle !== OPTIONS_DEFAUT.regle) l.push(o.regle === 1 ? 'règle dès le tour 1' : `règle au tour ${o.regle}`);
  const n = CLES_FAMILLES.length - o.sans.length;
  if (o.sans.length > 0) l.push(n <= 2 ? CLES_FAMILLES.filter((f) => !o.sans.includes(f)).map((f) => FAMILLES[f]).join(' et ') : `${n} familles`);
  return l;
}

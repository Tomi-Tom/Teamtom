/**
 * Ce que l'appareil garde du jeu sur un seul téléphone. Tout accès est protégé :
 * un stockage interdit ou plein ne doit jamais empêcher de jouer.
 */
import { completer, estNiveau, lireOptions, texteDe, type Partie } from '@teamtom/engine';

import type { Reglages } from './reglages.js';

const CLE_PARTIE = 'teamtom.partie';
const CLE_NOMS = 'teamtom.prenoms';
const CLE_NIVEAU = 'teamtom.niveau';
const CLE_OPTIONS = 'teamtom.options';
const CLE_ECRAN = 'teamtom.ecran';
const CLE_CACHEE = 'teamtom.cachee';
const VERSION = 1;

type Sorte = 'localStorage' | 'sessionStorage';

function lire(cle: string, ou: Sorte = 'localStorage'): unknown {
  try {
    const brut = window[ou].getItem(cle);
    return brut === null ? null : (JSON.parse(brut) as unknown);
  } catch {
    return null;
  }
}

function ecrire(cle: string, v: unknown, ou: Sorte = 'localStorage'): void {
  try {
    if (v === null) window[ou].removeItem(cle);
    else window[ou].setItem(cle, JSON.stringify(v));
  } catch {
    // On joue sans mémoire.
  }
}

const PHASES = ['preparation', 'proposer', 'juger', 'deviner', 'valider', 'fini'];

function estPartie(x: unknown): x is Partie {
  if (typeof x !== 'object' || x === null) return false;
  const p = x as Partial<Partie>;
  return (
    PHASES.includes(p.phase ?? '') &&
    (p.actif === 0 || p.actif === 1) &&
    (p.premier === 0 || p.premier === 1) &&
    typeof p.tour === 'number' &&
    Array.isArray(p.vues) &&
    Array.isArray(p.joueurs) &&
    p.joueurs.length === 2 &&
    p.joueurs.every((j) => typeof j?.nom === 'string' && (texteDe(j) !== null || (p.phase === 'preparation' && Array.isArray(j.choix))) && Array.isArray(j.porte) && Array.isArray(j.essais))
  );
}

export function lirePartie(): Partie | null {
  const v = lire(CLE_PARTIE) as { v?: number; partie?: unknown } | null;
  return v?.v === VERSION && estPartie(v.partie) ? completer(v.partie) : null;
}
export const ecrirePartie = (p: Partie): void => ecrire(CLE_PARTIE, { v: VERSION, partie: p });

export function lirePrenoms(): [string, string] {
  const v = lire(CLE_NOMS);
  return Array.isArray(v) && typeof v[0] === 'string' && typeof v[1] === 'string' ? [v[0], v[1]] : ['', ''];
}
export const ecrirePrenoms = (n: readonly [string, string]): void => ecrire(CLE_NOMS, n);

export function lireReglages(): Reglages {
  const n = lire(CLE_NIVEAU);
  return { niveau: estNiveau(n) ? n : 'facile', options: lireOptions(lire(CLE_OPTIONS)) };
}
export function ecrireReglages({ niveau, options }: Reglages): void {
  ecrire(CLE_NIVEAU, niveau);
  ecrire(CLE_OPTIONS, options);
}

/** L'écran où l'on était : un rechargement y ramène, une nouvelle visite non. */
export type Ecran = 'accueil' | 'local' | 'en-ligne';
export function lireEcran(): Ecran {
  const v = lire(CLE_ECRAN, 'sessionStorage');
  return v === 'local' || v === 'en-ligne' ? v : 'accueil';
}
export const ecrireEcran = (e: Ecran): void => ecrire(CLE_ECRAN, e, 'sessionStorage');

/** Sur grand écran, en ligne : ma fiche reste ouverte, sauf si je l'ai cachée. */
export const lireCachee = (): boolean => lire(CLE_CACHEE, 'sessionStorage') === true;
export const ecrireCachee = (v: boolean): void => ecrire(CLE_CACHEE, v, 'sessionStorage');

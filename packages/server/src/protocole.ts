/**
 * Ce qui passe sur le fil entre un téléphone et le salon. Le téléphone envoie
 * des intentions, le salon répond par une vue complète, déjà filtrée.
 */

import type { Action, Camp, Niveau, Partie } from '@teamtom/engine';

export const VERSION_PROTOCOLE = 1;
export const CHEMIN_CANAL = '/ws';
export const TAILLE_MESSAGE_MAX = 1024;

/** 24 lettres : ni I ni O, qu'on confond avec 1 et 0 à voix haute. */
const LETTRES = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
export const LONGUEUR_CODE = 4;

export function genererCode(aleatoire: () => number = Math.random): string {
  let c = '';
  for (let i = 0; i < LONGUEUR_CODE; i++) c += LETTRES[Math.floor(aleatoire() * LETTRES.length)];
  return c;
}

/** Tolère les minuscules, espaces et tirets ; `null` si ce n'est pas un code. */
export function normaliserCode(brut: string): string | null {
  const c = brut.toUpperCase().replace(/[\s-]+/g, '');
  return c.length === LONGUEUR_CODE && [...c].every((l) => LETTRES.includes(l)) ? c : null;
}

export type MessageClient =
  | { t: 'entrer'; nom?: string; jeton?: string; v?: number }
  | { t: 'jouer'; action: Action }
  | { t: 'niveau'; niveau: Niveau }
  /** Libère la place de l'autre, s'il est parti sans prévenir. */
  | { t: 'liberer' }
  | { t: 'partir' }
  | { t: 'ping' };

export interface MembreVue {
  nom: string;
  connecte: boolean;
}

export interface VueSalon {
  code: string;
  moi: Camp;
  /** Par camp ; `null` : la place est libre. */
  membres: [MembreVue | null, MembreVue | null];
  niveau: Niveau;
  /** `null` tant qu'on n'est pas deux. */
  partie: Partie | null;
  /** L'autre est absent depuis assez longtemps pour qu'on libère sa place. */
  peutLiberer: boolean;
}

export type CodeErreurSalon =
  | 'salon-inconnu'
  | 'salon-plein'
  | 'jeton-inconnu'
  | 'nom'
  | 'pas-assis'
  | 'message'
  | 'debit'
  | 'version'
  | 'moteur';

export type MessageServeur =
  | { t: 'bienvenue'; code: string; jeton: string }
  | { t: 'etat'; vue: VueSalon }
  | { t: 'erreur'; message: string; code?: CodeErreurSalon }
  | { t: 'adieu'; raison: 'expulse' | 'parti' | 'remplace' | 'ferme' }
  | { t: 'pong' };

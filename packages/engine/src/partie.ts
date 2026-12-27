/**
 * Les règles de Teamtom. Pur et déterministe : aucune horloge, le hasard est à
 * graine et vit dans la partie.
 *
 * Deux joueurs, une team secrète chacun. À son tour, on propose un personnage ;
 * l'autre dit s'il est dans SA team. À partir du 3e tour, après la réponse, on
 * peut proposer une règle ; c'est l'autre qui juge si c'est bien ça, puisque la
 * même team se dit de dix façons.
 *
 * Trois précisions que la règle orale laisse ouvertes :
 *  - « je ne connais pas » ne coûte pas le tour : on propose quelqu'un d'autre ;
 *  - une réponse donnée par erreur se corrige, et la correction se voit ;
 *  - si celui qui a commencé trouve, l'autre joue encore un tour. Commencer
 *    n'est donc pas un avantage, et l'égalité existe.
 */

import { Hasard } from './rng.js';
import { TEAMS, type Niveau, type Team } from './teams.js';
import { cle, nettoyer, NOM_MAX, PERSONNAGE_MAX, REGLE_MAX } from './texte.js';

/** On peut proposer une team à partir de ce tour. */
export const TOUR_DES_REGLES = 3;

export type Camp = 0 | 1;
export type Verdict = 'dedans' | 'dehors';
export type Phase = 'preparation' | 'proposer' | 'juger' | 'deviner' | 'valider' | 'fini';

export interface Etiquette {
  id: number;
  nom: string;
  verdict: Verdict;
  tour: number;
  corrigee: boolean;
}

export interface Essai {
  id: number;
  texte: string;
  juste: boolean;
  tour: number;
}

export interface Joueur {
  nom: string;
  /** L'identifiant de sa team, `null` quand la vue la cache. */
  team: string | null;
  pret: boolean;
  /** Les personnages que l'ADVERSAIRE a proposés sur cette team. */
  porte: Etiquette[];
  /** Les règles que l'ADVERSAIRE a proposées sur cette team. */
  essais: Essai[];
  /** Sa team a été trouvée. */
  percee: boolean;
  victoires: number;
}

export interface Partie {
  phase: Phase;
  joueurs: [Joueur, Joueur];
  niveau: Niveau;
  manche: number;
  premier: Camp;
  actif: Camp;
  tour: number;
  /** Le personnage ou la règle qui attend une réponse. */
  attente: string | null;
  /** Le dernier personnage que l'autre ne connaissait pas. */
  inconnu: string | null;
  abandon: Camp | null;
  prochainId: number;
  rng: number;
  /** Les teams déjà sorties, pour ne pas les revoir d'une manche à l'autre. */
  vues: string[];
}

export type Action =
  | { t: 'changer' }
  | { t: 'pret' }
  | { t: 'proposer'; nom: string }
  | { t: 'juger'; verdict: Verdict | 'inconnu' }
  | { t: 'deviner'; texte: string }
  | { t: 'passer' }
  | { t: 'valider'; juste: boolean }
  | { t: 'corriger'; id: number; verdict: Verdict }
  | { t: 'abandonner' }
  | { t: 'rejouer'; niveau?: Niveau };

export class ErreurTeamtom extends Error {}

/** Une partie n'est que du JSON : la copie n'a besoin de rien d'autre. */
const copier = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

export const autre = (c: Camp): Camp => (c === 0 ? 1 : 0);

function piocher(p: Partie, h: Hasard, sauf: readonly (string | null)[]): string {
  const duNiveau = TEAMS.filter((t) => (p.niveau === 'facile' ? t.facile : true) && !sauf.includes(t.id));
  const neuves = duNiveau.filter((t) => !p.vues.includes(t.id));
  // La réserve épuisée se rouvre : une vieille team vaut mieux qu'un blocage.
  const choix = h.choisir(neuves.length > 0 ? neuves : duNiveau) as Team;
  p.vues = neuves.length > 0 ? [...p.vues, choix.id] : [choix.id];
  return choix.id;
}

function distribuer(p: Partie): void {
  const h = new Hasard(p.rng);
  const a = piocher(p, h, []);
  const b = piocher(p, h, [a]);
  p.joueurs[0].team = a;
  p.joueurs[1].team = b;
  p.rng = h.etat();
}

export function nouvellePartie(noms: readonly [string, string], graine: number, niveau: Niveau = 'facile'): Partie {
  const propres = noms.map((n) => nettoyer(n, NOM_MAX));
  if (propres.some((n) => n === '')) throw new ErreurTeamtom('Il faut deux prénoms.');
  if (cle(propres[0]!) === cle(propres[1]!)) throw new ErreurTeamtom('Il faut deux prénoms différents.');
  const joueur = (nom: string): Joueur => ({ nom, team: null, pret: false, porte: [], essais: [], percee: false, victoires: 0 });
  const h = new Hasard(graine);
  const premier: Camp = h.pile() ? 0 : 1;
  const p: Partie = {
    phase: 'preparation',
    joueurs: [joueur(propres[0]!), joueur(propres[1]!)],
    niveau,
    manche: 1,
    premier,
    actif: premier,
    tour: 1,
    attente: null,
    inconnu: null,
    abandon: null,
    prochainId: 1,
    rng: h.etat(),
    vues: [],
  };
  distribuer(p);
  return p;
}

/** Qui doit agir maintenant ? `null` : les deux (préparation) ou personne (fini). */
export function aQui(p: Partie): Camp | null {
  if (p.phase === 'proposer' || p.phase === 'deviner') return p.actif;
  if (p.phase === 'juger' || p.phase === 'valider') return autre(p.actif);
  return null;
}

/** Le second joue son dernier tour : sa propre team vient d'être trouvée. */
export function derniereChance(p: Partie): boolean {
  return p.phase !== 'fini' && p.actif !== p.premier && p.joueurs[p.actif].percee;
}

/** Les gagnants d'une manche finie : un, ou les deux. */
export function gagnants(p: Partie): Camp[] {
  if (p.phase !== 'fini') return [];
  if (p.abandon !== null) return [autre(p.abandon)];
  return ([0, 1] as const).filter((c) => p.joueurs[autre(c)].percee);
}

function finir(p: Partie): void {
  p.phase = 'fini';
  p.attente = null;
  for (const c of gagnants(p)) p.joueurs[c].victoires += 1;
}

function finDeTour(p: Partie): void {
  p.attente = null;
  p.inconnu = null;
  if (p.actif === p.premier) {
    p.actif = autre(p.premier);
  } else {
    if (p.joueurs[0].percee || p.joueurs[1].percee) {
      finir(p);
      return;
    }
    p.actif = p.premier;
    p.tour += 1;
  }
  p.phase = 'proposer';
}

function exiger(condition: boolean, message: string): asserts condition {
  if (!condition) throw new ErreurTeamtom(message);
}

/** Joue une action pour un camp. Rend une nouvelle partie, l'ancienne est intacte. */
export function jouer(avant: Partie, camp: Camp, a: Action): Partie {
  const p = copier(avant);
  const moi = p.joueurs[camp];
  const face = p.joueurs[autre(camp)];
  const pasToi = 'Ce n’est pas à toi de jouer.';

  switch (a.t) {
    case 'changer': {
      exiger(p.phase === 'preparation' && !moi.pret, 'Trop tard pour changer de team.');
      const h = new Hasard(p.rng);
      moi.team = piocher(p, h, [moi.team, face.team]);
      p.rng = h.etat();
      return p;
    }
    case 'pret':
      exiger(p.phase === 'preparation', 'La manche a déjà commencé.');
      moi.pret = true;
      if (face.pret) p.phase = 'proposer';
      return p;
    case 'proposer': {
      exiger(p.phase === 'proposer' && camp === p.actif, pasToi);
      const nom = nettoyer(a.nom, PERSONNAGE_MAX);
      exiger(nom !== '', 'Écris le nom d’un personnage.');
      exiger(!face.porte.some((e) => cle(e.nom) === cle(nom)), `${nom} est déjà sur la porte.`);
      p.attente = nom;
      p.inconnu = null;
      p.phase = 'juger';
      return p;
    }
    case 'juger':
      exiger(p.phase === 'juger' && camp === autre(p.actif) && p.attente !== null, pasToi);
      if (a.verdict === 'inconnu') {
        p.inconnu = p.attente;
        p.attente = null;
        p.phase = 'proposer';
        return p;
      }
      moi.porte.push({ id: p.prochainId++, nom: p.attente, verdict: a.verdict, tour: p.tour, corrigee: false });
      p.attente = null;
      if (p.tour >= TOUR_DES_REGLES) p.phase = 'deviner';
      else finDeTour(p);
      return p;
    case 'deviner': {
      exiger(p.phase === 'deviner' && camp === p.actif, pasToi);
      const texte = nettoyer(a.texte, REGLE_MAX);
      exiger(texte !== '', 'Écris la règle que tu as devinée.');
      p.attente = texte;
      p.phase = 'valider';
      return p;
    }
    case 'passer':
      exiger(p.phase === 'deviner' && camp === p.actif, pasToi);
      finDeTour(p);
      return p;
    case 'valider':
      exiger(p.phase === 'valider' && camp === autre(p.actif) && p.attente !== null, pasToi);
      moi.essais.push({ id: p.prochainId++, texte: p.attente, juste: a.juste, tour: p.tour });
      if (a.juste) moi.percee = true;
      finDeTour(p);
      return p;
    case 'corriger': {
      exiger(p.phase !== 'preparation' && p.phase !== 'fini', 'La manche est finie.');
      const e = moi.porte.find((x) => x.id === a.id);
      exiger(e !== undefined, 'Cette étiquette n’est pas sur ta porte.');
      if (e.verdict !== a.verdict) {
        e.verdict = a.verdict;
        e.corrigee = true;
      }
      return p;
    }
    case 'abandonner':
      exiger(p.phase !== 'preparation' && p.phase !== 'fini', 'La manche est finie.');
      p.abandon = camp;
      finir(p);
      return p;
    case 'rejouer':
      exiger(p.phase === 'fini', 'La manche n’est pas finie.');
      if (a.niveau) p.niveau = a.niveau;
      p.manche += 1;
      p.premier = autre(p.premier);
      p.actif = p.premier;
      p.tour = 1;
      p.phase = 'preparation';
      p.inconnu = null;
      p.abandon = null;
      for (const j of p.joueurs) Object.assign(j, { pret: false, porte: [], essais: [], percee: false });
      distribuer(p);
      return p;
  }
}

/** Ce qu'un camp a le droit de voir : jamais la team d'en face avant la fin. */
export function vuePour(p: Partie, camp: Camp): Partie {
  const v = copier(p);
  if (v.phase !== 'fini') v.joueurs[autre(camp)].team = null;
  // La graine et la liste des teams sorties la trahiraient tout autant.
  v.rng = 0;
  v.vues = [];
  return v;
}

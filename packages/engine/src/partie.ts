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
 *
 * Les réglages (`options.ts`) changent la donne, le premier tour des règles, le
 * nombre d'essais, l'indice et le nombre de manches à gagner.
 */

import { Hasard } from './rng.js';
import { OPTIONS_DEFAUT, OPTIONS_ORIGINE, type Options } from './options.js';
import { EDITION, TEAMS, texteTeam, trouverTeam, type Famille, type Niveau, type Team } from './teams.js';
import { cle, nettoyer, NOM_MAX, PERSONNAGE_MAX, REGLE_MAX, sansQui, TEAM_MAX } from './texte.js';

/** L'identifiant d'une team écrite à la main : son texte est dans `Joueur.texte`. */
export const TEAM_LIBRE = 'libre';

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
  /** L'identifiant de sa team, `null` quand la vue la cache ou qu'elle reste à choisir. */
  team: string | null;
  /** Le texte de sa team, sans « qui ». Voyage avec elle : la page n'a pas besoin de la connaître. */
  texte: string | null;
  /** Les teams entre lesquelles choisir, tant que la manche n'a pas commencé. */
  choix: string[];
  /** Dans une vue : la famille de cette team, une fois l'heure de l'indice venue. */
  indice: Famille | null;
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
  options: Options;
  /** L'édition de la réserve que les deux pages connaissent. */
  edition: number;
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
  | { t: 'choisir'; id: string }
  | { t: 'ecrire'; texte: string }
  | { t: 'pret' }
  | { t: 'proposer'; nom: string }
  | { t: 'juger'; verdict: Verdict | 'inconnu' }
  | { t: 'deviner'; texte: string }
  | { t: 'passer' }
  | { t: 'valider'; juste: boolean }
  | { t: 'corriger'; id: number; verdict: Verdict }
  | { t: 'abandonner' }
  | { t: 'rejouer'; niveau?: Niveau; options?: Options };

export class ErreurTeamtom extends Error {}

/** Une partie n'est que du JSON : la copie n'a besoin de rien d'autre. */
const copier = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

export const autre = (c: Camp): Camp => (c === 0 ? 1 : 0);

/** « qui portent un chapeau », ou `null` si la team est cachée ou pas encore choisie. */
export const texteDe = (j: Pick<Joueur, 'team' | 'texte'>): string | null =>
  j.team === null ? null : j.texte ? `qui ${j.texte}` : texteTeam(j.team);

/**
 * Une partie rangée ou envoyée avant les réglages : on la continue telle qu'elle a commencé.
 * `edition` : ce que connaissent les pages qui la jouent, quand elle ne le dit pas.
 */
export function completer(p: Partie, edition = EDITION): Partie {
  p.options ??= { ...OPTIONS_ORIGINE };
  p.edition ??= edition;
  for (const j of p.joueurs) {
    j.texte ??= null;
    j.choix ??= [];
    j.indice ??= null;
  }
  return p;
}

function piocher(p: Partie, h: Hasard, sauf: readonly (string | null)[]): string {
  const connues = TEAMS.filter((t) => t.edition <= p.edition && !sauf.includes(t.id));
  const permises = connues.filter((t) => !p.options.sans.includes(t.famille));
  const duNiveau = permises.filter((t) => p.niveau === 'tout' || t.difficulte === p.niveau);
  const neuves = duNiveau.filter((t) => !p.vues.includes(t.id));
  // La réserve épuisée se rouvre : une vieille team vaut mieux qu'un blocage.
  const choix = h.choisir([neuves, duNiveau, permises, connues].find((l) => l.length > 0) ?? []) as Team;
  p.vues = neuves.length > 0 ? [...p.vues, choix.id] : [choix.id];
  return choix.id;
}

function donner(j: Joueur, id: string | null, texte: string | null = null): void {
  j.team = id;
  j.texte = texte ?? trouverTeam(id)?.texte ?? null;
}

function distribuer(p: Partie): void {
  const h = new Hasard(p.rng);
  const sorties: string[] = [];
  const tirer = (): string => {
    const id = piocher(p, h, sorties);
    sorties.push(id);
    return id;
  };
  for (const j of p.joueurs) {
    j.choix = p.options.donne === 'trois' ? [tirer(), tirer(), tirer()] : [];
    donner(j, p.options.donne === 'tirage' ? tirer() : null);
  }
  p.rng = h.etat();
}

export function nouvellePartie(
  noms: readonly [string, string],
  graine: number,
  niveau: Niveau = 'facile',
  options: Options = OPTIONS_DEFAUT,
  edition = EDITION,
): Partie {
  const propres = noms.map((n) => nettoyer(n, NOM_MAX));
  if (propres.some((n) => n === '')) throw new ErreurTeamtom('Il faut deux prénoms.');
  if (cle(propres[0]!) === cle(propres[1]!)) throw new ErreurTeamtom('Il faut deux prénoms différents.');
  const joueur = (nom: string): Joueur => ({
    nom,
    team: null,
    texte: null,
    choix: [],
    indice: null,
    pret: false,
    porte: [],
    essais: [],
    percee: false,
    victoires: 0,
  });
  const h = new Hasard(graine);
  const premier: Camp = h.pile() ? 0 : 1;
  const p: Partie = {
    phase: 'preparation',
    joueurs: [joueur(propres[0]!), joueur(propres[1]!)],
    niveau,
    options,
    edition,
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

/** Combien d'essais il reste à ce camp ; `Infinity` quand on ne les compte pas. */
export function essaisRestants(p: Partie, camp: Camp): number {
  return p.options.essais === 0 ? Infinity : Math.max(0, p.options.essais - p.joueurs[autre(camp)].essais.length);
}

/** La famille de la team de ce camp, si l'heure de l'indice est venue et qu'elle en a une. */
export function indiceDe(p: Partie, camp: Camp): Famille | null {
  if (p.options.indice === 0 || p.tour < p.options.indice || p.phase === 'preparation' || p.phase === 'fini') return null;
  const j = p.joueurs[camp];
  return j.indice ?? trouverTeam(j.team)?.famille ?? null;
}

/** Celui qui a gagné assez de manches, s'il y en a un et qu'il est devant. */
export function vainqueur(p: Partie): Camp | null {
  const [a, b] = [p.joueurs[0].victoires, p.joueurs[1].victoires];
  if (p.phase !== 'fini' || p.options.manches === 0 || a === b || Math.max(a, b) < p.options.manches) return null;
  return a > b ? 0 : 1;
}

/** Les gagnants d'une manche finie : un, les deux, ou personne si tous les essais sont brûlés. */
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
  p.phase = 'proposer';
  const second = autre(p.premier);
  // Qui n'a plus d'essai n'a plus rien à chercher : son tour saute.
  if (p.actif === p.premier && essaisRestants(p, second) > 0) {
    p.actif = second;
    return;
  }
  const reste = [p.premier, second].find((c) => essaisRestants(p, c) > 0);
  if (p.joueurs[0].percee || p.joueurs[1].percee || reste === undefined) {
    finir(p);
    return;
  }
  p.actif = reste;
  p.tour += 1;
}

function exiger(condition: boolean, message: string): asserts condition {
  if (!condition) throw new ErreurTeamtom(message);
}

/** Joue une action pour un camp. Rend une nouvelle partie, l'ancienne est intacte. */
export function jouer(avant: Partie, camp: Camp, a: Action): Partie {
  const p = completer(copier(avant));
  const moi = p.joueurs[camp];
  const face = p.joueurs[autre(camp)];
  const pasToi = 'Ce n’est pas à toi de jouer.';

  switch (a.t) {
    case 'changer': {
      exiger(p.phase === 'preparation' && !moi.pret, 'Trop tard pour changer de team.');
      exiger(p.options.donne !== 'trois', 'Choisis parmi les trois.');
      const h = new Hasard(p.rng);
      donner(moi, piocher(p, h, [moi.team, face.team]));
      p.rng = h.etat();
      return p;
    }
    case 'choisir':
      exiger(p.phase === 'preparation' && !moi.pret, 'Trop tard pour changer de team.');
      exiger(moi.choix.includes(a.id), 'Choisis parmi les trois.');
      donner(moi, a.id);
      return p;
    case 'ecrire': {
      exiger(p.phase === 'preparation' && !moi.pret, 'Trop tard pour changer de team.');
      exiger(p.options.donne === 'libre', 'Dans cette partie, les teams sont tirées au sort.');
      const texte = nettoyer(sansQui(nettoyer(a.texte, REGLE_MAX)), TEAM_MAX).replace(/[\s.]+$/, '');
      exiger(cle(texte).length >= 3 && /\p{L}/u.test(texte), 'Écris la règle de ta team : « ont une cape », par exemple.');
      donner(moi, TEAM_LIBRE, texte);
      return p;
    }
    case 'pret':
      exiger(p.phase === 'preparation', 'La manche a déjà commencé.');
      exiger(moi.team !== null, 'Choisis d’abord ta team.');
      moi.pret = true;
      moi.choix = [];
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
      if (p.tour >= p.options.regle && essaisRestants(p, p.actif) > 0) p.phase = 'deviner';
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
      if (vainqueur(p) !== null) {
        p.manche = 0;
        for (const j of p.joueurs) j.victoires = 0;
      }
      if (a.niveau) p.niveau = a.niveau;
      if (a.options) p.options = a.options;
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
  const v = completer(copier(p));
  if (v.phase !== 'fini') {
    const face = v.joueurs[autre(camp)];
    // Calculé avant d'effacer : passé un certain tour, la famille se dit, et rien d'autre.
    face.indice = indiceDe(v, autre(camp));
    face.team = null;
    face.texte = null;
    face.choix = [];
  }
  // La graine et la liste des teams sorties la trahiraient tout autant.
  v.rng = 0;
  v.vues = [];
  return v;
}

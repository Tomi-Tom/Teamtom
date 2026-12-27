/**
 * Un salon : deux places, une partie, et l'autorité. Il fait tourner le moteur,
 * n'envoie à chacun que sa vue, et garde la place de qui perd le réseau.
 */

import {
  EDITION,
  ErreurTeamtom,
  NOM_MAX,
  OPTIONS_DEFAUT,
  OPTIONS_ORIGINE,
  PERSONNAGE_MAX,
  REGLE_MAX,
  autre,
  cle,
  completer,
  estNiveau,
  jouer,
  lireOptions,
  nettoyer,
  nouvellePartie,
  vuePour,
  type Action,
  type Camp,
  type Niveau,
  type Options,
  type Partie,
} from '@teamtom/engine';

import { VERSION_PROTOCOLE, type CodeErreurSalon, type MessageServeur, type VueSalon } from './protocole.js';

/** Absent depuis si longtemps, l'autre peut voir sa place libérée. */
export const DELAI_LIBERER_MS = 30_000;
export const CONNEXIONS_MAX = 8;

export interface Siege {
  nom: string;
  jeton: string;
  cx: string | null;
  /** Depuis quand il est déconnecté. */
  depuis: number | null;
  /** L'édition de la réserve que sa page connaît. */
  edition: number;
}

export interface EtatSalon {
  version: 1;
  code: string;
  places: [Siege | null, Siege | null];
  niveau: Niveau;
  options: Options;
  partie: Partie | null;
  vuVivant: number;
}

export interface OptionsSalon {
  maintenant?: () => number;
  graine?: () => number;
  jeton?: () => string;
}

type Envoi = (m: MessageServeur) => void;

class Refus extends Error {
  constructor(
    readonly code: CodeErreurSalon,
    message: string,
  ) {
    super(message);
  }
}

const jetonAleatoire = (): string =>
  [...crypto.getRandomValues(new Uint8Array(18))].map((o) => o.toString(16).padStart(2, '0')).join('');
const graineAleatoire = (): number => crypto.getRandomValues(new Uint32Array(1))[0]!;

const estObjet = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
/** L'édition qu'annonce une page ; celles d'avant ne disaient rien. */
const lireEdition = (x: unknown): number => (typeof x === 'number' && Number.isInteger(x) && x >= 1 ? Math.min(x, EDITION) : 1);

/** Relit une action venue du réseau champ par champ : rien d'autre ne passe. */
function lireAction(x: unknown): Action | null {
  if (!estObjet(x)) return null;
  const texte = (v: unknown, max: number) => (typeof v === 'string' && v.length <= max * 4 ? v : null);
  switch (x.t) {
    case 'changer':
    case 'pret':
    case 'passer':
    case 'abandonner':
      return { t: x.t };
    case 'proposer': {
      const nom = texte(x.nom, PERSONNAGE_MAX);
      return nom === null ? null : { t: 'proposer', nom };
    }
    case 'deviner': {
      const t = texte(x.texte, REGLE_MAX);
      return t === null ? null : { t: 'deviner', texte: t };
    }
    case 'juger':
      return x.verdict === 'dedans' || x.verdict === 'dehors' || x.verdict === 'inconnu' ? { t: 'juger', verdict: x.verdict } : null;
    case 'valider':
      return typeof x.juste === 'boolean' ? { t: 'valider', juste: x.juste } : null;
    case 'corriger':
      return typeof x.id === 'number' && (x.verdict === 'dedans' || x.verdict === 'dehors')
        ? { t: 'corriger', id: x.id, verdict: x.verdict }
        : null;
    case 'choisir':
      return typeof x.id === 'string' && x.id.length <= 80 ? { t: 'choisir', id: x.id } : null;
    case 'ecrire': {
      const t = texte(x.texte, REGLE_MAX);
      return t === null ? null : { t: 'ecrire', texte: t };
    }
    case 'rejouer':
      return {
        t: 'rejouer',
        ...(estNiveau(x.niveau) ? { niveau: x.niveau } : {}),
        ...(estObjet(x.options) ? { options: lireOptions(x.options) } : {}),
      };
    default:
      return null;
  }
}

export class Salon {
  private etat: EtatSalon;
  private readonly maintenant: () => number;
  private readonly connexions = new Map<string, Envoi>();
  /** Appelé après chaque changement (le Worker y écrit son stockage). */
  surChangement: (() => void) | null = null;

  constructor(
    code: string,
    private readonly options: OptionsSalon = {},
    reprise?: EtatSalon,
  ) {
    this.maintenant = options.maintenant ?? Date.now;
    const t = this.maintenant();
    if (reprise) {
      this.etat = structuredClone(reprise);
      // Un salon rangé avant les réglages : il reprend là où il en était.
      this.etat.options = lireOptions(this.etat.options);
      for (const s of this.etat.places) if (s) s.edition = lireEdition(s.edition);
      if (this.etat.partie) completer(this.etat.partie, 1);
      // Au réveil, plus aucune connexion ne tient.
      for (const s of this.etat.places) if (s) Object.assign(s, { cx: null, depuis: s.depuis ?? t });
    } else {
      this.etat = { version: 1, code, places: [null, null], niveau: 'facile', options: OPTIONS_DEFAUT, partie: null, vuVivant: t };
    }
  }

  get code(): string {
    return this.etat.code;
  }
  get sieges(): readonly Siege[] {
    return this.etat.places.filter((s) => s !== null);
  }
  get nombreConnexions(): number {
    return this.connexions.size;
  }
  serialiser(): EtatSalon {
    return structuredClone(this.etat);
  }
  inactifDepuis(): number {
    return this.sieges.some((s) => s.cx !== null) ? 0 : this.maintenant() - this.etat.vuVivant;
  }

  connecter(cx: string, envoyer: Envoi): boolean {
    if (this.connexions.size >= CONNEXIONS_MAX) {
      envoyer({ t: 'erreur', code: 'salon-plein', message: 'Trop de monde à cette porte. Réessaie dans un moment.' });
      return false;
    }
    this.connexions.set(cx, envoyer);
    return true;
  }

  deconnecter(cx: string): void {
    this.connexions.delete(cx);
    const s = this.sieges.find((x) => x.cx === cx);
    if (!s) return;
    s.cx = null;
    s.depuis = this.maintenant();
    this.etat.vuVivant = this.maintenant();
    this.diffuser();
  }

  /** Ce que les deux pages connaissent : la plus ancienne décide. */
  private get edition(): number {
    return Math.min(EDITION, ...this.sieges.map((s) => s.edition));
  }
  /** Une page d'avant les réglages ne saurait ni les montrer ni les jouer. */
  private get optionsJouables(): Options {
    return this.edition < 2 ? OPTIONS_ORIGINE : this.etat.options;
  }

  private campDe(cx: string): Camp | null {
    const i = this.etat.places.findIndex((s) => s?.cx === cx);
    return i < 0 ? null : (i as Camp);
  }

  recevoir(cx: string, m: unknown): void {
    const envoyer = this.connexions.get(cx);
    if (!envoyer) return;
    try {
      if (!estObjet(m)) throw new Refus('message', 'Message illisible.');
      if (m.t === 'ping') {
        envoyer({ t: 'pong' });
        return;
      }
      if (m.t === 'entrer') this.entrer(cx, envoyer, m);
      else {
        const camp = this.campDe(cx);
        if (camp === null) throw new Refus('pas-assis', 'Entre d’abord dans la partie.');
        this.agir(camp, m);
      }
      this.diffuser();
    } catch (e) {
      if (e instanceof Refus) envoyer({ t: 'erreur', code: e.code, message: e.message });
      else if (e instanceof ErreurTeamtom) envoyer({ t: 'erreur', code: 'moteur', message: e.message });
      else {
        console.error('Salon', this.etat.code, e);
        envoyer({ t: 'erreur', code: 'message', message: 'Quelque chose a coincé. Réessaie.' });
      }
    }
  }

  private entrer(cx: string, envoyer: Envoi, m: Record<string, unknown>): void {
    if (typeof m.v === 'number' && m.v !== VERSION_PROTOCOLE) throw new Refus('version', 'Le jeu a été mis à jour : recharge la page.');
    if (this.campDe(cx) !== null) return;
    const edition = lireEdition(m.edition);

    if (typeof m.jeton === 'string' && m.jeton !== '') {
      const s = this.sieges.find((x) => x.jeton === m.jeton);
      if (s) {
        // Rouverte sur une vieille page, une partie récente aurait des fiches vides.
        if (this.etat.partie && edition < this.etat.partie.edition) throw new Refus('version', 'Le jeu a été mis à jour : recharge la page.');
        s.edition = edition;
        if (s.cx) this.connexions.get(s.cx)?.({ t: 'adieu', raison: 'remplace' });
        s.cx = cx;
        s.depuis = null;
        envoyer({ t: 'bienvenue', code: this.etat.code, jeton: s.jeton });
        return;
      }
      if (typeof m.nom !== 'string') throw new Refus('jeton-inconnu', 'Ta place n’est plus gardée. Entre à nouveau.');
    }

    const nom = typeof m.nom === 'string' ? nettoyer(m.nom.slice(0, 200), NOM_MAX) : '';
    if (nom === '') throw new Refus('nom', 'Il faut un prénom.');
    const libre = this.etat.places.findIndex((s) => s === null);
    if (libre < 0) throw new Refus('salon-plein', 'Vous êtes déjà deux dans cette partie.');
    if (this.sieges.some((s) => cle(s.nom) === cle(nom))) throw new Refus('nom', `Il y a déjà « ${nom} » ici. Un autre prénom ?`);
    const siege: Siege = { nom, jeton: (this.options.jeton ?? jetonAleatoire)(), cx, depuis: null, edition };
    this.etat.places[libre as Camp] = siege;
    envoyer({ t: 'bienvenue', code: this.etat.code, jeton: siege.jeton });
    const [a, b] = this.etat.places;
    if (a && b) this.etat.partie = nouvellePartie([a.nom, b.nom], (this.options.graine ?? graineAleatoire)(), this.etat.niveau, this.optionsJouables, this.edition);
  }

  private agir(camp: Camp, m: Record<string, unknown>): void {
    switch (m.t) {
      case 'jouer': {
        const action = lireAction(m.action);
        if (!action) throw new Refus('message', 'Message illisible.');
        if (!this.etat.partie) throw new Refus('message', 'Il manque encore quelqu’un.');
        if (action.t === 'rejouer') {
          if (this.etat.partie.phase === 'fini') {
            this.etat.niveau = action.niveau ?? this.etat.niveau;
            this.etat.options = action.options ?? this.etat.options;
          }
          this.etat.partie = jouer({ ...this.etat.partie, edition: this.edition }, camp, { ...action, options: this.optionsJouables });
          return;
        }
        this.etat.partie = jouer(this.etat.partie, camp, action);
        return;
      }
      case 'reglages':
        if (!estNiveau(m.niveau) || !estObjet(m.options) || this.etat.partie) throw new Refus('message', 'Les réglages se choisissent avant la partie.');
        this.etat.niveau = m.niveau;
        this.etat.options = lireOptions(m.options);
        return;
      case 'niveau':
        if (!estNiveau(m.niveau) || this.etat.partie) throw new Refus('message', 'Le niveau se choisit avant la partie.');
        this.etat.niveau = m.niveau;
        return;
      case 'liberer':
        if (!this.peutLiberer(camp)) throw new Refus('message', 'Laisse-lui encore un instant pour revenir.');
        this.vider(autre(camp));
        return;
      case 'partir': {
        const cx = this.etat.places[camp]!.cx!;
        this.vider(camp);
        this.connexions.get(cx)?.({ t: 'adieu', raison: 'parti' });
        return;
      }
      default:
        throw new Refus('message', 'Message illisible.');
    }
  }

  private vider(camp: Camp): void {
    this.etat.places[camp] = null;
    this.etat.partie = null;
    this.etat.vuVivant = this.maintenant();
  }

  private peutLiberer(camp: Camp): boolean {
    const s = this.etat.places[autre(camp)];
    return s?.depuis != null && this.maintenant() - s.depuis >= DELAI_LIBERER_MS;
  }

  private vue(camp: Camp): VueSalon {
    const membre = (s: Siege | null) => (s ? { nom: s.nom, connecte: s.cx !== null } : null);
    const [a, b] = this.etat.places;
    return {
      code: this.etat.code,
      moi: camp,
      membres: [membre(a), membre(b)],
      niveau: this.etat.niveau,
      options: this.etat.options,
      ancienne: this.etat.places[autre(camp)] !== null && this.edition < 2,
      partie: this.etat.partie && vuePour(this.etat.partie, camp),
      peutLiberer: this.peutLiberer(camp),
    };
  }

  private envoyerVues(): void {
    for (const c of [0, 1] as const) {
      const cx = this.etat.places[c]?.cx;
      if (cx) this.connexions.get(cx)?.({ t: 'etat', vue: this.vue(c) });
    }
  }

  private diffuser(): void {
    this.envoyerVues();
    this.surChangement?.();
  }

  private liberable = false;
  /** Chaque seconde : prévient dès que la place d'un absent peut être libérée. */
  tic(): void {
    const l = ([0, 1] as const).some((c) => this.etat.places[c]?.cx != null && this.peutLiberer(c));
    if (l !== this.liberable) {
      this.liberable = l;
      if (l) this.envoyerVues();
    }
  }

  fermer(): void {
    for (const envoyer of this.connexions.values()) envoyer({ t: 'adieu', raison: 'ferme' });
    this.connexions.clear();
  }
}

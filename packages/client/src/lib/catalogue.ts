/** Le catalogue des teams : chercher, trier, ranger. Rien ici ne dessine. */
import { CLES_FAMILLES, FAMILLES, TEAMS, cle, type Famille, type Niveau, type Partie, type Team } from '@teamtom/engine';

export interface Filtre {
  cherche: string;
  niveau: Niveau;
  famille: Famille | null;
}

export interface Rayon {
  famille: Famille;
  nom: string;
  teams: Team[];
}

/** Ce qui peut sortir dans une partie. Tout le monde le sait : ça ne trahit personne. */
export interface Limites {
  niveau: Niveau;
  sans: readonly Famille[];
  edition: number;
  /** Chacun a écrit sa team : le catalogue ne donne que des idées. */
  ecrites: boolean;
}

export function limitesDe(p: Partie): Limites {
  const ecrites = p.options.donne === 'libre';
  return { niveau: ecrites ? 'tout' : p.niveau, sans: ecrites ? [] : p.options.sans, edition: p.edition, ecrites };
}

/** Une seule recherche pour le texte, la famille et les exemples : « Zorro » trouve ses teams. */
const INDEX = new Map(TEAMS.map((t) => [t.id, cle(`${t.texte} ${FAMILLES[t.famille]} ${t.exemples.join(' ')}`)]));

export const famillesPermises = (l: Limites | null): Famille[] => CLES_FAMILLES.filter((f) => !l?.sans.includes(f));

export function ranger({ cherche, niveau, famille }: Filtre, limites: Limites | null = null): Rayon[] {
  const mots = cherche.split(/\s+/).filter(Boolean).map(cle);
  const garde = (t: Team): boolean =>
    (niveau === 'tout' || t.difficulte === niveau) &&
    (famille === null || t.famille === famille) &&
    t.edition <= (limites?.edition ?? Infinity) &&
    mots.every((m) => INDEX.get(t.id)?.includes(m));
  return famillesPermises(limites)
    .map((f) => ({ famille: f, nom: FAMILLES[f], teams: TEAMS.filter((t) => t.famille === f && garde(t)) }))
    .filter((r) => r.teams.length > 0);
}

export const compter = (r: readonly Rayon[]): number => r.reduce((n, x) => n + x.teams.length, 0);

/** Les phrases du jeu qui dépendent de la partie. */
import { FAMILLES, aQui, autre, essaisRestants, gagnants, texteDe, vainqueur, type Camp, type Famille, type Options, type Partie } from '@teamtom/engine';

/** Les espaces insécables du français : jamais un « ? » seul en début de ligne. */
export const typo = (t: string): string => t.replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');

/** « de Tom », « d’Alice ». */
export const de = (nom: string): string =>
  /^[aeiouh]/i.test(nom.normalize('NFD')) ? `d’${nom}` : `de ${nom}`;

export const motIndice = (f: Famille): string => `Indice : ${FAMILLES[f].toLowerCase()}`;

/** Les règles, une phrase à la fois. La deuxième appelle un exemple. */
export function lesRegles(o: Options): string[] {
  const l = [
    'Chacun reçoit une team secrète. Par exemple : les personnages qui portent un chapeau.',
    'À ton tour, propose un personnage. L’autre dit s’il est dans sa team :',
    `${o.regle === 1 ? 'Dès le premier tour' : `Dès le ${o.regle}e tour`}, tu peux tenter la règle après la réponse${o.essais ? `, ${o.essais} fois par manche au plus` : ''}. Tes mots suffisent : c’est l’autre qui dit si l’idée y est.`,
    'Trouvé ? Si tu avais commencé, l’autre joue encore un tour pour égaliser.',
  ];
  if (o.indice > 0 && o.donne !== 'libre') l.push(`Au tour ${o.indice}, un indice : la famille de chaque team s’affiche sur sa porte.`);
  l.push('Une erreur de réponse ? Touche l’étiquette pour la corriger.');
  return l.map(typo);
}

export interface Consigne {
  /** Celui qui doit agir. */
  camp: Camp;
  titre: string;
  detail: string;
}

/** Qui fait quoi maintenant. `moi` est `null` quand on partage l'écran. */
export function consigne(p: Partie, moi: Camp | null, clavier = false): Consigne {
  const camp = aQui(p) ?? p.actif;
  const lui = p.joueurs[camp].nom;
  const face = p.joueurs[autre(camp)].nom;
  const c = (titre: string, detail: string): Consigne => ({ camp, titre: typo(titre), detail: typo(detail) });
  if (moi === null || camp === moi) {
    switch (p.phase) {
      case 'juger':
        return c('Dans ta team, ou pas ?', clavier ? 'Glisse, clique, ou prends les flèches.' : 'Glisse l’étiquette, ou appuie.');
      case 'deviner':
        return c(`La règle ${de(face)}, tu l’as ?`, essaisDits(essaisRestants(p, camp)));
      case 'valider':
        return c('C’est bien ta règle ?', 'Si l’idée y est, ça compte.');
      default:
        return c('Propose un personnage', `Sera-t-il dans la team ${de(face)} ?`);
    }
  }
  switch (p.phase) {
    case 'juger':
      return c(`${lui} vérifie sa team`, `Ton étiquette : ${p.attente ?? ''}`);
    case 'deviner':
      return c(`${lui} pense à ta règle`, 'Un essai, ou rien.');
    case 'valider':
      return c(`${lui} compare ta règle`, `Ton idée : ${p.attente ?? ''}`);
    default:
      return c(`${lui} cherche un personnage`, 'Bientôt une étiquette sur ta porte.');
  }
}

function essaisDits(n: number): string {
  if (n === Infinity) return 'Un essai par tour. Se taire est permis.';
  return n === 1 ? 'C’est ton dernier essai. Se taire est permis.' : `Il te reste ${n} essais. Se taire est permis.`;
}

export function titreFin(p: Partie, moi: Camp | null): { titre: string; detail: string } {
  const g = gagnants(p);
  const [a, b] = p.joueurs;
  const t = (titre: string, detail: string) => ({ titre: typo(titre), detail: typo(detail) });
  if (g.length === 0) return t('Personne n’a trouvé', 'Plus un seul essai, et les deux secrets ont tenu.');
  const roi = vainqueur(p);
  if (roi !== null) {
    const score = `${p.joueurs[roi].victoires} manches à ${p.joueurs[autre(roi)].victoires}.`;
    return t(moi === roi ? 'La partie est à toi !' : `${p.joueurs[roi].nom} gagne la partie !`, score);
  }
  if (g.length === 2) return t('Égalité !', `${a.nom} et ${b.nom} se sont percés à jour au même tour.`);
  const camp = g[0] ?? 0;
  const lui = p.joueurs[camp].nom;
  const face = p.joueurs[autre(camp)].nom;
  const titre = moi === camp ? 'Tu gagnes !' : `${lui} gagne !`;
  if (p.abandon !== null) return t(titre, p.abandon === moi ? 'Tu as rendu ta clé.' : `${face} a rendu sa clé.`);
  if (moi === camp) return t(titre, `Le casier ${de(face)} n’a plus de secret.`);
  if (moi !== null) return t(titre, 'Ton casier n’a plus de secret.');
  return t(titre, `Le casier ${de(face)} n’a plus de secret.`);
}

export function textePartage(p: Partie): string {
  const ligne = (c: Camp) => `${p.joueurs[c].nom} : les personnages ${texteDe(p.joueurs[c]) ?? ''}`;
  return `Teamtom. Nos teams secrètes :\n${ligne(0)}\n${ligne(1)}\nTu les aurais trouvées ?`;
}

export async function copier(texte: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(texte);
    return true;
  } catch {
    return false;
  }
}

/** Partage du téléphone, sinon copie, sinon on montre le texte. */
export async function partager(texte: string, url: string): Promise<'partage' | 'copie' | 'rien'> {
  if (navigator.share) {
    try {
      await navigator.share({ title: 'Teamtom', text: texte, url });
      return 'partage';
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'partage';
    }
  }
  return (await copier(`${texte}\n${url}`)) ? 'copie' : 'rien';
}

/** Le poste de l'étiqueteuse, sans son dessin : les brouillons, le curseur, les touches, ce qu'elle dit. */
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react';

import { aQui, autre, derniereChance, essaisRestants, sansQui, type Action, type Camp, type Partie } from '@teamtom/engine';

import { useClavier, useMedia } from './ecran.js';
import { useRaccourcis } from './raccourcis.js';
import { sons } from './sons.js';
import { consigne } from './textes.js';

export interface Poste {
  partie: Partie;
  moi: Camp | null;
  /** L'action part au nom de celui dont c'est le tour. */
  agir: (camp: Camp, a: Action) => void;
  erreur: { message: string; n: number } | null;
  /** Ligne coupée : on lit, on ne joue pas. */
  bloque: boolean;
  /** Une feuille est ouverte par-dessus : le curseur lui appartient. */
  feuille?: boolean;
}

function notice(p: Partie, moi: Camp | null): string | null {
  const actif = p.joueurs[p.actif].nom;
  const face = p.joueurs[autre(p.actif)].nom;
  if (derniereChance(p) && (p.phase === 'proposer' || p.phase === 'deviner')) {
    return moi === autre(p.actif) ? `Tu as trouvé ! Dernière chance de ${actif} pour égaliser.` : `Dernière chance : ${face} a trouvé ta règle. Égalise !`;
  }
  if (p.phase === 'proposer' && p.inconnu !== null) {
    return moi === autre(p.actif) ? `${actif} va proposer quelqu’un d’autre.` : `${face} ne connaît pas ${p.inconnu}. Quelqu’un d’autre ?`;
  }
  if (p.phase !== 'proposer') return null;
  if (moi !== p.actif && moi !== null) return null;
  if (p.tour === p.options.indice && p.options.donne !== 'libre') return 'Un indice vient d’arriver sur chaque porte.';
  if (essaisRestants(p, autre(p.actif)) === 0) return `${face} n’a plus d’essai : à toi de finir.`;
  if (p.tour === p.options.regle && p.tour > 1) return `Tour ${p.tour} : après la réponse, tu peux tenter la règle.`;
  return null;
}

export function useEtiqueteuse({ partie: p, moi, agir, erreur, bloque, feuille = false }: Poste) {
  const [nom, setNom] = useState('');
  const [regle, setRegle] = useState('');
  const [vueErreur, setVueErreur] = useState(erreur?.n ?? 0);
  const champ = useRef<HTMLInputElement>(null);
  const titre = useRef<HTMLHeadingElement>(null);
  const souris = useMedia('(pointer: fine)');
  const clavier = useClavier();

  const acteur = aQui(p) ?? p.actif;
  const aMoi = moi === null || acteur === moi;
  const texte = consigne(p, moi, clavier);
  const saisie: 'nom' | 'regle' | null = !aMoi || p.phase === 'proposer' ? 'nom' : p.phase === 'deviner' ? 'regle' : null;
  const jouer = (a: Action) => agir(acteur, a);
  const avis = notice(p, moi);

  // Un brouillon s'efface une fois parti, jamais avant : un refus le laisse à corriger.
  const cleTour = `${p.manche}-${p.tour}-${p.actif}`;
  useEffect(() => {
    if (p.phase === 'juger' && (moi === null || p.actif === moi)) setNom('');
    if (p.phase === 'valider') setRegle('');
    setVueErreur((n) => Math.max(n, erreur?.n ?? 0));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.phase, cleTour]);
  useEffect(() => setRegle(''), [cleTour]);

  // Au clavier, le focus suit la phase. Au doigt, on n'ouvre pas le clavier
  // à la place du joueur : il cacherait la porte au moment où ça se colle.
  const premiere = useRef(true);
  useLayoutEffect(() => {
    const passe = !premiere.current;
    premiere.current = false;
    if (!souris || (document.activeElement !== document.body && document.activeElement !== titre.current)) return;
    if (saisie && aMoi) champ.current?.focus({ preventScroll: true });
    else if (passe) titre.current?.focus({ preventScroll: true });
  }, [p.phase, cleTour, souris, saisie, aMoi]);

  // Sur ordinateur, à mon tour, le champ prend le curseur même si je viens de
  // cliquer ailleurs ; et il le reprend quand une feuille se ferme.
  useEffect(() => {
    if (!clavier || !saisie || !aMoi || feuille || document.activeElement === champ.current) return;
    champ.current?.focus({ preventScroll: true });
  }, [p.phase, cleTour, clavier, saisie, aMoi, feuille]);

  const juge = aMoi && !bloque && p.attente !== null;
  const juger = (verdict: 'dedans' | 'dehors' | 'inconnu') => jouer({ t: 'juger', verdict });
  const valider = (juste: boolean) => jouer({ t: 'valider', juste });
  useRaccourcis(
    clavier,
    juge && p.phase === 'juger'
      ? { ArrowLeft: () => juger('dehors'), ArrowRight: () => juger('dedans'), ArrowDown: () => juger('inconnu') }
      : juge && p.phase === 'valider'
        ? { ArrowLeft: () => valider(false), ArrowRight: () => valider(true) }
        : { Enter: saisie !== null && (() => champ.current?.focus({ preventScroll: true })) },
    `${cleTour}-${p.phase}-${p.attente ?? ''}`,
  );

  const envoyer = (e: FormEvent) => {
    e.preventDefault();
    if (!aMoi || bloque) return;
    champ.current?.focus({ preventScroll: true });
    if (saisie === 'nom') {
      sons.coupe();
      jouer({ t: 'proposer', nom });
    } else jouer({ t: 'deviner', texte: sansQui(regle) });
  };
  const taper = (v: string) => {
    sons.cran();
    if (saisie === 'nom') setNom(v);
    else setRegle(v);
  };

  return {
    nom,
    regle,
    champ,
    titre,
    acteur,
    aMoi,
    texte,
    saisie,
    avis,
    /** Le refus du dernier coup, tant qu'on n'a pas joué autre chose. */
    erreurDite: erreur !== null && erreur.n > vueErreur && aMoi ? erreur.message : null,
    jouer,
    juger,
    valider,
    envoyer,
    taper,
  };
}

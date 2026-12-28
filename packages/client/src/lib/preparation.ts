/** Avant la manche, sans le dessin : choisir ou écrire sa team, la regarder, dire qu'on l'a retenue. */
import { useEffect, useState } from 'react';

import { TEAM_LIBRE, TEAM_MAX, nettoyer, sansQui, texteDe, type Action, type Camp, type Partie } from '@teamtom/engine';

import { useClavier, useGrand, vibrer } from './ecran.js';
import { useMaintien } from './maintien.js';
import { useRaccourcis, useToucheMaintenue } from './raccourcis.js';
import { sons } from './sons.js';

export interface AvantManche {
  partie: Partie;
  camp: Camp;
  /** Vrai quand on joue à deux sur le même écran. */
  partage: boolean;
  agir: (camp: Camp, a: Action) => void;
  bloque?: boolean;
  /** Le refus d'une team écrite. */
  erreur?: { message: string; n: number } | null;
}

export function usePreparation({ partie: p, camp, partage, agir, bloque = false, erreur = null }: AvantManche) {
  const j = p.joueurs[camp];
  const { donne } = p.options;
  const maTeam = texteDe(j);
  /** On revient sur son choix. */
  const [reprend, setReprend] = useState(false);
  const choisit = donne !== 'tirage' && !j.pret && (maTeam === null || reprend);
  useEffect(() => setReprend(false), [maTeam]);
  // Une erreur d'avant cet écran ne concerne pas ce casier.
  const [dejaDite] = useState(erreur?.n ?? 0);
  const [vue, setVue] = useState<string | null>(null);
  const maintien = useMaintien(() => {
    setVue(maTeam);
    sons.porte();
    vibrer(10);
  });
  // Chacun son grand écran : personne à côté, la porte s'ouvre et reste ouverte.
  const grand = useGrand();
  const clavier = useClavier();
  const libre = grand && !partage;
  const [laissee, setLaissee] = useState(false);
  const basculer = () => {
    sons.porte();
    setVue(maTeam);
    setLaissee(!laissee);
  };
  const ouvert = libre ? laissee : maintien.ouvert;
  const texte = ouvert ? maTeam : null;
  // Choisie ou écrite, on la connaît ; tirée au sort, il faut l'avoir regardée.
  const dejaVue = (libre && laissee) || (vue !== null && vue === maTeam) || donne === 'trois' || j.team === TEAM_LIBRE;
  const retenir = () => {
    sons.porte();
    agir(camp, { t: 'pret' });
  };
  useToucheMaintenue(maintien, clavier && !libre && !choisit);
  useRaccourcis(clavier, { t: libre && !choisit && basculer, Enter: dejaVue && !choisit && !j.pret && !bloque && !maintien.ouvert && retenir }, `${p.manche}-${camp}`);
  return {
    choisit,
    reprendre: () => setReprend(true),
    choisir: (a: Action) => {
      agir(camp, a);
      // La même team, reprise telle quelle : rien ne changera, on referme ici.
      if (a.t === 'choisir' || (a.t === 'ecrire' && `qui ${nettoyer(sansQui(a.texte), TEAM_MAX)}` === maTeam)) setReprend(false);
    },
    refus: erreur && erreur.n > dejaDite ? erreur.message : null,
    ouvert,
    texte,
    dejaVue,
    libre,
    laissee,
    basculer,
    maintien,
    retenir,
  };
}

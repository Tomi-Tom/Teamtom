/** Chacun regarde sa team : on maintient la porte, elle se referme dès qu'on lâche. */
import { BoutonSon, LienArcade } from '@tombp/arcade';
import { useEffect, useState, type ReactNode } from 'react';

import { TEAM_LIBRE, TEAM_MAX, autre, nettoyer, sansQui, texteDe, type Action, type Camp, type Partie } from '@teamtom/engine';

import { useClavier, useGrand, vibrer } from '../lib/ecran.js';
import { useMaintien } from '../lib/maintien.js';
import { useRaccourcis, useToucheMaintenue } from '../lib/raccourcis.js';
import { particularites } from '../lib/reglages.js';
import { sons } from '../lib/sons.js';
import { typo } from '../lib/textes.js';
import { Casier, PapierTeam } from './Casier.js';
import { ChoisirTeam } from './ChoisirTeam.js';
import { Raccourci } from './Raccourci.js';

export interface PreparationProps {
  partie: Partie;
  camp: Camp;
  /** Vrai quand on joue à deux sur le même écran. */
  partage: boolean;
  agir: (camp: Camp, a: Action) => void;
  bloque?: boolean;
  bandeau?: ReactNode;
  /** Le refus d'une team écrite. */
  erreur?: { message: string; n: number } | null;
  /** L'autre joue sur une page pas à jour : les réglages attendront. */
  ancienne?: boolean;
  sortie: ReactNode;
}

export function Preparation({ partie: p, camp, partage, agir, bloque = false, bandeau, erreur = null, ancienne = false, sortie }: PreparationProps) {
  const j = p.joueurs[camp];
  const face = p.joueurs[autre(camp)];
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
  const consigne = libre
    ? dejaVue
      ? 'Rouvre quand tu veux'
      : 'Ouvre ton casier'
    : dejaVue
      ? 'Maintiens pour revoir'
      : 'Maintiens la porte pour l’ouvrir';

  // Avec une page ou un salon d'avant les réglages, personne n'a rien choisi.
  const dits = p.edition < 2 ? [] : particularites(p.options);

  return (
    <div className={`ecran preparation camp-${camp} ${partage && camp === 1 ? 'a-droite' : 'a-gauche'}`}>
      <header className="barre">
        <LienArcade id="TBP-014" className="arcade-court" />
        <p className="tour">
          <strong>Manche {p.manche}</strong>
        </p>
        <BoutonSon />
      </header>
      {bandeau}
      <div className="pour-toi">
        <h1>{typo(partage ? `${j.nom}, à toi ${grand ? 'l’écran' : 'le téléphone'}` : `${j.nom}, voici ton casier`)}</h1>
        <p>{typo(partage ? `${face.nom} regarde ailleurs. Promis ?` : choisit ? 'Ta team, personne d’autre ne la voit.' : 'Ta team est dedans. Garde-la pour toi.')}</p>
      </div>
      {choisit ? (
        <ChoisirTeam
          joueur={j}
          donne={donne}
          couvert={partage}
          bloque={bloque}
          erreur={erreur && erreur.n > dejaDite ? erreur.message : null}
          agir={(a) => {
            agir(camp, a);
            // La même team, reprise telle quelle : rien ne changera, on referme ici.
            if (a.t === 'choisir' || (a.t === 'ecrire' && `qui ${nettoyer(sansQui(a.texte), TEAM_MAX)}` === maTeam)) setReprend(false);
          }}
        />
      ) : (
      <div className="scene-casier">
        <Casier camp={camp} nom={j.nom} ouvert={ouvert} dedans={texte && <PapierTeam texte={texte} />}>
          <p className="consigne-porte">
            {consigne}
            {clavier && (
              <span className="ou-touche" aria-hidden="true">
                {libre ? 'ou appuie sur' : 'ou'} <Raccourci touche="T" />
              </span>
            )}
          </p>
        </Casier>
        {libre ? (
          <button type="button" className="prise-porte" aria-label={laissee ? 'Fermer ton casier' : 'Ouvrir ton casier'} onClick={basculer} />
        ) : (
          <button type="button" className="prise-porte" aria-label={`Maintenir pour ouvrir le casier de ${j.nom}`} {...maintien.prise} />
        )}
      </div>
      )}
      <div className="pied">
        {dits.length > 0 && <p className="reglages-dits">{typo(`Réglages : ${dits.join(', ')}.`)}</p>}
        {ancienne && <p className="reglages-dits">{typo(`La page de ${face.nom} n’est pas à jour : on joue sans réglages.`)}</p>}
        {choisit ? null : j.pret ? (
          <p className="patiente" role="status">
            {typo(`C’est retenu. On attend que ${face.nom} ait vu sa team.`)}
          </p>
        ) : (
          <div className="touches deux">
            <button type="button" className="touche discrete" disabled={!dejaVue || bloque} onClick={() => (donne === 'tirage' ? agir(camp, { t: 'changer' }) : setReprend(true))}>
              {donne === 'tirage' ? 'Une autre team' : donne === 'trois' ? 'Revoir les trois' : 'Réécrire'}
            </button>
            <button
              type="button"
              className="touche"
              disabled={!dejaVue || bloque}
              onClick={retenir}
            >
              C’est retenu <Raccourci touche="Entrée" />
            </button>
          </div>
        )}
        {sortie}
      </div>
    </div>
  );
}

/** Chacun regarde sa team : on maintient la porte, elle se referme dès qu'on lâche. */
import { BoutonSon, LienArcade } from '@tombp/arcade';
import type { ReactNode } from 'react';

import { autre } from '@teamtom/engine';

import { useClavier, useGrand } from '../lib/ecran.js';
import { usePreparation, type AvantManche } from '../lib/preparation.js';
import { particularites } from '../lib/reglages.js';
import { typo } from '../lib/textes.js';
import { Casier, PapierTeam } from './Casier.js';
import { ChoisirTeam } from './ChoisirTeam.js';
import { Raccourci } from './Raccourci.js';

export interface PreparationProps extends AvantManche {
  bandeau?: ReactNode;
  /** L'autre joue sur une page pas à jour : les réglages attendront. */
  ancienne?: boolean;
  sortie: ReactNode;
}

export function Preparation({ partie: p, camp, partage, agir, bloque = false, bandeau, erreur = null, ancienne = false, sortie }: PreparationProps) {
  const j = p.joueurs[camp];
  const face = p.joueurs[autre(camp)];
  const { donne } = p.options;
  const grand = useGrand();
  const clavier = useClavier();
  const { choisit, reprendre, choisir, refus, ouvert, texte, dejaVue, libre, laissee, basculer, maintien, retenir } = usePreparation({ partie: p, camp, partage, agir, bloque, erreur });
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
      {choisit && donne !== 'tirage' ? (
        <ChoisirTeam
          joueur={j}
          donne={donne}
          couvert={partage}
          bloque={bloque}
          erreur={refus}
          agir={choisir}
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
            <button type="button" className="touche discrete" disabled={!dejaVue || bloque} onClick={() => (donne === 'tirage' ? agir(camp, { t: 'changer' }) : reprendre())}>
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

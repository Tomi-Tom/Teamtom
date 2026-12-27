/** Chacun regarde sa team : on maintient la porte, elle se referme dès qu'on lâche. */
import { BoutonSon, LienArcade } from '@tombp/arcade';
import { useState, type ReactNode } from 'react';

import { autre, texteTeam, type Action, type Camp, type Partie } from '@teamtom/engine';

import { useClavier, useGrand, vibrer } from '../lib/ecran.js';
import { useMaintien } from '../lib/maintien.js';
import { useRaccourcis, useToucheMaintenue } from '../lib/raccourcis.js';
import { sons } from '../lib/sons.js';
import { typo } from '../lib/textes.js';
import { Casier, PapierTeam } from './Casier.js';
import { Raccourci } from './Raccourci.js';

export interface PreparationProps {
  partie: Partie;
  camp: Camp;
  /** Vrai quand on joue à deux sur le même écran. */
  partage: boolean;
  agir: (camp: Camp, a: Action) => void;
  bloque?: boolean;
  bandeau?: ReactNode;
  sortie: ReactNode;
}

export function Preparation({ partie: p, camp, partage, agir, bloque = false, bandeau, sortie }: PreparationProps) {
  const j = p.joueurs[camp];
  const face = p.joueurs[autre(camp)];
  const [vue, setVue] = useState<string | null>(null);
  const maintien = useMaintien(() => {
    setVue(j.team);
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
    setVue(j.team);
    setLaissee(!laissee);
  };
  const ouvert = libre ? laissee : maintien.ouvert;
  const texte = ouvert ? texteTeam(j.team) : null;
  const dejaVue = (libre && laissee) || (vue !== null && vue === j.team);
  const retenir = () => {
    sons.porte();
    agir(camp, { t: 'pret' });
  };
  useToucheMaintenue(maintien, clavier && !libre);
  useRaccourcis(clavier, { t: libre && basculer, Enter: dejaVue && !j.pret && !bloque && !maintien.ouvert && retenir }, `${p.manche}-${camp}`);
  const consigne = libre
    ? dejaVue
      ? 'Rouvre quand tu veux'
      : 'Ouvre ton casier'
    : dejaVue
      ? 'Maintiens pour revoir'
      : 'Maintiens la porte pour l’ouvrir';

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
        <p>{typo(partage ? `${face.nom} regarde ailleurs. Promis ?` : 'Ta team est dedans. Garde-la pour toi.')}</p>
      </div>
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
      <div className="pied">
        {j.pret ? (
          <p className="patiente" role="status">
            {typo(`C’est retenu. On attend que ${face.nom} ait vu sa team.`)}
          </p>
        ) : (
          <div className="touches deux">
            <button type="button" className="touche discrete" disabled={!dejaVue || bloque} onClick={() => agir(camp, { t: 'changer' })}>
              Une autre team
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

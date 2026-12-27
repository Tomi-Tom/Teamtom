/** Chacun regarde sa team : on maintient la porte, elle se referme dès qu'on lâche. */
import { BoutonSon, LienArcade } from '@tombp/arcade';
import { useState, type ReactNode } from 'react';

import { autre, texteTeam, type Action, type Camp, type Partie } from '@teamtom/engine';

import { vibrer } from '../lib/ecran.js';
import { useMaintien } from '../lib/maintien.js';
import { sons } from '../lib/sons.js';
import { typo } from '../lib/textes.js';
import { Casier, PapierTeam } from './Casier.js';

export interface PreparationProps {
  partie: Partie;
  camp: Camp;
  /** Vrai quand le téléphone passe de main en main. */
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
  const texte = maintien.ouvert ? texteTeam(j.team) : null;
  const dejaVue = vue !== null && vue === j.team;

  return (
    <div className={`ecran preparation camp-${camp}`}>
      <header className="barre">
        <LienArcade id="TBP-014" className="arcade-court" />
        <p className="tour">
          <strong>Manche {p.manche}</strong>
        </p>
        <BoutonSon />
      </header>
      {bandeau}
      <div className="pour-toi">
        <h1>{typo(partage ? `${j.nom}, à toi le téléphone` : `${j.nom}, voici ton casier`)}</h1>
        <p>{typo(partage ? `${face.nom} regarde ailleurs. Promis ?` : 'Ta team est dedans. Garde-la pour toi.')}</p>
      </div>
      <div className="scene-casier">
        <Casier camp={camp} nom={j.nom} ouvert={maintien.ouvert} dedans={texte && <PapierTeam texte={texte} />}>
          <p className="consigne-porte">{dejaVue ? 'Maintiens pour revoir' : 'Maintiens la porte pour l’ouvrir'}</p>
        </Casier>
        <button type="button" className="prise-porte" aria-label={`Maintenir pour ouvrir le casier de ${j.nom}`} {...maintien.prise} />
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
              onClick={() => {
                sons.porte();
                agir(camp, { t: 'pret' });
              }}
            >
              C’est retenu
            </button>
          </div>
        )}
        {sortie}
      </div>
    </div>
  );
}

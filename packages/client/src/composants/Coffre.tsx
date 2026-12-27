/**
 * Sur grand écran, le petit compartiment en haut du casier : la fiche de la team
 * y vit, au-dessus de la porte, et les étiquettes restent visibles quand on la
 * regarde. Comme partout, une fiche fermée n'existe pas dans la page.
 */
import type { ReactNode } from 'react';

import type { Camp } from '@teamtom/engine';

import { PapierTeam } from './Casier.js';

export function Coffre({ camp, texte, children }: { camp: Camp; /** La team à montrer ; `null` : fermé. */ texte: string | null; children?: ReactNode }) {
  return (
    <div className={`coffre camp-${camp} ${texte ? 'coffre-ouvert' : ''}`}>
      <div className="coffre-fond">{texte && <PapierTeam texte={texte} />}</div>
      <div className="coffre-porte tole" aria-hidden="true">
        <span className="ouies">
          <i />
          <i />
        </span>
        <span className="pochoir">
          Team <b>?</b>
        </span>
        <span className="poignee" />
      </div>
      {children}
    </div>
  );
}

/**
 * Un casier : le fond éclairé, et la porte de tôle qui s'ouvre dessus. La fiche
 * de la team n'existe dans la page que porte ouverte : fermé, il n'y a rien à trouver.
 */
import type { ReactNode, Ref } from 'react';

import type { Camp } from '@teamtom/engine';

import { typo } from '../lib/textes.js';
import { DecorFond, DecorPorte } from './Decor.js';

export interface CasierProps {
  camp: Camp;
  nom: string;
  ouvert: boolean;
  /** Ce qu'on voit porte ouverte. */
  dedans: ReactNode;
  /** Ce qui est collé sur la porte. */
  children?: ReactNode;
  className?: string;
  ref?: Ref<HTMLElement>;
}

export function Casier({ camp, nom, ouvert, dedans, children, className = '', ref }: CasierProps) {
  return (
    <section ref={ref} className={`casier camp-${camp} ${ouvert ? 'est-ouvert' : ''} ${className}`} aria-label={`Casier de ${nom}`}>
      <div className="fond">
        <DecorFond />
        {ouvert && dedans}
      </div>
      <div className="porte tole">
        <DecorPorte camp={camp} />
        <div className="ouies" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
        <div className="serrure">
          <span className="porte-nom">{nom}</span>
          <span className="poignee" aria-hidden="true" />
        </div>
        {children}
      </div>
    </section>
  );
}

/** La fiche accrochée au fond du casier, bandeau rouge et team en grand. */
export function PapierTeam({ texte, cachee = false }: { texte: string; cachee?: boolean }) {
  return (
    <div className={`fiche ${cachee ? 'cachee' : ''}`} role="status">
      <b>Team</b>
      {cachee ? (
        <strong className="mystere" aria-hidden="true">
          ?
        </strong>
      ) : (
        <p>
          {' '}
          <span className="des-personnages">des personnages</span> <strong>{typo(texte)}</strong>
        </p>
      )}
    </div>
  );
}

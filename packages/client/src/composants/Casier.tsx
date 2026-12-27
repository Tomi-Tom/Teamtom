/**
 * Un casier : le fond, et la porte de tôle qui s'ouvre dessus. Le contenu du
 * fond n'existe dans la page que porte ouverte : fermé, il n'y a rien à trouver.
 */
import type { ReactNode, Ref } from 'react';

import type { Camp } from '@teamtom/engine';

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
      <div className="fond">{ouvert && dedans}</div>
      <div className="porte">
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

/** Le papier scotché au fond du casier, avec la team écrite dessus. */
export function PapierTeam({ texte }: { texte: string }) {
  return (
    <p className="papier-team" role="status">
      <span>La team des personnages</span> <strong>{texte}</strong>
    </p>
  );
}

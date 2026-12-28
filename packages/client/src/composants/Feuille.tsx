/** Une feuille qui monte du bas : focus gardé dedans, Échap ou « retour » pour fermer. */
import type { ReactNode } from 'react';

import { useBoite } from '../lib/boite.js';

export function Feuille({ titre, className = '', surFermer, children }: { titre: string; className?: string; surFermer: () => void; children: ReactNode }) {
  const { boite, surTab } = useBoite(surFermer);
  return (
    <div className="voile" onClick={(e) => e.target === e.currentTarget && surFermer()}>
      <div
        ref={boite}
        className={`feuille ${className}`}
        role="dialog"
        aria-modal="true"
        aria-label={titre}
        tabIndex={-1}
        onKeyDown={surTab}
      >
        <div className="feuille-tete">
          <h2>{titre}</h2>
          <button type="button" className="fermer" onClick={surFermer} aria-label="Fermer">
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M4 4l12 12M16 4L4 16" />
            </svg>
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

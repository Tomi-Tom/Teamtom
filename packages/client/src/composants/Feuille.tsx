/** Une feuille qui monte du bas : focus gardé dedans, Échap ou « retour » pour fermer. */
import { useEffect, useRef, type ReactNode } from 'react';

import { useRetour } from '../lib/retour.js';

const FOCALISABLES = 'button:not([disabled]), [href], input:not([disabled])';

export function Feuille({ titre, className = '', surFermer, children }: { titre: string; className?: string; surFermer: () => void; children: ReactNode }) {
  const boite = useRef<HTMLDivElement>(null);
  useRetour(surFermer);

  const fermer = useRef(surFermer);
  fermer.current = surFermer;
  // Sur la page entière : un clic sur le voile ou un bouton disparu rend le curseur à la page.
  useEffect(() => {
    const surEchap = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      e.preventDefault();
      fermer.current();
    };
    document.addEventListener('keydown', surEchap);
    return () => document.removeEventListener('keydown', surEchap);
  }, []);

  useEffect(() => {
    const avant = document.activeElement;
    boite.current?.focus({ preventScroll: true });
    return () => {
      if (avant instanceof HTMLElement && document.contains(avant)) avant.focus({ preventScroll: true });
    };
  }, []);

  return (
    <div className="voile" onClick={(e) => e.target === e.currentTarget && surFermer()}>
      <div
        ref={boite}
        className={`feuille ${className}`}
        role="dialog"
        aria-modal="true"
        aria-label={titre}
        tabIndex={-1}
        onKeyDown={(e) => {
          if (e.key !== 'Tab') return;
          const l = [...(boite.current?.querySelectorAll<HTMLElement>(FOCALISABLES) ?? [])];
          const [premier, dernier] = [l[0], l.at(-1)];
          const ici = document.activeElement;
          if (e.shiftKey && (ici === premier || ici === boite.current)) {
            e.preventDefault();
            dernier?.focus();
          } else if (!e.shiftKey && ici === dernier) {
            e.preventDefault();
            premier?.focus();
          }
        }}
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

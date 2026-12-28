/** Une feuille posée sur le jeu : focus gardé dedans, Échap ou « retour » pour fermer. */
import { useEffect, useRef, type KeyboardEvent as Touche } from 'react';

import { useRetour } from './retour.js';

const FOCALISABLES = 'button:not([disabled]), [href], input:not([disabled])';

export function useBoite(surFermer: () => void) {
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

  const surTab = (e: Touche) => {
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
  };
  return { boite, surTab };
}

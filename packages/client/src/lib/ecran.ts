/** Ce que le jeu demande à l'écran : sa hauteur vraiment visible, et de rester allumé. */
import { useEffect, useState } from 'react';

/**
 * Pose `--vue-h` et `--vue-y` d'après la partie de la page réellement visible.
 * Android réduit la page quand le clavier s'ouvre ; iOS, lui, la glisse
 * dessous sans rien dire : seul `visualViewport` le sait.
 */
export function useHauteurVisible(): void {
  useEffect(() => {
    const v = window.visualViewport;
    if (!v) return;
    const racine = document.documentElement.style;
    const mesurer = () => {
      // Page agrandie avec deux doigts : ce n'est pas un clavier.
      if (Math.abs(v.scale - 1) > 0.01) return;
      racine.setProperty('--vue-h', `${Math.round(v.height)}px`);
      racine.setProperty('--vue-y', `${Math.max(0, Math.round(v.offsetTop))}px`);
    };
    mesurer();
    v.addEventListener('resize', mesurer);
    v.addEventListener('scroll', mesurer);
    return () => {
      v.removeEventListener('resize', mesurer);
      v.removeEventListener('scroll', mesurer);
    };
  }, []);
}

/** Garde l'écran allumé. Le verrou tombe à chaque passage en arrière-plan : on le reprend. */
export function useEcranAllume(): void {
  useEffect(() => {
    let verrou: WakeLockSentinel | null = null;
    let fini = false;
    const prendre = async () => {
      if (document.hidden || !navigator.wakeLock) return;
      try {
        const v = await navigator.wakeLock.request('screen');
        if (fini) void v.release();
        else verrou = v;
      } catch {
        // Batterie faible ou refus : on joue quand même.
      }
    };
    const revenir = () => void prendre();
    void prendre();
    document.addEventListener('visibilitychange', revenir);
    return () => {
      fini = true;
      document.removeEventListener('visibilitychange', revenir);
      void verrou?.release().catch(() => undefined);
    };
  }, []);
}

export function useMedia(requete: string): boolean {
  const [oui, setOui] = useState(() => window.matchMedia(requete).matches);
  useEffect(() => {
    const m = window.matchMedia(requete);
    const suivre = () => setOui(m.matches);
    suivre();
    m.addEventListener('change', suivre);
    return () => m.removeEventListener('change', suivre);
  }, [requete]);
  return oui;
}

export const mouvementReduit = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function vibrer(motif: number | number[]): void {
  // Sans geste avant (page rechargée sur la fin), le navigateur refuse et râle.
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
  try {
    navigator.vibrate?.(motif);
  } catch {
    // Jamais indispensable.
  }
}

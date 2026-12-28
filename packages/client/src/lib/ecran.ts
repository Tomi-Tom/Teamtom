/** Ce que le jeu demande à l'écran : sa hauteur vraiment visible, et de rester allumé. */
import { useEffect, useState, useSyncExternalStore } from 'react';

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

/*
 * Quel dessin pour cet écran ? Le téléphone ; la tablette, en `grand` (`tablette.css`) ;
 * l'ordinateur, en `bureau` (`bureau/bureau.css`). Un store plutôt qu'une media
 * query, à cause du clavier d'une tablette Android : il réduit la page, et la
 * composition ne doit pas changer sous les doigts de celui qui écrit.
 */
type Format = 'petit' | 'grand' | 'bureau';
let format: Format = 'petit';
let largeur = 0;
const abonnes = new Set<() => void>();

function mesurer(): void {
  const vrai = (q: string) => window.matchMedia(q).matches;
  const clavier = format === 'grand' && window.innerWidth === largeur && document.activeElement instanceof HTMLInputElement;
  largeur = window.innerWidth;
  // Une souris, et assez de place pour lire la scène entière sans plisser les yeux.
  if (vrai('(hover: hover) and (pointer: fine)') && vrai('(min-width: 960px) and (min-height: 600px)')) format = 'bureau';
  else format = vrai('(min-width: 700px)') && (vrai('(min-height: 501px)') || clavier) ? 'grand' : 'petit';
  const page = document.documentElement.classList;
  page.toggle('grand', format === 'grand');
  page.toggle('bureau', format === 'bureau');
}
function surTaille(): void {
  const avant = format;
  mesurer();
  if (avant !== format) for (const f of abonnes) f();
}
function abonner(f: () => void): () => void {
  if (abonnes.size === 0) window.addEventListener('resize', surTaille);
  abonnes.add(f);
  return () => {
    abonnes.delete(f);
    if (abonnes.size === 0) window.removeEventListener('resize', surTaille);
  };
}
function lireFormat(): Format {
  // Personne n'écoute encore : la dernière mesure peut être périmée.
  if (abonnes.size === 0) mesurer();
  return format;
}
const useFormat = (): Format => useSyncExternalStore(abonner, lireFormat);

/** Vrai sur ordinateur et tablette : tout sauf le téléphone. */
export const useGrand = (): boolean => useFormat() !== 'petit';
/** Vrai sur ordinateur : la scène du casier ouvert. */
export const useBureau = (): boolean => useFormat() === 'bureau';
/** Assez large pour trois colonnes : une porte, l'étiqueteuse, l'autre porte. */
export function useLarge(): boolean {
  const large = useMedia('(min-width: 1000px)');
  return useGrand() && large;
}
/** Une vraie souris, donc sans doute un clavier : les raccourcis s'écrivent sur les boutons. */
export function useClavier(): boolean {
  const souris = useMedia('(hover: hover) and (pointer: fine)');
  return useGrand() && souris;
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

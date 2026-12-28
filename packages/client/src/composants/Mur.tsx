/**
 * Ce qui est collé sur une porte. Sur grand écran, les étiquettes sont aussi
 * grandes que la place le permet : énormes au début, plus petites à la
 * quinzième, jamais sous 16 px. Au-delà, le mur défile.
 */
import { useLayoutEffect, useRef, type ReactNode } from 'react';

/** En rem. Le ruban et les papiers en dépendent, dans `tablette.css`. */
const MAX = 1.9;
const MIN = 1;
const PAS = 0.1;

export interface MurProps {
  /** Change quand le contenu change. */
  cle: string;
  ajuste: boolean;
  surMur?: (el: HTMLDivElement | null) => void;
  className?: string;
  children: ReactNode;
}

export function Mur({ cle, ajuste, surMur, className = '', children }: MurProps) {
  const mur = useRef<HTMLDivElement | null>(null);
  useLayoutEffect(() => {
    const el = mur.current;
    if (!ajuste || !el) return;
    const ajuster = () => {
      for (let t = MAX; ; t -= PAS) {
        el.style.setProperty('--taille', `${Math.max(MIN, t).toFixed(2)}rem`);
        if (t <= MIN || el.scrollHeight <= el.clientHeight) return;
      }
    };
    ajuster();
    let vivant = true;
    // La police arrive après la première mesure, et elle est plus large.
    void document.fonts?.ready.then(() => vivant && ajuster());
    const o = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(ajuster);
    o?.observe(el);
    return () => {
      vivant = false;
      o?.disconnect();
      el.style.removeProperty('--taille');
    };
  }, [cle, ajuste]);
  return (
    <div
      className={`mur ${className}`.trim()}
      ref={(el) => {
        mur.current = el;
        surMur?.(el);
      }}
    >
      {children}
    </div>
  );
}

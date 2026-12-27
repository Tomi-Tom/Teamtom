/**
 * L'étiquette à classer. Le geste du jeu : à droite, dedans ; à gauche, dehors.
 * Le geste écrit directement dans le style : React n'apprend que le verdict.
 */
import { useEffect, useRef, type PointerEvent } from 'react';

import type { Verdict } from '@teamtom/engine';

import { vibrer } from '../lib/ecran.js';

export function AJuger({ nom, surVerdict }: { nom: string; surVerdict: (v: Verdict) => void }) {
  const rail = useRef<HTMLDivElement>(null);
  const prise = useRef<{ id: number; x: number; seuil: number; dx: number } | null>(null);
  const retour = useRef(0);

  const placer = (dx: number, seuil: number) => {
    const r = rail.current;
    if (!r) return;
    const force = Math.min(1, Math.abs(dx) / seuil);
    r.style.setProperty('--dx', `${dx}px`);
    r.style.setProperty('--force', `${Math.round(force * 100)}%`);
    r.dataset.sens = Math.abs(dx) < 6 ? '' : dx > 0 ? 'dedans' : 'dehors';
    if (force === 1 && r.dataset.pris !== 'oui') vibrer(12);
    r.dataset.pris = force === 1 ? 'oui' : '';
  };
  const relacher = () => {
    prise.current = null;
    delete rail.current?.dataset.tenue;
    placer(0, 1);
  };
  useEffect(() => () => window.clearTimeout(retour.current), []);

  const finir = (e: PointerEvent) => {
    const p = prise.current;
    if (!p || p.id !== e.pointerId) return;
    if (Math.abs(p.dx) < p.seuil) {
      relacher();
      return;
    }
    prise.current = null;
    // En ligne, la réponse met un instant : l'étiquette attend là où on l'a lâchée.
    retour.current = window.setTimeout(relacher, 900);
    surVerdict(p.dx > 0 ? 'dedans' : 'dehors');
  };

  return (
    <div className="rail" ref={rail}>
      <span className="cote dehors" aria-hidden="true">
        Dehors
      </span>
      <span className="cote dedans" aria-hidden="true">
        Dedans
      </span>
      <span
        className={`etiquette a-juger ${nom.length > 16 ? 'longue' : ''}`}
        data-testid="a-juger"
        onPointerDown={(e) => {
          if (prise.current || e.button !== 0) return;
          window.clearTimeout(retour.current);
          e.currentTarget.setPointerCapture?.(e.pointerId);
          const large = rail.current?.offsetWidth ?? 0;
          prise.current = { id: e.pointerId, x: e.clientX, seuil: Math.min(120, Math.max(72, large * 0.27)), dx: 0 };
          if (rail.current) rail.current.dataset.tenue = 'oui';
        }}
        onPointerMove={(e) => {
          const p = prise.current;
          if (!p || p.id !== e.pointerId) return;
          p.dx = e.clientX - p.x;
          placer(p.dx, p.seuil);
        }}
        onPointerUp={finir}
        onPointerCancel={(e) => prise.current?.id === e.pointerId && relacher()}
      >
        <span className="ruban">
          <span className="lettres">{nom}</span>
        </span>
      </span>
    </div>
  );
}

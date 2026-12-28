/** L'étiquette à classer, entre « dehors » et « dedans ». */
import type { Verdict } from '@teamtom/engine';

import { useGlisse } from '../lib/glisse.js';

export function AJuger({ nom, surVerdict }: { nom: string; surVerdict: (v: Verdict) => void }) {
  const { rail, prises } = useGlisse(surVerdict);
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
        {...prises}
      >
        <span className="ruban">
          <span className="lettres">{nom}</span>
        </span>
      </span>
    </div>
  );
}

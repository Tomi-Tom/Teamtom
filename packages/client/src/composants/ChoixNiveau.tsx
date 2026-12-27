import type { Niveau } from '@teamtom/engine';

export function ChoixNiveau({ niveau, surChoix }: { niveau: Niveau; surChoix: (n: Niveau) => void }) {
  return (
    <div className="niveau" role="group" aria-label="Quelles teams ?">
      <button type="button" aria-pressed={niveau === 'facile'} onClick={() => surChoix('facile')}>
        Teams faciles
      </button>
      <button type="button" aria-pressed={niveau === 'tout'} onClick={() => surChoix('tout')}>
        Toutes
      </button>
    </div>
  );
}

/** Une étiquette de l'étiqueteuse, collée sur une porte. */
import type { CSSProperties } from 'react';

import type { Etiquette as Donnee } from '@teamtom/engine';

/** Un peu de travers, mais toujours pareil pour une même étiquette. */
export const travers = (id: number): string => `${(((id * 37) % 9) - 4) * 0.55}deg`;

export function Etiquette({ e, neuve, surToucher }: { e: Donnee; neuve: boolean; surToucher: (() => void) | null }) {
  const contenu = (
    <>
      <span className={`ruban ${e.verdict}`}>
        <span className="lettres">{e.nom}</span>
      </span>
      <span className="sr"> : {e.verdict}</span>
      {e.corrigee && <span className="corrigee">corrigée</span>}
    </>
  );
  const props = { className: `etiquette ${neuve ? 'neuve' : ''}`, style: { rotate: travers(e.id), '--lettres': [...e.nom].length } as CSSProperties, 'data-id': e.id };
  return surToucher ? (
    <button type="button" {...props} title="Corriger cette étiquette" onClick={surToucher}>
      {contenu}
    </button>
  ) : (
    <span {...props}>{contenu}</span>
  );
}

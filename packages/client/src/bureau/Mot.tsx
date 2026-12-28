/** Un mot scotché sur la scène : la pause, une correction, un abandon. */
import type { ReactNode } from 'react';

import { useBoite } from '../lib/boite.js';

export function Mot({ titre, surFermer, children }: { titre: string; surFermer: () => void; children: ReactNode }) {
  const { boite, surTab } = useBoite(surFermer);
  return (
    <div className="b-voile" onClick={(e) => e.target === e.currentTarget && surFermer()}>
      <div ref={boite} className="b-mot" role="dialog" aria-modal="true" aria-label={titre} tabIndex={-1} onKeyDown={surTab}>
        <h2>{titre}</h2>
        {children}
      </div>
    </div>
  );
}

/** Ce qui change d'une vue de la partie à la suivante : ça s'entend, ça se sent, ça se dit. */
import { useEffect, useRef, useState } from 'react';

import type { Partie } from '@teamtom/engine';

import { vibrer } from './ecran.js';
import { sons } from './sons.js';
import { de } from './textes.js';

export interface Annonce {
  texte: string;
  ton: 'dedans' | 'dehors';
}

export function useChangements(p: Partie): { /** L'étiquette qui vient d'être collée. */ neuve: number | null; annonce: Annonce | null } {
  const [neuve, setNeuve] = useState<number | null>(null);
  const [annonce, setAnnonce] = useState<Annonce | null>(null);
  const avant = useRef(p);
  useEffect(() => {
    const a = avant.current;
    avant.current = p;
    if (a === p || a.manche !== p.manche) return;
    for (const c of [0, 1] as const) {
      const nom = p.joueurs[c].nom;
      for (const e of p.joueurs[c].porte) {
        const vieille = a.joueurs[c].porte.find((x) => x.id === e.id);
        if (!vieille) {
          setNeuve(e.id);
          sons[e.verdict]();
          vibrer(e.verdict === 'dedans' ? 25 : [18, 50, 18]);
        } else if (vieille.verdict !== e.verdict) {
          sons[e.verdict]();
          setAnnonce({ texte: `Correction ${de(nom)} : ${e.nom} est ${e.verdict}.`, ton: e.verdict });
        }
      }
      const essai = p.joueurs[c].essais.at(-1);
      if (essai && !a.joueurs[c].essais.some((x) => x.id === essai.id)) {
        sons[essai.juste ? 'dedans' : 'dehors']();
        vibrer(essai.juste ? [30, 40, 60] : 40);
        setAnnonce(
          essai.juste
            ? { texte: `Trouvé ! C’était bien la team ${de(nom)}.`, ton: 'dedans' }
            : { texte: `Raté : ce n’est pas la règle ${de(nom)}.`, ton: 'dehors' },
        );
      }
    }
  }, [p]);
  useEffect(() => {
    if (!annonce) return;
    const id = window.setTimeout(() => setAnnonce(null), 4200);
    return () => window.clearTimeout(id);
  }, [annonce]);

  return { neuve, annonce };
}

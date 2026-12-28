/** La fin d'une manche : les casiers s'ouvrent, puis les fiches se retournent. */
import { bruitages, contexte } from '@tombp/arcade';
import { useEffect, useState } from 'react';

import { gagnants, type Camp, type Partie } from '@teamtom/engine';

import { mouvementReduit, vibrer } from './ecran.js';
import { sons } from './sons.js';

export function useRevelation(p: Partie, moi: Camp | null): { ouvert: boolean; /** Les fiches montrent d'abord leur « ? ». */ revele: boolean } {
  const [ouvert, setOuvert] = useState(false);
  const [revele, setRevele] = useState(false);
  useEffect(() => {
    const reduit = mouvementReduit();
    const a = window.setTimeout(() => {
      setOuvert(true);
      if (contexte()) sons.porte();
    }, reduit ? 0 : 450);
    const b = window.setTimeout(() => {
      setRevele(true);
      vibrer([20, 40, 50]);
      if (contexte()) bruitages.verdict(moi === null || gagnants(p).includes(moi) ? 'gagne' : 'perdu');
    }, reduit ? 0 : 1350);
    return () => {
      window.clearTimeout(a);
      window.clearTimeout(b);
    };
    // Une seule ouverture par fin de manche.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return { ouvert, revele };
}

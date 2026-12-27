import { Rideau } from '@tombp/arcade';
import { useState } from 'react';

import type { Partie } from '@teamtom/engine';

import { Accueil, type Reprise } from './ecrans/Accueil.js';
import { JeuLocal } from './ecrans/JeuLocal.js';
import { codeInvite } from './en-ligne/adresse.js';
import { EnLigne } from './en-ligne/EnLigne.js';
import { lirePlace } from './en-ligne/memoire.js';
import { useHauteurVisible } from './lib/ecran.js';
import { ecrireEcran, ecrireNiveau, lireEcran, lireNiveau, lirePartie, type Ecran } from './lib/memoire.js';

function depart(): { ecran: Ecran; reprise: Partie | null } {
  if (codeInvite() !== null) {
    // Le code quitte l'adresse une fois entré : un rechargement doit quand même ramener ici.
    ecrireEcran('en-ligne');
    return { ecran: 'en-ligne', reprise: null };
  }
  const ecran = lireEcran();
  const reprise = lirePartie();
  return ecran === 'local' && !reprise ? { ecran: 'accueil', reprise: null } : { ecran, reprise };
}

export function App() {
  useHauteurVisible();
  const [{ ecran, reprise }, setOu] = useState(depart);
  const [niveau, setNiveau] = useState(lireNiveau);

  const aller = (e: Ecran, p: Partie | null = null) => {
    ecrireEcran(e);
    setNiveau(lireNiveau());
    setOu({ ecran: e, reprise: p });
  };

  let contenu;
  if (ecran === 'local') contenu = <JeuLocal reprise={reprise} niveau={niveau} surAccueil={() => aller('accueil')} />;
  else if (ecran === 'en-ligne') contenu = <EnLigne niveau={niveau} surAccueil={() => aller('accueil')} surLocal={() => aller('local')} />;
  else {
    const partie = lirePartie();
    const place = lirePlace();
    const reprises: Reprise[] = [];
    if (partie) {
      const [a, b] = partie.joueurs;
      reprises.push({
        titre: 'Reprendre',
        detail: `${a.nom} contre ${b.nom}, manche ${partie.manche}`,
        reprendre: () => aller('local', partie),
      });
    }
    if (place) reprises.push({ titre: 'Rejoindre à nouveau', detail: `la partie ${place.code}`, reprendre: () => aller('en-ligne') });
    contenu = (
      <Accueil
        niveau={niveau}
        surNiveau={(n) => {
          ecrireNiveau(n);
          setNiveau(n);
        }}
        surLocal={() => aller('local')}
        surEnLigne={() => aller('en-ligne')}
        reprises={reprises}
      />
    );
  }
  return (
    <>
      <Rideau sens="ouverture" />
      {contenu}
    </>
  );
}

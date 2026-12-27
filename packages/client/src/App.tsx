import { Rideau } from '@tombp/arcade';
import { useState } from 'react';

import { ErreurTeamtom, type Niveau, type Partie } from '@teamtom/engine';

import { Accueil, type Reprise } from './ecrans/Accueil.js';
import { AccueilGrand } from './ecrans/AccueilGrand.js';
import { JeuLocal } from './ecrans/JeuLocal.js';
import { codeInvite } from './en-ligne/adresse.js';
import { EnLigne, type Entree } from './en-ligne/EnLigne.js';
import { lirePlace } from './en-ligne/memoire.js';
import { useGrand, useHauteurVisible } from './lib/ecran.js';
import { ecrireEcran, ecrireNiveau, lireEcran, lireNiveau, lirePartie, type Ecran } from './lib/memoire.js';
import { ouvrirPartie } from './lib/partie.js';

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
  /** Grand écran : le prénom et le code se tapent à l'accueil. */
  const [entree, setEntree] = useState<Entree | null>(null);
  const grand = useGrand();

  const aller = (e: Ecran, p: Partie | null = null, vers: Entree | null = null) => {
    setEntree(vers);
    ecrireEcran(e);
    setNiveau(lireNiveau());
    setOu({ ecran: e, reprise: p });
  };

  let contenu;
  if (ecran === 'local') contenu = <JeuLocal reprise={reprise} niveau={niveau} surAccueil={() => aller('accueil')} />;
  else if (ecran === 'en-ligne') contenu = <EnLigne niveau={niveau} entree={entree} surAccueil={() => aller('accueil')} surLocal={() => aller('local')} />;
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
    const commun = {
      niveau,
      surNiveau: (n: Niveau) => {
        ecrireNiveau(n);
        setNiveau(n);
      },
      reprises,
    };
    contenu = grand ? (
      <AccueilGrand
        {...commun}
        surJouer={(noms) => {
          try {
            aller('local', ouvrirPartie(noms, niveau));
            return null;
          } catch (e) {
            if (!(e instanceof ErreurTeamtom)) throw e;
            return e.message;
          }
        }}
        surEntrer={(e) => aller('en-ligne', null, e)}
      />
    ) : (
      <Accueil {...commun} surLocal={() => aller('local')} surEnLigne={() => aller('en-ligne')} />
    );
  }
  return (
    <>
      <Rideau sens="ouverture" />
      {contenu}
    </>
  );
}

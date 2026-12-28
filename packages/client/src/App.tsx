import { Rideau } from '@tombp/arcade';
import { useState } from 'react';

import { ErreurTeamtom, type Partie } from '@teamtom/engine';

import { AccueilBureau } from './bureau/AccueilBureau.js';
import { Decors } from './bureau/Decors.js';
import { Accueil, type Reprise } from './ecrans/Accueil.js';
import { AccueilGrand } from './ecrans/AccueilGrand.js';
import { JeuLocal } from './ecrans/JeuLocal.js';
import { codeInvite } from './en-ligne/adresse.js';
import { EnLigne, type Entree } from './en-ligne/EnLigne.js';
import { lirePlace } from './en-ligne/memoire.js';
import { useBureau, useGrand, useHauteurVisible } from './lib/ecran.js';
import { ecrireEcran, ecrireReglages, lireEcran, lirePartie, lireReglages, type Ecran } from './lib/memoire.js';
import { ouvrirPartie } from './lib/partie.js';
import type { Reglages } from './lib/reglages.js';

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
  const [reglages, setReglages] = useState(lireReglages);
  /** Grand écran : le prénom et le code se tapent à l'accueil. */
  const [entree, setEntree] = useState<Entree | null>(null);
  const grand = useGrand();
  const bureau = useBureau();
  const Large = bureau ? AccueilBureau : AccueilGrand;

  const aller = (e: Ecran, p: Partie | null = null, vers: Entree | null = null) => {
    setEntree(vers);
    ecrireEcran(e);
    setReglages(lireReglages());
    setOu({ ecran: e, reprise: p });
  };

  let contenu;
  if (ecran === 'local') contenu = <JeuLocal reprise={reprise} reglages={reglages} surAccueil={() => aller('accueil')} />;
  else if (ecran === 'en-ligne') contenu = <EnLigne reglages={reglages} entree={entree} surAccueil={() => aller('accueil')} surLocal={() => aller(bureau ? 'accueil' : 'local')} />;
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
      reglages,
      surReglages: (r: Reglages) => {
        ecrireReglages(r);
        setReglages(r);
      },
      reprises,
    };
    contenu = grand ? (
      <Large
        {...commun}
        surJouer={(noms) => {
          try {
            aller('local', ouvrirPartie(noms, reglages));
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
      {bureau && <Decors />}
      {contenu}
    </>
  );
}

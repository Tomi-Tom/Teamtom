/** Le même écran pour deux : la partie tourne ici, et se range dans le navigateur à chaque action. */
import { useState } from 'react';

import { ErreurTeamtom, jouer, type Action, type Camp, type Partie } from '@teamtom/engine';

import { Fin } from '../composants/Fin.js';
import { Preparation } from '../composants/Preparation.js';
import { Table } from '../composants/Table.js';
import { useEcranAllume } from '../lib/ecran.js';
import { ecrirePartie, ecrireReglages } from '../lib/memoire.js';
import { ouvrirPartie } from '../lib/partie.js';
import type { Reglages } from '../lib/reglages.js';
import { useRetour } from '../lib/retour.js';
import { Prenoms } from './Prenoms.js';

export function JeuLocal({ reprise, reglages, surAccueil }: { reprise: Partie | null; reglages: Reglages; surAccueil: () => void }) {
  const [partie, setPartie] = useState(reprise);
  const [erreur, setErreur] = useState<{ message: string; n: number } | null>(null);
  useRetour(surAccueil);
  useEcranAllume();

  const essayer = (f: () => Partie) => {
    try {
      const p = f();
      ecrirePartie(p);
      setPartie(p);
      return p;
    } catch (e) {
      if (!(e instanceof ErreurTeamtom)) throw e;
      setErreur((x) => ({ message: e.message, n: (x?.n ?? 0) + 1 }));
      return null;
    }
  };

  if (!partie) {
    return (
      <Prenoms
        reglages={reglages}
        erreur={erreur?.message ?? null}
        surRetour={surAccueil}
        surDebut={(noms) => {
          if (essayer(() => ouvrirPartie(noms, reglages))) setErreur(null);
        }}
      />
    );
  }

  const agir = (camp: Camp, a: Action) => {
    if (a.t === 'rejouer' && a.niveau && a.options) ecrireReglages({ niveau: a.niveau, options: a.options });
    essayer(() => jouer(partie, camp, a));
  };
  const sortie = (
    <button type="button" className="sortie" onClick={surAccueil}>
      Retour à l’accueil
    </button>
  );

  if (partie.phase === 'preparation') {
    const camp: Camp = partie.joueurs[0].pret ? 1 : 0;
    // La clé : d'un joueur à l'autre, rien ne reste ouvert ni « déjà vu ».
    return <Preparation key={`${partie.manche}-${camp}`} partie={partie} camp={camp} partage agir={agir} erreur={erreur} sortie={sortie} />;
  }
  if (partie.phase === 'fini') return <Fin partie={partie} moi={null} agir={agir} sortie={sortie} />;
  return <Table partie={partie} moi={null} agir={agir} erreur={erreur} surSortir={surAccueil} />;
}

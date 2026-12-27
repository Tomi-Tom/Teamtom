import { BoutonSon, LienArcade } from '@tombp/arcade';
import { useState } from 'react';

import type { Camp } from '@teamtom/engine';

import { Catalogue } from '../composants/Catalogue.js';
import { DecorFond, DecorPorte } from '../composants/Decor.js';
import { Feuille } from '../composants/Feuille.js';
import { Regles } from '../composants/Regles.js';
import { ChoixReglages } from '../composants/Reglages.js';
import type { Reglages } from '../lib/reglages.js';
import { typo } from '../lib/textes.js';

export interface Reprise {
  titre: string;
  detail: string;
  reprendre: () => void;
}

export interface AccueilProps {
  reglages: Reglages;
  surReglages: (r: Reglages) => void;
  surLocal: () => void;
  surEnLigne: () => void;
  reprises: Reprise[];
}

function Battant({ camp, titre, detail }: { camp: Camp; titre: string; detail: string }) {
  return (
    <span className="battant tole">
      <DecorPorte camp={camp} vie={false} />
      <span className="ouies" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <span className="porte-nom">{titre}</span>
      <span className="precision">{detail}</span>
      <span className="poignee" aria-hidden="true" />
    </span>
  );
}

export function TitreColle() {
  return (
    <div className="titre-colle">
      <h1 aria-label="Teamtom">
        <span className="bande bleue" aria-hidden="true">
          Team
        </span>
        <span className="bande jaune" aria-hidden="true">
          Tom
        </span>
      </h1>
      <p className="bout-papier">{typo('Chacun a sa team secrète. Trouve la règle de celle d’en face.')}</p>
    </div>
  );
}

export function Reprises({ reprises }: { reprises: Reprise[] }) {
  if (reprises.length === 0) return null;
  return (
    <div className="reprises">
      {reprises.map((r) => (
        <button key={r.titre} type="button" className="reprise" onClick={r.reprendre}>
          <strong>{r.titre}</strong> <span>{r.detail}</span>
        </button>
      ))}
    </div>
  );
}

export function Accueil({ reglages, surReglages, surLocal, surEnLigne, reprises }: AccueilProps) {
  const [feuille, setFeuille] = useState<'regles' | 'teams' | null>(null);
  return (
    <div className="ecran accueil">
      <header className="barre">
        <LienArcade id="TBP-014" />
        <span className="vide" />
        <BoutonSon />
      </header>
      <main>
        <TitreColle />
        <Reprises reprises={reprises} />
        <div className="choix-casiers">
          <button type="button" className="casier-choix camp-0" onClick={surLocal}>
            <Battant camp={0} titre="Un seul téléphone" detail="On se le passe" />
          </button>
          <button type="button" className="casier-choix camp-1" onClick={surEnLigne}>
            <span className="entrebaillement" aria-hidden="true">
              <DecorFond />
              <span className="fiche cachee">
                <b>Team</b>
                <strong className="mystere">?</strong>
              </span>
            </span>
            <Battant camp={1} titre="Chacun le sien" detail="Avec un code" />
          </button>
        </div>
        <div className="bas-accueil">
          <ChoixReglages reglages={reglages} surChoix={surReglages}>
            <button type="button" className="lien-regles" aria-haspopup="dialog" onClick={() => setFeuille('teams')}>
              Toutes les teams
            </button>
            <button type="button" className="lien-regles" aria-haspopup="dialog" onClick={() => setFeuille('regles')}>
              Les règles
            </button>
          </ChoixReglages>
        </div>
      </main>
      {feuille === 'teams' && <Catalogue surFermer={() => setFeuille(null)} />}
      {feuille === 'regles' && (
        <Feuille titre="Les règles" surFermer={() => setFeuille(null)}>
          <Regles options={reglages.options} />
        </Feuille>
      )}
    </div>
  );
}

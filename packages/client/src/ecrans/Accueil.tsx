import { BoutonSon, LienArcade } from '@tombp/arcade';
import { useState } from 'react';

import type { Niveau } from '@teamtom/engine';

import { ChoixNiveau } from '../composants/ChoixNiveau.js';
import { Feuille } from '../composants/Feuille.js';
import { Regles } from '../composants/Regles.js';
import { typo } from '../lib/textes.js';

export interface Reprise {
  titre: string;
  detail: string;
  reprendre: () => void;
}

export interface AccueilProps {
  niveau: Niveau;
  surNiveau: (n: Niveau) => void;
  surLocal: () => void;
  surEnLigne: () => void;
  reprises: Reprise[];
}

export function Accueil({ niveau, surNiveau, surLocal, surEnLigne, reprises }: AccueilProps) {
  const [regles, setRegles] = useState(false);
  return (
    <div className="ecran accueil">
      <header className="barre">
        <LienArcade id="TBP-014" />
        <span className="vide" />
        <BoutonSon />
      </header>
      <main>
        <div className="titre-colle">
          <h1 className="ruban">
            <span className="lettres">Teamtom</span>
          </h1>
          <p className="bout-papier">{typo('Chacun a sa team secrète. Trouve la règle de celle d’en face.')}</p>
        </div>
        {reprises.length > 0 && (
          <div className="reprises">
            {reprises.map((r) => (
              <button key={r.titre} type="button" className="reprise" onClick={r.reprendre}>
                <strong>{r.titre}</strong> <span>{r.detail}</span>
              </button>
            ))}
          </div>
        )}
        <div className="choix-casiers">
          <button type="button" className="casier-choix camp-0" onClick={surLocal}>
            <span className="ouies" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span className="porte-nom">Un seul téléphone</span>
            <span className="precision">On se le passe</span>
            <span className="poignee" aria-hidden="true" />
          </button>
          <button type="button" className="casier-choix camp-1" onClick={surEnLigne}>
            <span className="ouies" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span className="porte-nom">Chacun le sien</span>
            <span className="precision">Avec un code</span>
            <span className="poignee" aria-hidden="true" />
          </button>
        </div>
        <div className="bas-accueil">
          <ChoixNiveau niveau={niveau} surChoix={surNiveau} />
          <button type="button" className="lien-regles" aria-haspopup="dialog" onClick={() => setRegles(true)}>
            Les règles, en vitesse
          </button>
        </div>
      </main>
      {regles && (
        <Feuille titre="Les règles" surFermer={() => setRegles(false)}>
          <Regles />
        </Feuille>
      )}
    </div>
  );
}

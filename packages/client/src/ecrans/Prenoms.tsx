import { useState } from 'react';

import { NOM_MAX, type Niveau } from '@teamtom/engine';

import { DecorPorte } from '../composants/Decor.js';
import { lirePrenoms } from '../lib/memoire.js';
import { typo } from '../lib/textes.js';

export function Prenoms({ niveau, erreur, surDebut, surRetour }: { niveau: Niveau; erreur: string | null; surDebut: (n: [string, string]) => void; surRetour: () => void }) {
  const [noms, setNoms] = useState(lirePrenoms);
  return (
    <div className="ecran prenoms">
      <header className="barre">
        <button type="button" className="retour" onClick={surRetour}>
          Retour
        </button>
      </header>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          surDebut(noms);
        }}
      >
        <h1>{typo('À qui sont les casiers ?')}</h1>
        <div className="deux-noms">
          {([0, 1] as const).map((c) => (
            <label key={c} className={`casier-nom tole camp-${c}`}>
              <DecorPorte camp={c} vie={false} />
              <span className="ouies" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              <span className="quel-casier">Casier {c === 0 ? 'bleu' : 'jaune'}</span>
              <input
                value={noms[c]}
                maxLength={NOM_MAX}
                onChange={(e) => {
                  const v = e.target.value;
                  setNoms(c === 0 ? [v, noms[1]] : [noms[0], v]);
                }}
                placeholder="Prénom"
                autoComplete="off"
                autoCapitalize="words"
                spellCheck={false}
                enterKeyHint={c === 0 ? 'next' : 'go'}
                onKeyDown={(e) => {
                  // « Suivant » sur le clavier du téléphone passe au second casier.
                  if (e.key !== 'Enter' || c === 1 || noms[1].trim() !== '') return;
                  e.preventDefault();
                  e.currentTarget.closest('form')?.querySelectorAll('input')[1]?.focus();
                }}
              />
            </label>
          ))}
        </div>
        {erreur && (
          <p className="avis-machine erreur" role="alert">
            {erreur}
          </p>
        )}
        <button type="submit" className="touche">
          Distribuer les teams
        </button>
        <p className="detail">{niveau === 'facile' ? 'Des teams faciles, qui se voient ou s’entendent.' : 'Toutes les teams, même les retorses.'}</p>
      </form>
    </div>
  );
}

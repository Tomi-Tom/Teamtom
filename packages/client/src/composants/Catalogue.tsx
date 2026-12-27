/** Toutes les teams, à feuilleter. Pendant une partie, il ne montre que ce qui peut y sortir. */
import { FAMILLES, NIVEAUX, texteTeam, type Difficulte, type Famille, type Niveau } from '@teamtom/engine';
import { useDeferredValue, useMemo, useState } from 'react';

import { compter, famillesPermises, ranger, type Limites } from '../lib/catalogue.js';
import { NOMS_NIVEAUX } from '../lib/reglages.js';
import { typo } from '../lib/textes.js';
import { Feuille } from './Feuille.js';

const MOT: Record<Difficulte, string> = { facile: 'facile', moyen: 'moyenne', corse: 'corsée' };

export function Catalogue({ limites = null, surFermer }: { limites?: Limites | null; surFermer: () => void }) {
  const [cherche, setCherche] = useState('');
  const [niveau, setNiveau] = useState<Niveau>(limites?.niveau ?? 'tout');
  const [famille, setFamille] = useState<Famille | null>(null);
  const tape = useDeferredValue(cherche);
  const rayons = useMemo(() => ranger({ cherche: tape, niveau, famille }, limites), [tape, niveau, famille, limites]);
  const n = compter(rayons);
  return (
    <Feuille titre="Toutes les teams" className="catalogue" surFermer={surFermer}>
      <div className="catalogue-filtres">
        <input
          type="search"
          aria-label="Chercher une team ou un personnage"
          placeholder="Une team, un personnage…"
          value={cherche}
          onChange={(e) => setCherche(e.target.value)}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="search"
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        />
        <div className="segments" role="group" aria-label="Niveau">
          {[...NIVEAUX].map((x) => (
            <button key={x} type="button" aria-pressed={niveau === x} onClick={() => setNiveau(x)}>
              {NOMS_NIVEAUX[x]}
            </button>
          ))}
        </div>
        <div className="puces en-ligne-droite" role="group" aria-label="Famille">
          <button type="button" aria-pressed={famille === null} onClick={() => setFamille(null)}>
            Toutes les familles
          </button>
          {famillesPermises(limites).map((f) => (
            <button key={f} type="button" aria-pressed={famille === f} onClick={() => setFamille(famille === f ? null : f)}>
              {FAMILLES[f]}
            </button>
          ))}
        </div>
      </div>
      <div className="catalogue-liste">
        <p className="catalogue-compte" role="status">
          {n === 0 ? typo('Aucune team comme ça. Un autre mot ?') : `${n} team${n > 1 ? 's' : ''}`}
          {limites?.ecrites && typo(' Ici chacun a écrit la sienne : ce ne sont que des idées.')}
        </p>
        {rayons.map((r) => (
          <section key={r.famille} aria-label={r.nom}>
            <h3>{r.nom}</h3>
            <ul>
              {r.teams.map((t) => (
                <li key={t.id}>
                  <strong>{typo(texteTeam(t.id) ?? '')}</strong> <em className={t.difficulte}>{MOT[t.difficulte]}</em>
                  <span>{typo(t.exemples.join(', '))}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Feuille>
  );
}

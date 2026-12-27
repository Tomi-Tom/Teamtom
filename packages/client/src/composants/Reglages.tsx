/** Le niveau, toujours sous la main ; le reste, dans une feuille qu'on n'est pas obligé d'ouvrir. */
import { CHOIX, CLES_FAMILLES, FAMILLES, NIVEAUX, OPTIONS_DEFAUT, lireOptions, type Niveau } from '@teamtom/engine';
import { useState, type ReactNode } from 'react';

import { NOMS_NIVEAUX, RANGEES, basculerFamille, particularites, type Reglages } from '../lib/reglages.js';
import { typo } from '../lib/textes.js';
import { Feuille } from './Feuille.js';

export interface ChoixReglagesProps {
  reglages: Reglages;
  surChoix: (r: Reglages) => void;
  /** Un salon pas encore à jour ne connaît que deux niveaux et aucun réglage. */
  limite?: boolean;
  /** D'autres liens, sur la même ligne. */
  children?: ReactNode;
}

export function ChoixReglages({ reglages, surChoix, limite = false, children }: ChoixReglagesProps) {
  const [ouvert, setOuvert] = useState(false);
  const { niveau, options } = reglages;
  const niveaux: readonly Niveau[] = limite ? ['facile', 'tout'] : NIVEAUX;
  const dits = particularites(options);
  return (
    <div className="choix-reglages">
      <div className="niveau" role="group" aria-label={typo('Quelles teams ?')} style={{ gridTemplateColumns: `repeat(${niveaux.length}, auto)` }}>
        {niveaux.map((n) => (
          <button key={n} type="button" aria-pressed={niveau === n} onClick={() => surChoix({ ...reglages, niveau: n })}>
            {NOMS_NIVEAUX[n]}
          </button>
        ))}
      </div>
      <div className="liens">
        {!limite && (
          <button type="button" className="lien-regles" aria-haspopup="dialog" onClick={() => setOuvert(true)}>
            Réglages
          </button>
        )}
        {children}
      </div>
      {!limite && dits.length > 0 && <p className="reglages-dits">{typo(`${dits.join(', ')}.`)}</p>}
      {ouvert && (
        <Feuille titre="Réglages" surFermer={() => setOuvert(false)}>
          <PanneauReglages reglages={reglages} surChoix={surChoix} />
          <button type="button" className="touche" onClick={() => setOuvert(false)}>
            C’est réglé
          </button>
        </Feuille>
      )}
    </div>
  );
}

function PanneauReglages({ reglages, surChoix }: Pick<ChoixReglagesProps, 'reglages' | 'surChoix'>) {
  const { options } = reglages;
  const poser = (o: object) => surChoix({ ...reglages, options: lireOptions({ ...options, ...o }) });
  return (
    <div className="reglages">
      {RANGEES.map(({ cle, titre, mots, detail }) => (
        <div key={cle} className="reglage" role="group" aria-label={titre}>
          <b>{titre}</b>
          <div className="segments">
            {(CHOIX[cle] as readonly (string | number)[]).map((v, i) => (
              <button key={String(v)} type="button" aria-pressed={options[cle] === v} onClick={() => poser({ [cle]: v })}>
                {mots[i]}
              </button>
            ))}
          </div>
          <small>{typo(detail(options))}</small>
        </div>
      ))}
      <div className="reglage" role="group" aria-label="Les familles de teams">
        <b>Les familles</b>
        <div className="puces">
          {CLES_FAMILLES.map((f) => (
            <button key={f} type="button" aria-pressed={!options.sans.includes(f)} onClick={() => surChoix({ ...reglages, options: basculerFamille(options, f) })}>
              {FAMILLES[f]}
            </button>
          ))}
        </div>
      </div>
      {particularites(options).length > 0 && (
        <button type="button" className="lien" onClick={() => surChoix({ ...reglages, options: OPTIONS_DEFAUT })}>
          Tout remettre comme avant
        </button>
      )}
    </div>
  );
}

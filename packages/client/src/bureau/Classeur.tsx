/** Le classeur posé sur le banc : toutes les teams, les réglages, les règles. Un sujet par ouverture, deux pages. */
import { CHOIX, CLES_FAMILLES, FAMILLES, NIVEAUX, OPTIONS_DEFAUT, TEAMS, lireOptions, texteTeam, type Difficulte, type Famille, type Niveau, type Options } from '@teamtom/engine';
import { useDeferredValue, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { useBoite } from '../lib/boite.js';
import { compter, famillesPermises, ranger, type Limites } from '../lib/catalogue.js';
import { NOMS_NIVEAUX, RANGEES, basculerFamille, particularites, type Reglages } from '../lib/reglages.js';
import { lesRegles, typo } from '../lib/textes.js';
import { image } from './Decors.js';
import { Ruban, Touche } from './pieces.js';

function Classeur({ titre, className, surFermer, gauche, droite }: { titre: string; className: string; surFermer: () => void; gauche: ReactNode; droite: ReactNode }) {
  const { boite, surTab } = useBoite(surFermer);
  return (
    <div ref={boite} className={`b-classeur ${className}`} role="dialog" aria-modal="true" aria-label={titre} tabIndex={-1} onKeyDown={surTab}>
      <img className="b-classeur-fond" {...image('classeur')} />
      <div className="b-scene">
        <div className="b-page gauche">
          <h2>{titre}</h2>
          {gauche}
        </div>
        <div className="b-page droite">{droite}</div>
        <button type="button" className="b-fermer" onClick={surFermer} aria-label="Fermer">
          Fermer <Touche t="Échap" />
        </button>
      </div>
    </div>
  );
}

const MOT: Record<Difficulte, string> = { facile: 'facile', moyen: 'moyenne', corse: 'corsée' };

function Choix<T extends string | number>({ titre, valeurs, ici, surChoix }: { titre: string; valeurs: readonly (readonly [T, string])[]; ici: T; surChoix: (v: T) => void }) {
  return (
    <div className="b-choix" role="group" aria-label={titre}>
      {valeurs.map(([v, mot]) => (
        <button key={String(v)} type="button" aria-pressed={ici === v} onClick={() => surChoix(v)}>
          {mot}
        </button>
      ))}
    </div>
  );
}
const niveaux = (l: readonly Niveau[] = NIVEAUX) => l.map((n) => [n, NOMS_NIVEAUX[n]] as const);

/** Pendant une partie, le catalogue ne montre que ce qui peut y sortir. */
export function ClasseurTeams({ limites = null, surFermer }: { limites?: Limites | null; surFermer: () => void }) {
  const [cherche, setCherche] = useState('');
  const [niveau, setNiveau] = useState<Niveau>(limites?.niveau ?? 'tout');
  const [famille, setFamille] = useState<Famille | null>(null);
  const tape = useDeferredValue(cherche);
  const rayons = useMemo(() => ranger({ cherche: tape, niveau, famille }, limites), [tape, niveau, famille, limites]);
  // L'index à gauche compte pour toutes les familles, même quand on n'en lit qu'une.
  const comptes = useMemo(() => new Map(ranger({ cherche: tape, niveau, famille: null }, limites).map((r) => [r.famille, r.teams.length])), [tape, niveau, limites]);
  const n = compter(rayons);
  const total = [...comptes.values()].reduce((a, b) => a + b, 0);
  const page = useRef<HTMLDivElement>(null);
  const champ = useRef<HTMLInputElement>(null);
  useEffect(() => champ.current?.focus({ preventScroll: true }), []);
  useEffect(() => {
    if (page.current) page.current.scrollTop = 0;
  }, [tape, niveau, famille]);
  return (
    <Classeur
      titre="Toutes les teams"
      className="b-teams"
      surFermer={surFermer}
      gauche={
        <>
          <input
            ref={champ}
            type="search"
            className="b-champ"
            aria-label="Chercher une team ou un personnage"
            placeholder="Un mot, un personnage"
            value={cherche}
            onChange={(e) => setCherche(e.target.value)}
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
          />
          <Choix titre="Niveau" valeurs={niveaux()} ici={niveau} surChoix={setNiveau} />
          <div className="b-index" role="group" aria-label="Famille">
            <button type="button" aria-pressed={famille === null} onClick={() => setFamille(null)}>
              <span>Toutes les familles</span> <b>{total}</b>
            </button>
            {famillesPermises(limites).map((f) => (
              <button key={f} type="button" aria-pressed={famille === f} onClick={() => setFamille(famille === f ? null : f)}>
                <span>{FAMILLES[f]}</span> <b>{comptes.get(f) ?? 0}</b>
              </button>
            ))}
          </div>
        </>
      }
      droite={
        <>
          <p className="b-compte" role="status">
            {n === 0 ? typo('Aucune team comme ça. Un autre mot ?') : `${n} team${n > 1 ? 's' : ''}`}
            {n === TEAMS.length && ' de personnages'}
            {limites?.ecrites && typo('. Ici chacun a écrit la sienne : ce ne sont que des idées.')}
          </p>
          <div ref={page} className="b-liste" tabIndex={0} role="region" aria-label="La liste des teams">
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
        </>
      }
    />
  );
}

const ICI = 3;
/** `limite` : un salon pas encore à jour ne connaît que deux niveaux et aucun réglage. */
export function ClasseurReglages({ reglages, surChoix, limite = false, surFermer }: { reglages: Reglages; surChoix: (r: Reglages) => void; limite?: boolean; surFermer: () => void }) {
  const { niveau, options } = reglages;
  const poser = (o: object) => surChoix({ ...reglages, options: lireOptions({ ...options, ...o }) });
  const rangee = ({ cle, titre, mots, detail }: (typeof RANGEES)[number]) => (
    <div key={cle} className="b-reglage">
      <h3>{titre}</h3>
      <Choix titre={titre} valeurs={(CHOIX[cle] as readonly (string | number)[]).map((v, i) => [v, mots[i] ?? ''] as const)} ici={options[cle]} surChoix={(v) => poser({ [cle]: v })} />
      <p>{typo(detail(options))}</p>
    </div>
  );
  const fini = (
    <button type="button" className="b-fini" onClick={surFermer}>
      C’est réglé
    </button>
  );
  return (
    <Classeur
      titre="Réglages"
      className="b-reglages"
      surFermer={surFermer}
      gauche={
        <>
          <div className="b-reglage">
            <h3>{typo('Quelles teams ?')}</h3>
            <Choix titre={typo('Quelles teams ?')} valeurs={niveaux(limite ? ['facile', 'tout'] : NIVEAUX)} ici={niveau} surChoix={(n) => surChoix({ ...reglages, niveau: n })} />
          </div>
          {!limite && RANGEES.slice(0, ICI).map(rangee)}
        </>
      }
      droite={
        limite ? (
          fini
        ) : (
          <>
            {RANGEES.slice(ICI).map(rangee)}
            <div className="b-reglage">
              <h3>Les familles</h3>
              <div className="b-familles" role="group" aria-label="Les familles de teams">
                {CLES_FAMILLES.map((f) => (
                  <button key={f} type="button" aria-pressed={!options.sans.includes(f)} onClick={() => surChoix({ ...reglages, options: basculerFamille(options, f) })}>
                    {FAMILLES[f]}
                  </button>
                ))}
              </div>
            </div>
            <div className="b-pied">
              {particularites(options).length > 0 && (
                <button type="button" className="b-lien" onClick={() => surChoix({ ...reglages, options: OPTIONS_DEFAUT })}>
                  Tout remettre comme avant
                </button>
              )}
              {fini}
            </div>
          </>
        )
      }
    />
  );
}

export function ClasseurRegles({ options = OPTIONS_DEFAUT, surFermer }: { options?: Options; surFermer: () => void }) {
  const l = lesRegles(options);
  const visuels: ReactNode[] = [
    <p key="team" className="b-mini-fiche">
      <b>Team</b> qui portent un chapeau
    </p>,
    <p key="tour" className="b-mini-rubans">
      <span>
        <Ruban texte="Zorro" ton="dedans" /> dedans
      </span>
      <span>
        <Ruban texte="Heidi" ton="dehors" /> dehors
      </span>
    </p>,
  ];
  const point = (t: string, i: number) => (
    <li key={t}>
      <p>{t}</p>
      {visuels[i]}
    </li>
  );
  return (
    <Classeur titre="Les règles" className="b-regles" surFermer={surFermer} gauche={<ol>{l.slice(0, 2).map(point)}</ol>} droite={<ol start={3} style={{ counterReset: 'point 2' }}>{l.slice(2).map((t, i) => point(t, i + 2))}</ol>} />
  );
}

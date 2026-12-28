/** L'accueil de l'ordinateur : deux casiers ouverts, un prénom dans chacun, et le jeu en ligne sur la porte jaune. */
import { useState, type FormEvent, type ReactNode } from 'react';

import { NOM_MAX } from '@teamtom/engine';
import { normaliserCode } from '@teamtom/server/protocole';

import type { AccueilGrandProps } from '../ecrans/AccueilGrand.js';
import { adresseCanal } from '../en-ligne/adresse.js';
import { lireNom } from '../en-ligne/memoire.js';
import { lirePrenoms } from '../lib/memoire.js';
import { NOMS_NIVEAUX, particularites, type Reglages } from '../lib/reglages.js';
import { typo } from '../lib/textes.js';
import { ClasseurReglages, ClasseurRegles, ClasseurTeams } from './Classeur.js';
import { Arcade, Autocollant, Banderole, Consigne, Plaque, Scene, Son } from './pieces.js';

/** La fente de l'étiqueteuse, qui dit les réglages et ouvre leur page. */
export function PanneauReglages({ reglages, surChoix, limite = false }: { reglages: Reglages; surChoix: (r: Reglages) => void; limite?: boolean }) {
  const [ouvert, setOuvert] = useState(false);
  const { manches } = reglages.options;
  const autres = limite ? 0 : particularites(reglages.options).filter((x) => !x.startsWith('premier à')).length;
  return (
    <>
      <button type="button" className="b-panneau" aria-label="Réglages" aria-haspopup="dialog" onClick={() => setOuvert(true)}>
        <b>Réglages</b>
        <span>
          Teams {NOMS_NIVEAUX[reglages.niveau].toLowerCase()}
          {!limite && `, ${manches === 0 ? 'sans fin' : `premier à ${manches}`}`}
        </span>
        {autres > 0 && <span>et {autres === 1 ? 'un autre choix' : `${autres} autres choix`}</span>}
      </button>
      {ouvert && <ClasseurReglages reglages={reglages} surChoix={surChoix} limite={limite} surFermer={() => setOuvert(false)} />}
    </>
  );
}

/** La porte bleue : le jeu en trois phrases. */
export function LeJeu() {
  return (
    <section className="b-aile gauche camp-bleu" aria-label="Le jeu">
      <h2>Le jeu</h2>
      <ol>
        <li>Chacun reçoit une team secrète.</li>
        <li>{typo('Propose un personnage : dedans ou dehors ?')}</li>
        <li>Trouve la règle d’en face.</li>
      </ol>
      <Autocollant camp={0} />
    </section>
  );
}

/** Une cavité de l'accueil, avec sa fiche mystère. */
export function Niche({ cote, children }: { cote: 'gauche' | 'droite'; children: ReactNode }) {
  return (
    <div className={`b-niche ${cote}`}>
      <div className="b-fiche mystere" aria-hidden="true">
        <h2>Team</h2>
        <strong>?</strong>
      </div>
      {children}
    </div>
  );
}

export function Champ({ label, valeur, surValeur, max = NOM_MAX, placeholder = 'Prénom', className = '' }: { label: string; valeur: string; surValeur: (v: string) => void; max?: number; placeholder?: string; className?: string }) {
  return (
    <label className={`b-etiquette-champ ${className}`}>
      <span>{typo(label)}</span>
      <input className="b-champ" value={valeur} maxLength={max} onChange={(e) => surValeur(e.target.value)} placeholder={placeholder} autoComplete="off" autoCapitalize="words" spellCheck={false} />
    </label>
  );
}

export function AccueilBureau({ reglages, surReglages, reprises, surJouer, surEntrer }: AccueilGrandProps) {
  const [noms, setNoms] = useState(lirePrenoms);
  const [nom, setNom] = useState(lireNom);
  const [code, setCode] = useState('');
  const [refusLocal, setRefusLocal] = useState<string | null>(null);
  const [refusLigne, setRefusLigne] = useState<string | null>(null);
  const [classeur, setClasseur] = useState<'regles' | 'teams' | null>(null);
  const enLigne = adresseCanal() !== null;

  const entrer = (avecCode: boolean) => {
    const c = normaliserCode(code);
    if (nom.trim() === '') setRefusLigne('Écris d’abord ton prénom.');
    else if (avecCode && c === null) setRefusLigne('Le code fait quatre lettres, comme KZQB.');
    else surEntrer({ nom, code: avecCode ? c : null });
  };

  return (
    <Scene
      nom="accueil"
      fond="accueil"
      etabli="etabli-deux"
      barre={
        <>
          <Arcade />
          <span className="b-liens">
            <button type="button" aria-haspopup="dialog" onClick={() => setClasseur('teams')}>
              Toutes les teams
            </button>
            <button type="button" aria-haspopup="dialog" onClick={() => setClasseur('regles')}>
              Les règles
            </button>
            <Son />
          </span>
        </>
      }
    >
      <Banderole
        label="Teamtom"
        bandes={[
          { texte: 'Team', ton: 'bleu' },
          { texte: 'Tom', ton: 'jaune' },
        ]}
      />
      <LeJeu />
      <form
        className="b-depart"
        aria-label="Sur le même écran"
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          setRefusLocal(surJouer(noms));
        }}
      >
        {([0, 1] as const).map((c) => (
          <Niche key={c} cote={c === 0 ? 'gauche' : 'droite'}>
            <Champ label={c === 0 ? 'Casier bleu' : 'Casier jaune'} valeur={noms[c]} surValeur={(v) => setNoms(c === 0 ? [v, noms[1]] : [noms[0], v])} />
          </Niche>
        ))}
        <button type="submit" className="b-touche">
          Distribuer les teams
        </button>
      </form>
      <section
        className="b-aile droite camp-jaune"
        aria-label="Chacun son écran"
        onKeyDown={(e) => {
          // Avec un code, Entrée rejoint ; sans code, elle ouvre.
          if (e.key !== 'Enter' || !(e.target instanceof HTMLInputElement)) return;
          e.preventDefault();
          entrer(code.trim() !== '');
        }}
      >
        <h2>Chacun son écran</h2>
        {enLigne ? (
          <>
            <Champ label="Ton prénom" valeur={nom} surValeur={setNom} />
            <button type="button" className="b-plein" onClick={() => entrer(false)}>
              Ouvrir une partie
            </button>
            <div className="b-code">
              <Champ label="Tu as reçu un code ?" valeur={code} surValeur={(v) => setCode(v.toUpperCase())} max={8} placeholder="KZQB" />
              <button type="button" className="b-plein" onClick={() => entrer(true)}>
                Rejoindre
              </button>
            </div>
            {refusLigne && (
              <p className="b-refus" role="alert">
                {typo(refusLigne)}
              </p>
            )}
          </>
        ) : (
          <p>{typo('Bientôt : le jeu en ligne arrive.')}</p>
        )}
        {!refusLigne && <Autocollant camp={1} />}
      </section>
      <Consigne
        gestes={
          reprises.length > 0 &&
          reprises.map((r) => (
            <Plaque key={r.titre} className="b-reprise" onClick={r.reprendre}>
              <b>{r.titre}</b> {r.detail}
            </Plaque>
          ))
        }
      >
        {refusLocal ? (
          <p className="b-refus b-h1" role="alert">
            {typo(refusLocal)}
          </p>
        ) : (
          reprises.length === 0 && <p className="b-h1">{typo('Sur le même écran : un prénom par casier, et c’est parti.')}</p>
        )}
      </Consigne>
      <PanneauReglages reglages={reglages} surChoix={surReglages} />
      {classeur === 'teams' && <ClasseurTeams surFermer={() => setClasseur(null)} />}
      {classeur === 'regles' && <ClasseurRegles options={reglages.options} surFermer={() => setClasseur(null)} />}
    </Scene>
  );
}

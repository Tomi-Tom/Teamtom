/** Avant la manche : garder une team sur trois, ou écrire la sienne. */
import { TEAM_LIBRE, TEAM_MAX, trouverTeam, type Action, type Joueur } from '@teamtom/engine';
import { useState } from 'react';

import { typo } from '../lib/textes.js';

export interface ChoisirTeamProps {
  joueur: Joueur;
  donne: 'trois' | 'libre';
  /** À deux sur le même écran, rien ne s'affiche avant que l'autre ait regardé ailleurs. */
  couvert: boolean;
  bloque: boolean;
  erreur: string | null;
  agir: (a: Action) => void;
}

export function ChoisirTeam({ joueur: j, donne, couvert, bloque, erreur, agir }: ChoisirTeamProps) {
  const [decouvert, setDecouvert] = useState(!couvert);
  const [texte, setTexte] = useState(j.team === TEAM_LIBRE ? (j.texte ?? '') : '');
  if (!decouvert) {
    return (
      <div className="choisir-team">
        <button type="button" className="touche" onClick={() => setDecouvert(true)}>
          {donne === 'trois' ? 'Voir mes trois teams' : 'Écrire ma team'}
        </button>
      </div>
    );
  }
  if (donne === 'trois') {
    return (
      <div className="choisir-team" role="group" aria-label="Tes trois teams">
        <p>Garde celle que tu préfères.</p>
        {j.choix.map((id) => (
          <button key={id} type="button" className="fiche-choix" disabled={bloque} aria-pressed={j.team === id} onClick={() => agir({ t: 'choisir', id })}>
            <small>Team des personnages</small> <strong>{typo(`qui ${trouverTeam(id)?.texte ?? ''}`)}</strong>
          </button>
        ))}
      </div>
    );
  }
  return (
    <form
      className="choisir-team"
      onSubmit={(e) => {
        e.preventDefault();
        if (!bloque) agir({ t: 'ecrire', texte });
      }}
    >
      <label htmlFor="ma-team">C’est la team des personnages qui…</label>
      <input
        id="ma-team"
        value={texte}
        maxLength={TEAM_MAX}
        onChange={(e) => setTexte(e.target.value)}
        placeholder="ont une cape"
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="none"
        spellCheck={false}
        enterKeyHint="done"
      />
      {erreur && (
        <p className="avis-machine erreur" role="alert">
          {typo(erreur)}
        </p>
      )}
      <p>{typo('Il faut pouvoir répondre oui ou non pour n’importe quel personnage, et en connaître une dizaine.')}</p>
      <button type="submit" className="touche" disabled={bloque || texte.trim() === ''}>
        C’est ma team
      </button>
      <button type="button" className="touche discrete" disabled={bloque} onClick={() => agir({ t: 'changer' })}>
        Pas d’idée, tire-m’en une
      </button>
    </form>
  );
}

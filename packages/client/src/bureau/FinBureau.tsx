/** La fin d'une manche : les deux casiers sont ouverts, on voit enfin les deux fiches. */
import { useState } from 'react';

import { OPTIONS_DEFAUT, gagnants, texteDe, vainqueur, type Camp } from '@teamtom/engine';

import type { FinProps } from '../composants/Fin.js';
import { useRaccourcis } from '../lib/raccourcis.js';
import type { Reglages } from '../lib/reglages.js';
import { useRevelation } from '../lib/revelation.js';
import { partager, textePartage, titreFin, typo } from '../lib/textes.js';
import { PanneauReglages } from './AccueilBureau.js';
import { ClasseurTeams } from './Classeur.js';
import { Arcade, Autocollant, Banderole, Consigne, Etiquettes, Fiche, Scene, Score, Son, Tas, Touche, couleur } from './pieces.js';

export function FinBureau({ partie: p, moi, agir, bloque = false, bandeau, sortie, limite = false }: FinProps) {
  const [reglages, setReglages] = useState<Reglages>({ niveau: p.niveau, options: p.edition < 2 ? OPTIONS_DEFAUT : p.options });
  const [note, setNote] = useState<string | null>(null);
  const [teams, setTeams] = useState(false);
  const { titre, detail } = titreFin(p, moi);
  const { revele } = useRevelation(p, moi);
  const g = gagnants(p);
  const rejouer = () => agir(moi ?? 0, { t: 'rejouer', ...reglages });
  useRaccourcis(true, { Enter: revele && !bloque && rejouer }, `${p.manche}-${String(revele)}`);
  const cote = (c: Camp, v: 'dedans' | 'dehors') => {
    const liste = p.joueurs[c].porte.filter((e) => e.verdict === v);
    return (
      <>
        <h3>{v === 'dedans' ? 'Dedans' : 'Dehors'}</h3>
        <Tas debut max={30} cle={`${String(revele)}-${liste.length}`}>
          {liste.length === 0 ? <p className="b-vide">Personne.</p> : <Etiquettes liste={liste} titre={`${v === 'dedans' ? 'Dans' : 'Pas dans'} la team de ${p.joueurs[c].nom}`} />}
        </Tas>
      </>
    );
  };
  return (
    <Scene
      nom="fin"
      fond="accueil"
      etabli="etabli-deux"
      barre={
        <>
          <Arcade />
          <p className="b-tour">Manche {p.manche}</p>
          <span className="b-liens">
            <button
              type="button"
              onClick={async () => {
                const r = await partager(typo(textePartage(p)), window.location.origin);
                setNote(r === 'copie' ? 'Copié : tu n’as plus qu’à coller.' : r === 'rien' ? 'Le partage n’est pas possible ici.' : null);
              }}
            >
              Partager
            </button>
            <button type="button" aria-haspopup="dialog" onClick={() => setTeams(true)}>
              Toutes les teams
            </button>
            <Son />
            {sortie}
          </span>
        </>
      }
    >
      <Banderole label={titre} bandes={[{ texte: titre, ton: g.length === 1 && g[0] !== undefined ? couleur(g[0]) : '' }]} />
      {([0, 1] as const).map((c) => (
        <section key={c} className={`b-aile ${c === 0 ? 'gauche' : 'droite'} camp-${couleur(c)}`}>
          {cote(c, 'dehors')}
          {p.joueurs[c].porte.filter((e) => e.verdict === 'dehors').length < 4 && <Autocollant camp={c} />}
        </section>
      ))}
      {([0, 1] as const).map((c) => (
        <section key={c} className={`b-niche ${c === 0 ? 'gauche' : 'droite'} ${revele ? 'revele' : ''}`} aria-label={`Casier de ${p.joueurs[c].nom}`}>
          {revele ? (
            <Fiche titre={p.joueurs[c].nom} texte={texteDe(p.joueurs[c]) ?? ''} />
          ) : (
            <div className="b-fiche mystere">
              <h2>{p.joueurs[c].nom}</h2>
              <strong>?</strong>
            </div>
          )}
          {cote(c, 'dedans')}
        </section>
      ))}
      <Consigne bandeau={bandeau} gestes={<Score partie={p} />}>
        <p className="b-h1" role="status">
          {note ? typo(note) : detail}
        </p>
      </Consigne>
      <PanneauReglages reglages={reglages} surChoix={setReglages} limite={limite} />
      <button type="button" className="b-touche" disabled={bloque} onClick={rejouer}>
        {vainqueur(p) === null ? 'Rejouer' : 'Nouvelle partie'} <Touche t="↵" />
      </button>
      {teams && <ClasseurTeams surFermer={() => setTeams(false)} />}
    </Scene>
  );
}

/** Les deux casiers s'ouvrent : on voit enfin ce qu'il y avait dedans. */
import { BoutonSon, bruitages, contexte } from '@tombp/arcade';
import { useEffect, useState, type ReactNode } from 'react';

import { OPTIONS_DEFAUT, autre, gagnants, texteDe, vainqueur, type Action, type Camp, type Partie } from '@teamtom/engine';

import { mouvementReduit, useClavier, useGrand, vibrer } from '../lib/ecran.js';
import { useRaccourcis } from '../lib/raccourcis.js';
import type { Reglages } from '../lib/reglages.js';
import { sons } from '../lib/sons.js';
import { partager, textePartage, titreFin, typo } from '../lib/textes.js';
import { Casier, PapierTeam } from './Casier.js';
import { Etiquette } from './Etiquette.js';
import { Mur } from './Mur.js';
import { Raccourci } from './Raccourci.js';
import { ChoixReglages } from './Reglages.js';

export interface FinProps {
  partie: Partie;
  moi: Camp | null;
  agir: (camp: Camp, a: Action) => void;
  bloque?: boolean;
  bandeau?: ReactNode;
  sortie: ReactNode;
  /** Le salon ne connaît pas les réglages. */
  limite?: boolean;
}

export function Fin({ partie: p, moi, agir, bloque = false, bandeau, sortie, limite = false }: FinProps) {
  const [ouvert, setOuvert] = useState(false);
  /** Les fiches montrent d'abord leur « ? », puis se retournent. */
  const [revele, setRevele] = useState(false);
  const [reglages, setReglages] = useState<Reglages>({ niveau: p.niveau, options: p.edition < 2 ? OPTIONS_DEFAUT : p.options });
  const [note, setNote] = useState<string | null>(null);
  const { titre, detail } = titreFin(p, moi);
  const g = gagnants(p);
  const grand = useGrand();
  const gauche: Camp = moi ?? 0;
  const droite = autre(gauche);
  const rejouer = () => agir(moi ?? 0, { t: 'rejouer', ...reglages });
  useRaccourcis(useClavier(), { Enter: revele && !bloque && rejouer }, `${p.manche}-${String(revele)}`);

  useEffect(() => {
    const reduit = mouvementReduit();
    const a = window.setTimeout(() => {
      setOuvert(true);
      if (contexte()) sons.porte();
    }, reduit ? 0 : 450);
    const b = window.setTimeout(() => {
      setRevele(true);
      vibrer([20, 40, 50]);
      if (contexte()) bruitages.verdict(moi === null || g.includes(moi) ? 'gagne' : 'perdu');
    }, reduit ? 0 : 1350);
    return () => {
      window.clearTimeout(a);
      window.clearTimeout(b);
    };
    // Une seule ouverture par fin de manche.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="ecran fin">
      <header className="barre">
        <p className="tour">
          <strong>Manche {p.manche}</strong>
        </p>
        <BoutonSon />
      </header>
      {bandeau}
      <main>
        <h1>{titre}</h1>
        <p className="detail">{detail}</p>
        <div className={`deux-casiers ${ouvert ? 'allume' : ''}`}>
          {([0, 1] as const).map((c) => (
            <Casier
              key={c}
              camp={c}
              nom={p.joueurs[c].nom}
              className={`${c === gauche ? 'a-gauche' : 'a-droite'} ${p.joueurs[c].porte.length > 7 ? 'bien-rempli' : ''}`}
              ouvert={ouvert}
              dedans={
                <>
                  <p className="fond-nom">{p.joueurs[c].nom}</p>
                  <PapierTeam key={String(revele)} cachee={!revele} texte={texteDe(p.joueurs[c]) ?? ''} />
                  {grand && (
                    <Mur cle={String(p.joueurs[c].porte.length)} ajuste className="bilan">
                      <Collees partie={p} camp={c} />
                    </Mur>
                  )}
                </>
              }
            />
          ))}
        </div>
        <p className="score" aria-label={`Manches gagnées : ${p.joueurs[0].nom} ${p.joueurs[0].victoires}, ${p.joueurs[1].nom} ${p.joueurs[1].victoires}`}>
          <span className={`camp-${grand ? gauche : 0}`}>{p.joueurs[grand ? gauche : 0].nom}</span>
          <b>
            {p.joueurs[grand ? gauche : 0].victoires} – {p.joueurs[grand ? droite : 1].victoires}
          </b>
          <span className={`camp-${grand ? droite : 1}`}>{p.joueurs[grand ? droite : 1].nom}</span>
        </p>
        <div className="actions-fin">
          <button type="button" className="touche" disabled={bloque} onClick={rejouer}>
            {vainqueur(p) === null ? 'Rejouer' : 'Nouvelle partie'} <Raccourci touche="Entrée" />
          </button>
          <a className="touche discrete" href="https://arcade.tombp.fr/#TBP-014">
            L’arcade
          </a>
          <button
            type="button"
            className="touche discrete"
            onClick={async () => {
              const r = await partager(typo(textePartage(p)), window.location.origin);
              setNote(r === 'copie' ? 'Copié : tu n’as plus qu’à coller.' : r === 'rien' ? 'Le partage n’est pas possible ici.' : null);
            }}
          >
            Partager
          </button>
        </div>
        <p className="note" role="status">
          {note && typo(note)}
        </p>
        <ChoixReglages reglages={reglages} surChoix={setReglages} limite={limite} />
        {!grand && (
          <details className="recap">
            <summary>Revoir les étiquettes</summary>
            {([0, 1] as const).map((c) => (
              <div key={c} className={`recap-porte tole camp-${c}`}>
                <h2>Porte de {p.joueurs[c].nom}</h2>
                <Collees partie={p} camp={c} />
              </div>
            ))}
          </details>
        )}
        {sortie}
      </main>
    </div>
  );
}

function Collees({ partie: p, camp }: { partie: Partie; camp: Camp }) {
  const { nom, porte } = p.joueurs[camp];
  if (porte.length === 0) return <p>Rien de collé.</p>;
  return (
    <ul className="etiquettes" aria-label={`Étiquettes sur la porte de ${nom}`}>
      {porte.map((e) => (
        <li key={e.id}>
          <Etiquette e={e} neuve={false} surToucher={null} />
        </li>
      ))}
    </ul>
  );
}

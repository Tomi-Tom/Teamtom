/**
 * L'accueil sur ordinateur et tablette : le titre et les règles d'un côté, les
 * deux casiers de l'autre. On joue depuis ici : prénoms et code se tapent sur la porte.
 */
import { BoutonSon, LienArcade } from '@tombp/arcade';
import { useState, type FormEvent, type ReactNode } from 'react';

import { NOM_MAX, type Camp } from '@teamtom/engine';
import { normaliserCode } from '@teamtom/server/protocole';

import { Catalogue } from '../composants/Catalogue.js';
import { DecorFond, DecorPorte } from '../composants/Decor.js';
import { Feuille } from '../composants/Feuille.js';
import { Regles } from '../composants/Regles.js';
import { ChoixReglages } from '../composants/Reglages.js';
import { adresseCanal } from '../en-ligne/adresse.js';
import type { Entree } from '../en-ligne/EnLigne.js';
import { lireNom } from '../en-ligne/memoire.js';
import { lirePrenoms } from '../lib/memoire.js';
import { typo } from '../lib/textes.js';
import { Reprises, TitreColle, type AccueilProps } from './Accueil.js';

export interface AccueilGrandProps extends Pick<AccueilProps, 'reglages' | 'surReglages' | 'reprises'> {
  /** Rend le message à afficher si un prénom ne va pas. */
  surJouer: (noms: [string, string]) => string | null;
  surEntrer: (e: Entree) => void;
}

function Porte({ camp, titre, detail, children }: { camp: Camp; titre: string; detail: string; children: ReactNode }) {
  return (
    <section className={`porte-accueil camp-${camp}`} aria-label={titre}>
      {camp === 1 && (
        <div className="entrebaillement" aria-hidden="true">
          <DecorFond />
          <span className="fiche cachee">
            <b>Team</b>
            <strong className="mystere">?</strong>
          </span>
        </div>
      )}
      <div className="panneau-accueil tole">
        <DecorPorte camp={camp} vie={false} />
        <span className="ouies" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <h2 className="porte-nom">{titre}</h2>
        <p className="precision">{typo(detail)}</p>
        {children}
      </div>
    </section>
  );
}

function Etapes() {
  return (
    <ol className="etapes" aria-label="Les règles">
      <li>
        <p>
          <strong>Chacun sa team secrète.</strong> Des personnages qui ont un point commun.
        </p>
        <span className="mini-fiche">
          <b>Team</b> qui portent un chapeau
        </span>
      </li>
      <li>
        <p>
          <strong>Propose un personnage.</strong> En face, on te dit dedans ou dehors.
        </p>
        <span className="exemples">
          <span className="ruban dedans">
            <span className="lettres">Zorro</span>
          </span>
          <span className="ruban dehors">
            <span className="lettres">Heidi</span>
          </span>
        </span>
      </li>
      <li>
        <p>
          <strong>Devine la règle.</strong> Un essai par tour, à partir du 3e.
        </p>
        <span className="mini-essai">
          qui ont un chapeau <b>trouvé</b>
        </span>
      </li>
    </ol>
  );
}

export function AccueilGrand({ reglages, surReglages, reprises, surJouer, surEntrer }: AccueilGrandProps) {
  const [noms, setNoms] = useState(lirePrenoms);
  const [nom, setNom] = useState(lireNom);
  const [code, setCode] = useState('');
  const [refusLocal, setRefusLocal] = useState<string | null>(null);
  const [refusLigne, setRefusLigne] = useState<string | null>(null);
  const [feuille, setFeuille] = useState<'regles' | 'teams' | null>(null);
  const enLigne = adresseCanal() !== null;

  const entrer = (avecCode: boolean) => {
    const c = normaliserCode(code);
    if (nom.trim() === '') setRefusLigne('Écris d’abord ton prénom.');
    else if (avecCode && c === null) setRefusLigne('Le code fait quatre lettres, comme KZQB.');
    else surEntrer({ nom, code: avecCode ? c : null });
  };

  return (
    <div className="ecran accueil accueil-grand">
      <header className="barre">
        <LienArcade id="TBP-014" />
        <span className="vide" />
        <BoutonSon />
      </header>
      <main>
        <div className="cote-titre">
          <TitreColle />
          <Etapes />
          <div className="liens">
            <button type="button" className="lien-regles" aria-haspopup="dialog" onClick={() => setFeuille('teams')}>
              Toutes les teams
            </button>
            <button type="button" className="lien-regles" aria-haspopup="dialog" onClick={() => setFeuille('regles')}>
              Toutes les règles
            </button>
          </div>
        </div>
        <div className="cote-casiers">
          <Reprises reprises={reprises} />
          <div className="deux-portes">
            <Porte camp={0} titre="Sur le même écran" detail="À deux devant, chacun regarde à son tour.">
              <form
                className="formulaire"
                onSubmit={(e: FormEvent) => {
                  e.preventDefault();
                  setRefusLocal(surJouer(noms));
                }}
              >
                {([0, 1] as const).map((c) => (
                  <label key={c} className="champ-nom">
                    <span>{c === 0 ? 'Casier bleu' : 'Casier jaune'}</span>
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
                    />
                  </label>
                ))}
                {refusLocal && (
                  <p className="avis-machine erreur" role="alert">
                    {typo(refusLocal)}
                  </p>
                )}
                <button type="submit" className="touche">
                  Distribuer les teams
                </button>
              </form>
            </Porte>
            <Porte camp={1} titre="Chacun son écran" detail={enLigne ? 'Ordinateur ou téléphone, avec un code.' : 'Bientôt : le jeu en ligne arrive.'}>
              {enLigne && (
                <form
                  className="formulaire"
                  onSubmit={(e: FormEvent) => e.preventDefault()}
                  onKeyDown={(e) => {
                    // Deux boutons, donc pas d'envoi tout seul : avec un code Entrée rejoint, sans code elle ouvre.
                    if (e.key !== 'Enter' || !(e.target instanceof HTMLInputElement)) return;
                    e.preventDefault();
                    entrer(code.trim() !== '');
                  }}
                >
                  <label className="champ-nom">
                    <span>Ton prénom</span>
                    <input value={nom} maxLength={NOM_MAX} onChange={(e) => setNom(e.target.value)} placeholder="Prénom" autoComplete="off" autoCapitalize="words" spellCheck={false} />
                  </label>
                  {refusLigne && (
                    <p className="avis-machine erreur" role="alert">
                      {typo(refusLigne)}
                    </p>
                  )}
                  <button type="button" className="touche" onClick={() => entrer(false)}>
                    Ouvrir une partie
                  </button>
                  <div className="avec-code">
                    <label htmlFor="code-accueil">{typo('Ou tu as reçu un code ?')}</label>
                    <input
                      id="code-accueil"
                      value={code}
                      maxLength={8}
                      onChange={(e) => setCode(e.target.value.toUpperCase())}
                      placeholder="KZQB"
                      autoComplete="off"
                      autoCapitalize="characters"
                      spellCheck={false}
                    />
                    <button type="button" className="touche" onClick={() => entrer(true)}>
                      Rejoindre
                    </button>
                  </div>
                </form>
              )}
            </Porte>
          </div>
          <ChoixReglages reglages={reglages} surChoix={surReglages} />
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

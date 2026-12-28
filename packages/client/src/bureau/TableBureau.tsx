/**
 * La table sur ordinateur. Le casier en jeu est grand ouvert au centre : dedans,
 * c'est dedans ; dehors, c'est collé sur sa porte. Celui de l'autre attend, fermé, à droite.
 */
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';

import { PERSONNAGE_MAX, REGLE_MAX, autre, derniereChance, essaisRestants, indiceDe, texteDe, type Camp, type Partie } from '@teamtom/engine';

import type { TableProps } from '../composants/Table.js';
import { useChangements } from '../lib/changements.js';
import { limitesDe } from '../lib/catalogue.js';
import { useEtiqueteuse } from '../lib/etiqueteuse.js';
import { useGlisse } from '../lib/glisse.js';
import { useMaintien } from '../lib/maintien.js';
import { ecrireCachee, lireCachee } from '../lib/memoire.js';
import { useRaccourcis, useToucheMaintenue } from '../lib/raccourcis.js';
import { sons } from '../lib/sons.js';
import { de, motIndice, typo } from '../lib/textes.js';
import { ClasseurRegles, ClasseurTeams } from './Classeur.js';
import { Mot } from './Mot.js';
import { Autocollant, Consigne, Etiquettes, Fiche, Interpelle, Plaque, Ruban, Scene, Score, Son, Tas, Touche, couleur } from './pieces.js';

/** Le temps de voir l'étiquette se coller avant de se tourner vers l'autre casier. */
const POSE_MS = 1100;
/** Un essai plus long que ça ne tient pas sur son bout de papier : il se lit sur la porte. */
const COURT = 32;

/** Le casier qu'on regarde : il suit le jeu, avec un temps de retard quand on vient d'y coller quelque chose. */
function useCasierVu(p: Partie): Camp {
  const enJeu = autre(p.actif);
  const [vu, setVu] = useState<Camp>(enJeu);
  useEffect(() => {
    if (vu === enJeu) return;
    const id = window.setTimeout(() => setVu(enJeu), POSE_MS);
    return () => window.clearTimeout(id);
  }, [vu, enJeu]);
  return p.phase === 'proposer' ? vu : enJeu;
}

/** Le bas des papiers scotchés, en rem : « Dedans » commence juste dessous, qu'il y ait un essai raté, une idée à juger ou rien. */
function useBas(papiers: RefObject<HTMLDivElement | null>): number {
  const [bas, setBas] = useState(0);
  const mesurer = useRef(() => {});
  mesurer.current = () => {
    const e = papiers.current;
    if (e) setBas(Math.round(((e.offsetTop + e.offsetHeight) / parseFloat(getComputedStyle(document.documentElement).fontSize) || 0) * 20) / 20);
  };
  useLayoutEffect(() => mesurer.current());
  useEffect(() => {
    const m = () => mesurer.current();
    void document.fonts?.ready.then(m);
    window.addEventListener('resize', m);
    return () => window.removeEventListener('resize', m);
  }, []);
  return bas;
}

export function TableBureau({ partie: p, moi, agir, erreur = null, bloque = false, bandeau, surSortir, surPartir }: TableProps) {
  const enJeu = autre(p.actif);
  const vu = useCasierVu(p);
  const { neuve, annonce } = useChangements(p);
  const [corriger, setCorriger] = useState<{ camp: Camp; id: number } | null>(null);
  const [menu, setMenu] = useState<'menu' | 'regles' | 'teams' | 'abandon' | null>(null);

  const aRepondre = p.phase === 'juger' || p.phase === 'valider';
  // À deux devant : seulement quand c'est au propriétaire de répondre, et tant qu'il tient.
  const permis = moi === null && aRepondre;
  const maintien = useMaintien(() => sons.porte());
  // Chacun son écran : ma fiche reste découverte, sauf si je la cache.
  const [cachee, setCachee] = useState(lireCachee);
  const basculer = () => {
    sons.porte();
    ecrireCachee(!cachee);
    setCachee(!cachee);
  };
  useToucheMaintenue(maintien, permis);
  useRaccourcis(moi !== null, { t: basculer }, `${p.manche}-${p.phase}-${p.actif}`);

  const [limites] = useState(() => limitesDe(p));
  const poste = useEtiqueteuse({ partie: p, moi, agir, erreur, bloque, feuille: menu !== null || corriger !== null });
  const juge = poste.aMoi && aRepondre && p.attente !== null;

  /** Ce qu'on a le droit de lire sur la fiche de ce casier, maintenant. */
  const texteVu = (c: Camp): string | null => {
    if (moi === null) return maintien.ouvert && permis && c === enJeu ? texteDe(p.joueurs[c]) : null;
    return c === moi && !cachee ? texteDe(p.joueurs[c]) : null;
  };
  const nomTeam = (c: Camp) => (moi === c ? 'Ta team' : `La team ${de(p.joueurs[c].nom)}`);
  const toucher = (c: Camp) => ((moi === null || moi === c) && !bloque ? (id: number) => setCorriger({ camp: c, id }) : null);
  const cacher = (c: Camp) =>
    c === moi && (
      <button type="button" className="b-cacher" onClick={basculer}>
        {cachee ? 'Voir ma team' : 'Cacher'} <Touche t="T" />
      </button>
    );

  const j = p.joueurs[vu];
  const a = autre(vu);
  const rates = j.essais.filter((e) => !e.juste);
  const dernier = rates.at(-1);
  // En ligne, sous ma propre fiche, il y a déjà de quoi la cacher : les essais ratés vont tous sur la porte.
  const court = dernier && vu !== moi && dernier.texte.length <= COURT ? dernier : null;
  const surPorte = rates.filter((e) => e !== court);
  const reste = essaisRestants(p, a);
  const papiers = useRef<HTMLDivElement>(null);
  const bas = useBas(papiers);
  const tri = (c: Camp, verdict: 'dedans' | 'dehors') => p.joueurs[c].porte.filter((e) => e.verdict === verdict);
  const [dedans, dehors] = [tri(vu, 'dedans'), tri(vu, 'dehors')];
  const cle = (c: Camp) => p.joueurs[c].porte.map((e) => `${e.id}${e.verdict}${String(e.corrigee)}`).join();

  const aCorriger = corriger && (p.joueurs[corriger.camp].porte.find((e) => e.id === corriger.id) ?? null);

  return (
    <Scene
      nom="table"
      fond={couleur(vu)}
      etabli={juge ? 'etabli-choix' : 'etabli-champ'}
      barre={
        <>
          <p className="b-tour">
            Manche {p.manche}, tour <b>{p.tour}</b>
            {p.tour < p.options.regle && <span>. La règle se tente au {p.options.regle}e.</span>}
          </p>
          <Score partie={p} />
          <span className="b-liens">
            <Son />
            <button type="button" aria-haspopup="dialog" onClick={() => setMenu('menu')}>
              Menu
            </button>
          </span>
        </>
      }
    >
      <section key={`porte-${vu}`} className={`b-porte camp-${couleur(vu)}`} aria-label={`Dehors, pour la team ${de(j.nom)}`}>
        {dehors.length + surPorte.length < 4 && <Autocollant camp={vu} />}
        <h3>Dehors</h3>
        <Tas max={42} cle={`${cle(vu)}-${surPorte.length}`}>
          {dehors.length === 0 && <p className="b-vide">Ceux qui n’y sont pas se colleront sur cette porte.</p>}
          <Etiquettes liste={dehors} neuve={neuve} titre={`Pas dans la team ${de(j.nom)}`} surToucher={toucher(vu)} />
          {surPorte.length > 0 && (
            <ul className="b-essais" aria-label="Règles déjà tentées">
              {surPorte.map((e) => (
                <li key={e.id}>
                  <s>{typo(`qui ${e.texte}`)}</s> <b>raté</b>
                </li>
              ))}
            </ul>
          )}
        </Tas>
      </section>

      <section key={`fond-${vu}`} className="b-cavite" style={{ '--bas': bas } as CSSProperties} aria-label={`Dedans, pour la team ${de(j.nom)}`}>
        <h3>Dedans</h3>
        {reste !== Infinity && <p className="b-reste">{reste === 0 ? 'Plus d’essai' : reste === 1 ? 'Dernier essai' : `Encore ${reste} essais`}</p>}
        <Tas max={42} cle={`${cle(vu)}-${bas}`}>
          {dedans.length === 0 && <p className="b-vide">Encore personne.</p>}
          <Etiquettes liste={dedans} neuve={neuve} titre={`Dans la team ${de(j.nom)}`} surToucher={toucher(vu)} />
        </Tas>
      </section>

      <div key={`papiers-${vu}`} ref={papiers} className="b-papiers">
        <Fiche
          titre={nomTeam(vu)}
          indice={indiceDe(p, vu)}
          texte={texteVu(vu)}
          prise={permis && vu === enJeu ? { mot: `Maintenir pour revoir la team ${de(j.nom)}`, maintien } : null}
        />
        {cacher(vu)}
        {court && (
          <p className="b-essai">
            <s>{typo(`qui ${court.texte}`)}</s> <b>raté</b>
          </p>
        )}
        {p.phase === 'valider' && p.attente !== null && (
          <p className={`b-idee ${p.attente.length > 44 ? 'longue' : ''}`}>
            <small>{typo(moi === p.actif ? 'Ton idée :' : `${p.joueurs[p.actif].nom} dit :`)}</small> {typo(`qui ${p.attente}`)}
          </p>
        )}
      </div>

      <section key={`autre-${a}`} className={`b-autre camp-${couleur(a)}`} aria-label={`Casier de ${p.joueurs[a].nom}`}>
        <h2>{typo(nomTeam(a))}</h2>
        {indiceDe(p, a) && <p className="b-indice">{typo(motIndice(indiceDe(p, a)!))}</p>}
        {a === moi && (
          <div className="b-ma-fiche">
            {!cachee && <p>{typo(texteDe(p.joueurs[a]) ?? '')}</p>}
            {cacher(a)}
          </div>
        )}
        <Tas max={27} cle={`${cle(a)}-${String(cachee)}`}>
          {p.joueurs[a].porte.length === 0 && <p className="b-vide">Rien de collé pour l’instant.</p>}
          {(['dedans', 'dehors'] as const).map((v) => {
            const l = tri(a, v);
            return (
              l.length > 0 && (
                <div key={v} className="b-groupe">
                  <h3>{v === 'dedans' ? 'Dedans' : 'Dehors'}</h3>
                  <Etiquettes liste={l} neuve={neuve} titre={`${v === 'dedans' ? 'Dans' : 'Pas dans'} la team ${de(p.joueurs[a].nom)}`} surToucher={toucher(a)} />
                </div>
              )
            );
          })}
        </Tas>
        {p.joueurs[a].porte.length < 4 && a !== moi && <Autocollant camp={a} />}
      </section>

      <p className={`b-annonce ${annonce ? annonce.ton : 'vide'}`} role="status">
        {annonce && typo(annonce.texte)}
      </p>

      <Consigne
        bandeau={bandeau}
        gestes={
          juge && p.phase === 'juger' ? (
            <Plaque disabled={bloque} onClick={() => poste.juger('inconnu')}>
              Je ne connais pas <Touche t="↓" />
            </Plaque>
          ) : poste.saisie === 'regle' ? (
            <>
              <Plaque disabled={bloque} onClick={() => poste.jouer({ t: 'passer' })}>
                Je passe
              </Plaque>
              <Plaque aria-haspopup="dialog" onClick={() => setMenu('teams')}>
                Toutes les teams
              </Plaque>
            </>
          ) : null
        }
      >
        <h1 ref={poste.titre} tabIndex={-1} className={poste.texte.titre.length + (moi === null ? p.joueurs[poste.acteur].nom.length : 0) > 38 ? 'longue' : ''}>
          {moi === null ? <Interpelle camp={poste.acteur} nom={p.joueurs[poste.acteur].nom} titre={poste.texte.titre} /> : poste.texte.titre}
        </h1>
        {poste.erreurDite ? (
          <p className="b-refus" role="alert">
            {typo(poste.erreurDite)}
          </p>
        ) : poste.avis ? (
          <p className={`b-avis ${derniereChance(p) ? 'urgent' : ''}`}>{typo(poste.avis)}</p>
        ) : (
          <p>{poste.texte.detail}</p>
        )}
      </Consigne>

      {juge ? (
        <AChoisir
          key={p.attente}
          sorte={p.phase === 'juger' ? 'juger' : 'valider'}
          nom={p.phase === 'juger' ? (p.attente ?? '') : null}
          bloque={bloque}
          surDehors={() => (p.phase === 'juger' ? poste.juger('dehors') : poste.valider(false))}
          surDedans={() => (p.phase === 'juger' ? poste.juger('dedans') : poste.valider(true))}
        />
      ) : (
        poste.saisie && (
          <form className={`b-saisie ${poste.saisie} ${poste.aMoi ? '' : 'attend'}`} onSubmit={poste.envoyer}>
            <label className="b-fente">
              <span className={poste.saisie === 'regle' ? 'b-qui' : 'sr'}>{poste.saisie === 'regle' ? 'qui' : poste.aMoi ? 'Un personnage' : 'Prépare ta prochaine étiquette'}</span>
              <input
                id="saisie"
                ref={poste.champ}
                value={poste.saisie === 'nom' ? poste.nom : poste.regle}
                maxLength={poste.saisie === 'nom' ? PERSONNAGE_MAX : REGLE_MAX}
                onChange={(e) => poste.taper(e.target.value)}
                className={(poste.saisie === 'nom' ? poste.nom : poste.regle).length > 21 ? 'longue' : ''}
                placeholder={poste.saisie === 'regle' ? 'sont chauves' : poste.aMoi ? 'Un personnage' : 'Prépare la prochaine'}
                aria-label={poste.saisie === 'regle' ? 'C’est la team des personnages qui…' : undefined}
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
              />
            </label>
            <button type="submit" className="b-touche" disabled={bloque || !poste.aMoi}>
              {poste.saisie === 'nom' ? 'Imprimer' : 'Tenter'} <Touche t="↵" />
            </button>
          </form>
        )
      )}
      {!juge && !poste.saisie && <p className="b-fente b-affiche">…</p>}

      {corriger && aCorriger && (
        <Mot titre={typo('Une erreur ?')} surFermer={() => setCorriger(null)}>
          <p className="b-montre">
            <Ruban texte={aCorriger.nom} ton={aCorriger.verdict} />
          </p>
          <p>
            {typo(
              moi === null
                ? `C’est le casier ${de(p.joueurs[corriger.camp].nom)} : à ${p.joueurs[corriger.camp].nom} de décider.`
                : 'La correction se verra aussi en face.',
            )}
          </p>
          <div className="b-boutons">
            <Plaque
              className={aCorriger.verdict === 'dedans' ? 'rouge' : 'vert'}
              onClick={() => {
                agir(corriger.camp, { t: 'corriger', id: aCorriger.id, verdict: aCorriger.verdict === 'dedans' ? 'dehors' : 'dedans' });
                setCorriger(null);
              }}
            >
              En fait, {aCorriger.verdict === 'dedans' ? 'dehors' : 'dedans'}
            </Plaque>
            <Plaque className="claire" onClick={() => setCorriger(null)}>
              Non, c’est bon
            </Plaque>
          </div>
        </Mot>
      )}
      {menu === 'menu' && (
        <Mot titre="Pause" surFermer={() => setMenu(null)}>
          <div className="b-boutons colonne">
            <Plaque className="or" onClick={() => setMenu(null)}>
              Continuer
            </Plaque>
            <Plaque className="claire" onClick={() => setMenu('regles')}>
              Les règles
            </Plaque>
            <Plaque className="claire" onClick={() => setMenu('teams')}>
              Toutes les teams
            </Plaque>
            <Plaque className="claire" onClick={surSortir}>
              Retour à l’accueil <small>la partie est gardée</small>
            </Plaque>
            <Plaque className="claire" disabled={bloque} onClick={() => setMenu('abandon')}>
              {surPartir ? 'Abandonner ou quitter' : 'Abandonner la manche'}
            </Plaque>
          </div>
        </Mot>
      )}
      {menu === 'abandon' && (
        <Mot titre={typo(moi === null ? 'Qui abandonne ?' : 'Tu rends ta clé ?')} surFermer={() => setMenu(null)}>
          <p>Les deux casiers s’ouvrent, et la manche va à l’autre.</p>
          <div className="b-boutons colonne">
            {(moi === null ? ([0, 1] as const) : [moi]).map((c) => (
              <Plaque key={c} className="rouge" onClick={() => agir(c, { t: 'abandonner' })}>
                {moi === null ? p.joueurs[c].nom : 'Abandonner la manche'}
              </Plaque>
            ))}
            {surPartir && (
              <Plaque className="claire" onClick={surPartir}>
                Quitter la partie <small>ta place se libère</small>
              </Plaque>
            )}
            <Plaque className="claire" onClick={() => setMenu(null)}>
              On continue
            </Plaque>
          </div>
        </Mot>
      )}
      {menu === 'regles' && <ClasseurRegles options={p.options} surFermer={() => setMenu(null)} />}
      {menu === 'teams' && <ClasseurTeams limites={limites} surFermer={() => setMenu(null)} />}
    </Scene>
  );
}

/** Deux grosses touches, rouge à gauche et verte à droite. L'étiquette à classer attend entre les deux, et se glisse. */
function AChoisir({ sorte, nom, bloque, surDehors, surDedans }: { sorte: 'juger' | 'valider'; nom: string | null; bloque: boolean; surDehors: () => void; surDedans: () => void }): ReactNode {
  const { rail, prises } = useGlisse((v) => (v === 'dedans' ? surDedans() : surDehors()));
  return (
    <div className="b-rail" ref={rail}>
      <button type="button" className="b-touche rouge" disabled={bloque} onClick={surDehors}>
        <Touche t="←" /> {sorte === 'juger' ? 'Dehors' : 'Non, raté'}
      </button>
      {nom === null ? (
        <p className="b-fente b-affiche">{typo('Même idée ?')}</p>
      ) : (
        <span className="b-a-juger" data-testid="a-juger" {...prises}>
          <Ruban texte={nom} ton="creme" />
        </span>
      )}
      <button type="button" className="b-touche vert" disabled={bloque} onClick={surDedans}>
        {sorte === 'juger' ? 'Dedans' : 'Oui, trouvé'} <Touche t="→" />
      </button>
    </div>
  );
}

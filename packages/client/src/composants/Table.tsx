/**
 * La table de jeu, la même sur un seul téléphone (`moi` vaut `null`) et chacun
 * le sien. Elle ne connaît que la partie qu'on lui montre et `agir`.
 */
import { BoutonSon, LienArcade } from '@tombp/arcade';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

import { autre, indiceDe, texteDe, type Action, type Camp, type Etiquette as Donnee, type Partie } from '@teamtom/engine';

import { mouvementReduit, useClavier, useGrand, vibrer } from '../lib/ecran.js';
import { useMaintien } from '../lib/maintien.js';
import { ecrireCachee, lireCachee } from '../lib/memoire.js';
import { useRaccourcis, useToucheMaintenue } from '../lib/raccourcis.js';
import { sons } from '../lib/sons.js';
import { limitesDe } from '../lib/catalogue.js';
import { de, motIndice, typo } from '../lib/textes.js';
import { Catalogue } from './Catalogue.js';
import { Casier, PapierTeam } from './Casier.js';
import { Coffre } from './Coffre.js';
import { Etiquette, travers } from './Etiquette.js';
import { Etiqueteuse } from './Etiqueteuse.js';
import { Feuille } from './Feuille.js';
import { Mur } from './Mur.js';
import { Raccourci } from './Raccourci.js';
import { Regles } from './Regles.js';

/** Le temps de voir l'étiquette se coller avant de passer à l'autre porte. */
const POSE_MS = 1100;

export interface TableProps {
  partie: Partie;
  moi: Camp | null;
  agir: (camp: Camp, a: Action) => void;
  erreur?: { message: string; n: number } | null;
  bloque?: boolean;
  /** Un message qui reste (réseau coupé, adversaire absent). */
  bandeau?: ReactNode;
  surSortir: () => void;
  /** En ligne : quitter pour de bon. */
  surPartir?: () => void;
}

export function Table({ partie: p, moi, agir, erreur = null, bloque = false, bandeau, surSortir, surPartir }: TableProps) {
  const enJeu = autre(p.actif);
  const [devant, setDevant] = useState<Camp>(enJeu);
  const [neuve, setNeuve] = useState<number | null>(null);
  const [annonce, setAnnonce] = useState<{ texte: string; ton: 'dedans' | 'dehors' | 'neutre' } | null>(null);
  const [corriger, setCorriger] = useState<{ camp: Camp; id: number } | null>(null);
  const [menu, setMenu] = useState<'menu' | 'regles' | 'teams' | 'abandon' | null>(null);

  const couloir = useRef<HTMLElement>(null);
  const portes = useRef<[HTMLElement | null, HTMLElement | null]>([null, null]);
  const murs = useRef<[HTMLDivElement | null, HTMLDivElement | null]>([null, null]);

  const centrer = useCallback((c: Camp, doux = true) => {
    const el = couloir.current;
    const porte = portes.current[c];
    setDevant(c);
    if (!el || !porte) return;
    el.scrollTo?.({ left: c === 0 ? 0 : el.scrollWidth, behavior: doux && !mouvementReduit() ? 'smooth' : 'instant' });
  }, []);

  const aRegarder = p.phase === 'juger' || p.phase === 'valider';
  // Seul téléphone : seulement quand c'est au propriétaire de répondre.
  const permis = moi === null ? aRegarder : enJeu === moi;
  const maintien = useMaintien(() => {
    sons.porte();
    centrer(enJeu);
  });
  const ouverte = maintien.ouvert && permis;

  // Grand écran. À deux devant : le secret se maintient, comme au téléphone.
  // Chacun son écran : ma fiche reste ouverte dans mon casier, sauf si je la cache.
  const grand = useGrand();
  const clavier = useClavier();
  const [cachee, setCachee] = useState(lireCachee);
  const basculer = () => {
    sons.porte();
    ecrireCachee(!cachee);
    setCachee(!cachee);
  };
  useToucheMaintenue(maintien, clavier && moi === null && permis);
  useRaccourcis(clavier && moi !== null, { t: basculer }, `${p.manche}-${p.phase}-${p.actif}`);
  const gauche: Camp = moi ?? 0;

  // Ce qui a changé depuis la dernière vue : ça s'entend, ça se sent, ça se dit.
  const avant = useRef(p);
  useEffect(() => {
    const a = avant.current;
    avant.current = p;
    if (a === p || a.manche !== p.manche) return;
    for (const c of [0, 1] as const) {
      const nom = p.joueurs[c].nom;
      for (const e of p.joueurs[c].porte) {
        const vieille = a.joueurs[c].porte.find((x) => x.id === e.id);
        if (!vieille) {
          setNeuve(e.id);
          sons[e.verdict]();
          vibrer(e.verdict === 'dedans' ? 25 : [18, 50, 18]);
        } else if (vieille.verdict !== e.verdict) {
          sons[e.verdict]();
          setAnnonce({ texte: `Correction ${de(nom)} : ${e.nom} est ${e.verdict}.`, ton: e.verdict });
        }
      }
      const essai = p.joueurs[c].essais.at(-1);
      if (essai && !a.joueurs[c].essais.some((x) => x.id === essai.id)) {
        sons[essai.juste ? 'dedans' : 'dehors']();
        vibrer(essai.juste ? [30, 40, 60] : 40);
        setAnnonce(
          essai.juste
            ? { texte: `Trouvé ! C’était bien la team ${de(nom)}.`, ton: 'dedans' }
            : { texte: `Raté : ce n’est pas la règle ${de(nom)}.`, ton: 'dehors' },
        );
      }
    }
  }, [p]);
  useEffect(() => {
    if (!annonce) return;
    const id = window.setTimeout(() => setAnnonce(null), 4200);
    return () => window.clearTimeout(id);
  }, [annonce]);

  // La porte en jeu vient au centre, une fois l'étiquette bien collée sur l'autre.
  const premier = useRef(true);
  const collees = p.joueurs[0].porte.length + p.joueurs[1].porte.length;
  const colleesAvant = useRef(collees);
  const colleeA = useRef(0);
  useLayoutEffect(() => {
    if (colleesAvant.current !== collees) colleeA.current = Date.now();
    colleesAvant.current = collees;
  }, [collees]);
  useLayoutEffect(() => {
    if (premier.current) {
      premier.current = false;
      centrer(enJeu, false);
      return;
    }
    const id = window.setTimeout(() => centrer(enJeu), Math.max(0, colleeA.current + POSE_MS - Date.now()));
    return () => window.clearTimeout(id);
  }, [enJeu, p.manche, centrer]);
  // Tourner le téléphone ou ouvrir le clavier ne doit pas laisser une porte à moitié sortie.
  useEffect(() => {
    const recaler = () => centrer(devant, false);
    window.addEventListener('resize', recaler);
    return () => window.removeEventListener('resize', recaler);
  }, [centrer, devant]);

  // Ce qui vient d'être collé reste visible, même quand le clavier mange la porte.
  const nombres = p.joueurs.map((j) => [j.porte.length, j.essais.length] as const);
  const cleMurs = nombres.join();
  const comptes = useRef(nombres);
  useLayoutEffect(() => {
    const avantCa = comptes.current;
    comptes.current = nombres;
    const montrer = () => {
      for (const c of [0, 1] as const) {
        const mur = murs.current[c];
        const papier = (nombres[c]?.[1] ?? 0) > (avantCa[c]?.[1] ?? 0);
        const vise = mur?.querySelector<HTMLElement>(papier ? '.essais > :last-child' : '.etiquettes > :last-child');
        if (mur && vise) mur.scrollTop = vise.offsetTop + vise.offsetHeight - mur.clientHeight + 6;
      }
    };
    montrer();
    if (typeof ResizeObserver === 'undefined') return;
    const o = new ResizeObserver(montrer);
    for (const m of murs.current) if (m) o.observe(m);
    return () => o.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cleMurs]);

  const surDefilement = () => {
    const el = couloir.current;
    if (!el || el.scrollWidth <= el.clientWidth + 1) return;
    setDevant(el.scrollLeft > (el.scrollWidth - el.clientWidth) / 2 ? 1 : 0);
  };

  // Le même objet tant que la partie ne change pas de cadre : la liste ne se refait pas à chaque coup.
  const [limites] = useState(() => limitesDe(p));

  const aCorriger = corriger && (p.joueurs[corriger.camp].porte.find((e) => e.id === corriger.id) ?? null);
  const team = ouverte ? texteDe(p.joueurs[enJeu]) : null;

  const coffre = (c: Camp): ReactNode => {
    if (moi === null) {
      return (
        <Coffre camp={c} texte={c === enJeu ? team : null}>
          {permis && c === enJeu && (
            <button type="button" className="coffre-prise" aria-label={`Maintenir pour revoir la team ${de(p.joueurs[c].nom)}`} {...maintien.prise}>
              {!ouverte && (
                <span className="coffre-mot">
                  Maintiens pour voir <Raccourci touche="T" />
                </span>
              )}
            </button>
          )}
        </Coffre>
      );
    }
    if (c !== moi) return <Coffre camp={c} texte={null} />;
    return (
      <Coffre camp={c} texte={cachee ? null : texteDe(p.joueurs[moi])}>
        <button type="button" className="coffre-bouton" onClick={basculer}>
          {cachee ? 'Voir ma team' : 'Cacher'} <Raccourci touche="T" />
        </button>
      </Coffre>
    );
  };
  const plaque = (c: Camp): string => (moi === c ? 'Ta team' : `La team ${de(p.joueurs[c].nom)}`);

  return (
    <div className="ecran table">
      <header className="barre">
        <LienArcade id="TBP-014" className="arcade-court" />
        <p className="tour">
          <strong>Tour {p.tour}</strong>
          {p.tour < p.options.regle && <span> règle au {p.options.regle}e</span>}
        </p>
        {grand && <Marque partie={p} gauche={gauche} />}
        <BoutonSon />
        <button type="button" className="bouton-menu" aria-label="Menu" aria-haspopup="dialog" onClick={() => setMenu('menu')}>
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M3 5h14M3 10h14M3 15h14" />
          </svg>
        </button>
      </header>

      <div className="haut-table">
        {bandeau}
        <p className={`annonce ${annonce ? annonce.ton : 'vide'}`} role="status">
          {annonce && typo(annonce.texte)}
        </p>
      </div>

      <main className="couloir" ref={couloir} onScroll={surDefilement}>
        {([0, 1] as const).map((c) => {
          const j = p.joueurs[c];
          const correctible = moi === null || moi === c;
          const indice = indiceDe(p, c);
          return (
            <Casier
              key={c}
              ref={(el) => {
                portes.current[c] = el;
              }}
              camp={c}
              nom={j.nom}
              plaque={grand ? plaque(c) : j.nom}
              coffre={grand ? coffre(c) : null}
              ouvert={!grand && ouverte && c === enJeu}
              dedans={team && <PapierTeam texte={team} />}
              className={`${c === enJeu ? 'en-jeu' : ''} ${c === devant ? 'devant' : ''} ${c === gauche ? 'a-gauche' : 'a-droite'} ${j.porte.length > 4 || j.essais.length > 0 ? 'chargee' : ''}`}
            >
              <Mur
                cle={`${indice ?? ''}-${j.porte.length}-${j.essais.length}-${j.porte.filter((e) => e.corrigee).length}`}
                ajuste={grand}
                surMur={(el) => {
                  murs.current[c] = el;
                }}
              >
                {indice && <p className="indice">{typo(motIndice(indice))}</p>}
                {j.porte.length === 0 && (
                  <p className="porte-vide">
                    {typo(
                      grand && c === moi
                        ? `Ici se collent les personnages que propose ${p.joueurs[autre(c)].nom}.`
                        : `Qui est dans la team ${de(j.nom)} ? Rien de collé pour l’instant.`,
                    )}
                  </p>
                )}
                <ul className="etiquettes" aria-label={`Étiquettes sur la porte de ${j.nom}`}>
                  {j.porte.map((e: Donnee) => (
                    <li key={e.id}>
                      <Etiquette e={e} neuve={e.id === neuve} surToucher={correctible && !bloque ? () => setCorriger({ camp: c, id: e.id }) : null} />
                    </li>
                  ))}
                </ul>
                {j.essais.length > 0 && (
                  <ul className="essais" aria-label="Règles tentées">
                    {j.essais.map((e) => (
                      <li key={e.id} className={`bout-papier ${e.juste ? 'juste' : 'rate'}`} style={{ rotate: travers(e.id + 3) }}>
                        qui {e.texte} <b>{e.juste ? 'trouvé' : 'raté'}</b>
                      </li>
                    ))}
                  </ul>
                )}
              </Mur>
              {c !== devant && !grand && (
                <button type="button" className="vers-porte" aria-label={`Voir la porte de ${j.nom}`} onClick={() => centrer(c)} />
              )}
            </Casier>
          );
        })}
      </main>

      <Etiqueteuse
        partie={p}
        moi={moi}
        agir={agir}
        erreur={erreur}
        bloque={bloque}
        revoir={permis && !(moi !== null && (aRegarder || grand)) ? maintien : null}
        cachee={grand && cachee}
        feuille={menu !== null || corriger !== null}
        surCatalogue={() => setMenu('teams')}
      />

      {corriger && aCorriger && (
        <Feuille titre={typo('Une erreur ?')} surFermer={() => setCorriger(null)}>
          <p>
            {typo(
              moi === null
                ? `C’est la porte ${de(p.joueurs[corriger.camp].nom)} : à ${p.joueurs[corriger.camp].nom} de décider.`
                : 'La correction se verra aussi en face.',
            )}
          </p>
          <p className="montre-etiquette">
            <Etiquette e={{ ...aCorriger, corrigee: false }} neuve={false} surToucher={null} />
          </p>
          <div className="touches">
            <button
              type="button"
              className={`touche ${aCorriger.verdict === 'dedans' ? 'dehors' : 'dedans'}`}
              onClick={() => {
                agir(corriger.camp, { t: 'corriger', id: aCorriger.id, verdict: aCorriger.verdict === 'dedans' ? 'dehors' : 'dedans' });
                setCorriger(null);
              }}
            >
              En fait, {aCorriger.verdict === 'dedans' ? 'dehors' : 'dedans'}
            </button>
            <button type="button" className="touche discrete" onClick={() => setCorriger(null)}>
              Non, c’est bon
            </button>
          </div>
        </Feuille>
      )}

      {menu === 'menu' && (
        <Feuille titre="Pause" surFermer={() => setMenu(null)}>
          <div className="touches">
            <button type="button" className="touche" onClick={() => setMenu(null)}>
              Continuer
            </button>
            <button type="button" className="touche discrete" onClick={() => setMenu('regles')}>
              Les règles
            </button>
            <button type="button" className="touche discrete" onClick={() => setMenu('teams')}>
              Toutes les teams
            </button>
            <button type="button" className="touche discrete" onClick={surSortir}>
              Retour à l’accueil <small>la partie est gardée</small>
            </button>
            <button type="button" className="touche discrete" disabled={bloque} onClick={() => setMenu('abandon')}>
              {surPartir ? 'Abandonner ou quitter' : 'Abandonner la manche'}
            </button>
          </div>
        </Feuille>
      )}
      {menu === 'regles' && (
        <Feuille titre="Les règles" surFermer={() => setMenu(null)}>
          <Regles options={p.options} />
        </Feuille>
      )}
      {menu === 'teams' && <Catalogue limites={limites} surFermer={() => setMenu(null)} />}
      {menu === 'abandon' && (
        <Feuille titre={typo(moi === null ? 'Qui abandonne ?' : 'Tu rends ta clé ?')} surFermer={() => setMenu(null)}>
          <p>Les deux casiers s’ouvrent, et la manche va à l’autre.</p>
          <div className="touches">
            {(moi === null ? ([0, 1] as const) : [moi]).map((c) => (
              <button key={c} type="button" className="touche dehors" onClick={() => agir(c, { t: 'abandonner' })}>
                {moi === null ? p.joueurs[c].nom : 'Abandonner la manche'}
              </button>
            ))}
            {surPartir && (
              <button type="button" className="touche discrete" onClick={surPartir}>
                Quitter la partie <small>ta place se libère</small>
              </button>
            )}
            <button type="button" className="touche discrete" onClick={() => setMenu(null)}>
              On continue
            </button>
          </div>
        </Feuille>
      )}
    </div>
  );
}

/** Grand écran : la manche et le score, dans la barre. */
function Marque({ partie: p, gauche }: { partie: Partie; gauche: Camp }) {
  const [g, d] = [p.joueurs[gauche], p.joueurs[autre(gauche)]];
  return (
    <p className="marque">
      <em>Manche {p.manche}</em>
      <span className={`camp-${gauche}`}>{g.nom}</span>
      <b>
        {g.victoires} – {d.victoires}
      </b>
      <span className={`camp-${autre(gauche)}`}>{d.nom}</span>
    </p>
  );
}

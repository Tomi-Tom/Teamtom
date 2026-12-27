/**
 * L'étiqueteuse, sous le pouce. Son contenu suit la phase ; ce qu'elle dit en
 * haut répond toujours à la même question : c'est à qui, et de faire quoi ?
 */
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';

import {
  PERSONNAGE_MAX,
  REGLE_MAX,
  aQui,
  autre,
  derniereChance,
  essaisRestants,
  sansQui,
  texteDe,
  type Action,
  type Camp,
  type Partie,
} from '@teamtom/engine';

import { useClavier, useGrand, useLarge, useMedia } from '../lib/ecran.js';
import type { Maintien } from '../lib/maintien.js';
import { useRaccourcis } from '../lib/raccourcis.js';
import { sons } from '../lib/sons.js';
import { consigne, de, typo } from '../lib/textes.js';
import { AJuger } from './AJuger.js';
import { Molette } from './Molette.js';
import { Raccourci } from './Raccourci.js';

export interface EtiqueteuseProps {
  partie: Partie;
  moi: Camp | null;
  /** L'action part au nom de celui dont c'est le tour. */
  agir: (camp: Camp, a: Action) => void;
  erreur: { message: string; n: number } | null;
  /** Ligne coupée : on lit, on ne joue pas. */
  bloque: boolean;
  /** Regarder la team du casier en jeu ; `null` quand ce n'est pas le moment. */
  revoir: Maintien | null;
  /** Grand écran, en ligne : j'ai caché ma fiche, l'étiqueteuse ne la répète pas. */
  cachee?: boolean;
  /** Une feuille est ouverte par-dessus : le curseur lui appartient. */
  feuille?: boolean;
  /** Feuilleter les teams pour trouver une idée. */
  surCatalogue: () => void;
}

function notice(p: Partie, moi: Camp | null): string | null {
  const actif = p.joueurs[p.actif].nom;
  const face = p.joueurs[autre(p.actif)].nom;
  if (derniereChance(p) && (p.phase === 'proposer' || p.phase === 'deviner')) {
    return moi === autre(p.actif) ? `Tu as trouvé ! Dernière chance de ${actif} pour égaliser.` : `Dernière chance : ${face} a trouvé ta règle. Égalise !`;
  }
  if (p.phase === 'proposer' && p.inconnu !== null) {
    return moi === autre(p.actif) ? `${actif} va proposer quelqu’un d’autre.` : `${face} ne connaît pas ${p.inconnu}. Quelqu’un d’autre ?`;
  }
  if (p.phase !== 'proposer') return null;
  if (moi !== p.actif && moi !== null) return null;
  if (p.tour === p.options.indice && p.options.donne !== 'libre') return 'Un indice vient d’arriver sur chaque porte.';
  if (essaisRestants(p, autre(p.actif)) === 0) return `${face} n’a plus d’essai : à toi de finir.`;
  if (p.tour === p.options.regle && p.tour > 1) return `Tour ${p.tour} : après la réponse, tu peux tenter la règle.`;
  return null;
}

export function Etiqueteuse({ partie: p, moi, agir, erreur, bloque, revoir, cachee = false, feuille = false, surCatalogue }: EtiqueteuseProps) {
  const [nom, setNom] = useState('');
  const [regle, setRegle] = useState('');
  const [vueErreur, setVueErreur] = useState(erreur?.n ?? 0);
  const champ = useRef<HTMLInputElement>(null);
  const titre = useRef<HTMLHeadingElement>(null);
  const souris = useMedia('(pointer: fine)');
  const grand = useGrand();
  const large = useLarge();
  const clavier = useClavier();

  const acteur = aQui(p) ?? p.actif;
  const aMoi = moi === null || acteur === moi;
  const face = p.joueurs[autre(acteur)].nom;
  const texte = consigne(p, moi, clavier);
  const saisie: 'nom' | 'regle' | null = !aMoi || p.phase === 'proposer' ? 'nom' : p.phase === 'deviner' ? 'regle' : null;
  const jouer = (a: Action) => agir(acteur, a);
  const avis = notice(p, moi);

  // Un brouillon s'efface une fois parti, jamais avant : un refus le laisse à corriger.
  const cleTour = `${p.manche}-${p.tour}-${p.actif}`;
  useEffect(() => {
    if (p.phase === 'juger' && (moi === null || p.actif === moi)) setNom('');
    if (p.phase === 'valider') setRegle('');
    setVueErreur((n) => Math.max(n, erreur?.n ?? 0));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.phase, cleTour]);
  useEffect(() => setRegle(''), [cleTour]);

  // Au clavier, le focus suit la phase. Au doigt, on n'ouvre pas le clavier
  // à la place du joueur : il cacherait la porte au moment où ça se colle.
  const premiere = useRef(true);
  useLayoutEffect(() => {
    const passe = !premiere.current;
    premiere.current = false;
    if (!souris || (document.activeElement !== document.body && document.activeElement !== titre.current)) return;
    if (saisie && aMoi) champ.current?.focus({ preventScroll: true });
    else if (passe) titre.current?.focus({ preventScroll: true });
  }, [p.phase, cleTour, souris, saisie, aMoi]);

  // Sur ordinateur, à mon tour, le champ prend le curseur même si je viens de
  // cliquer ailleurs ; et il le reprend quand une feuille se ferme.
  useEffect(() => {
    if (!clavier || !saisie || !aMoi || feuille || document.activeElement === champ.current) return;
    champ.current?.focus({ preventScroll: true });
  }, [p.phase, cleTour, clavier, saisie, aMoi, feuille]);

  const juge = aMoi && !bloque && p.attente !== null;
  const juger = (verdict: 'dedans' | 'dehors' | 'inconnu') => jouer({ t: 'juger', verdict });
  const valider = (juste: boolean) => jouer({ t: 'valider', juste });
  useRaccourcis(
    clavier,
    juge && p.phase === 'juger'
      ? { ArrowLeft: () => juger('dehors'), ArrowRight: () => juger('dedans'), ArrowDown: () => juger('inconnu') }
      : juge && p.phase === 'valider'
        ? { ArrowLeft: () => valider(false), ArrowRight: () => valider(true) }
        : { Enter: saisie !== null && (() => champ.current?.focus({ preventScroll: true })) },
    `${cleTour}-${p.phase}-${p.attente ?? ''}`,
  );

  const envoyer = (e: FormEvent) => {
    e.preventDefault();
    if (!aMoi || bloque) return;
    champ.current?.focus({ preventScroll: true });
    if (saisie === 'nom') {
      sons.coupe();
      jouer({ t: 'proposer', nom });
    } else jouer({ t: 'deviner', texte: sansQui(regle) });
  };
  const taper = (v: string) => {
    sons.cran();
    if (saisie === 'nom') setNom(v);
    else setRegle(v);
  };

  const montrerErreur = erreur !== null && erreur.n > vueErreur && aMoi;
  const boutonRevoir = revoir && (
    <button type="button" className="touche discrete revoir" {...revoir.prise}>
      <span>Revoir ma team</span> <small className={clavier ? 'sr' : ''}>maintiens</small> <Raccourci touche="T" />
    </button>
  );
  const maTeam = moi !== null && !cachee && texteDe(p.joueurs[moi]);
  const enJeu = autre(p.actif);

  return (
    <section className={`machine camp-${acteur} ${aMoi ? '' : 'attend'}`} aria-label="L’étiqueteuse">
      {grand && <i className={`fleche camp-${enJeu} ${enJeu === (moi ?? 0) ? 'vers-gauche' : 'vers-droite'}`} aria-hidden="true" />}
      <Molette texte={saisie === 'regle' ? regle : nom || p.attente || ''} repere={large ? 0 : -135} />
      <div className="capot" aria-live="polite">
        <p className="a-qui">
          <span>{moi !== null && aMoi ? typo(`À toi, ${p.joueurs[acteur].nom}`) : typo(`Au tour ${de(p.joueurs[acteur].nom)}`)}</span>
          {grand && (
            <b className="compteur">
              Tour {p.tour}
              {p.tour < p.options.regle && <small> règle au {p.options.regle}e</small>}
            </b>
          )}
        </p>
        <h2 ref={titre} tabIndex={-1}>
          {texte.titre}
        </h2>
        <p className="detail">{texte.detail}</p>
      </div>

      {avis && !montrerErreur && <p className={`avis-machine ${derniereChance(p) ? 'urgent' : ''}`}>{typo(avis)}</p>}
      {montrerErreur && (
        <p className="avis-machine erreur" role="alert">
          {typo(erreur.message)}
        </p>
      )}

      {aMoi && p.phase === 'juger' && p.attente !== null && (
        <>
          <AJuger key={p.attente} nom={p.attente} surVerdict={juger} />
          {maTeam && <p className="ma-team">{typo(`Ta team : ${maTeam}`)}</p>}
          <div className="touches deux">
            <button type="button" className="touche dehors" disabled={bloque} onClick={() => juger('dehors')}>
              <Raccourci touche="←" /> Dehors
            </button>
            <button type="button" className="touche dedans" disabled={bloque} onClick={() => juger('dedans')}>
              Dedans <Raccourci touche="→" />
            </button>
          </div>
          <div className="touches deux">
            <button type="button" className="touche discrete" disabled={bloque} onClick={() => juger('inconnu')}>
              Je ne connais pas <Raccourci touche="↓" />
            </button>
            {boutonRevoir}
          </div>
        </>
      )}

      {aMoi && p.phase === 'valider' && p.attente !== null && (
        <>
          <div className="face-a-face">
            <p className="bout-papier">
              <small>{typo(`${face} dit :`)}</small> qui {p.attente}
            </p>
            {maTeam && (
              <p className="bout-papier vraie">
                <small>{typo('Ta vraie team :')}</small> {typo(maTeam)}
              </p>
            )}
          </div>
          <div className="touches deux">
            <button type="button" className="touche dehors" disabled={bloque} onClick={() => valider(false)}>
              <Raccourci touche="←" /> Non, raté
            </button>
            <button type="button" className="touche dedans" disabled={bloque} onClick={() => valider(true)}>
              Oui, trouvé <Raccourci touche="→" />
            </button>
          </div>
          {boutonRevoir}
        </>
      )}

      {saisie && (
        <form className={`saisie ${saisie}`} onSubmit={envoyer}>
          <label htmlFor="saisie" className={saisie === 'nom' && aMoi ? 'muet' : ''}>
            {saisie === 'regle' ? 'C’est la team des personnages qui…' : aMoi ? 'Un personnage' : 'Prépare ta prochaine étiquette'}
          </label>
          <input
            id="saisie"
            ref={champ}
            value={saisie === 'nom' ? nom : regle}
            maxLength={saisie === 'nom' ? PERSONNAGE_MAX : REGLE_MAX}
            onChange={(e) => taper(e.target.value)}
            style={{ '--lettres': nom.length } as CSSProperties}
            placeholder={saisie === 'nom' ? 'Zorro' : 'sont chauves'}
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            autoCapitalize={saisie === 'nom' ? 'words' : 'none'}
            enterKeyHint="send"
          />
          <button type="submit" className="touche gachette" disabled={bloque || !aMoi}>
            {saisie === 'nom' ? 'Imprimer' : 'Tenter'} <Raccourci touche="Entrée" />
          </button>
        </form>
      )}
      {saisie === 'regle' && (
        <div className="touches deux">
          <button type="button" className="touche discrete" disabled={bloque} onClick={() => jouer({ t: 'passer' })}>
            Je passe
          </button>
          <button type="button" className="touche discrete" aria-haspopup="dialog" onClick={surCatalogue}>
            Toutes les teams
          </button>
        </div>
      )}
      {!aMoi && boutonRevoir}
    </section>
  );
}

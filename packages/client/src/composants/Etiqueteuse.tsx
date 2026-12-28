/**
 * L'étiqueteuse, sous le pouce. Son contenu suit la phase ; ce qu'elle dit en
 * haut répond toujours à la même question : c'est à qui, et de faire quoi ?
 */
import type { CSSProperties } from 'react';

import { PERSONNAGE_MAX, REGLE_MAX, autre, derniereChance, texteDe } from '@teamtom/engine';

import { useClavier, useGrand, useLarge } from '../lib/ecran.js';
import { useEtiqueteuse, type Poste } from '../lib/etiqueteuse.js';
import type { Maintien } from '../lib/maintien.js';
import { de, typo } from '../lib/textes.js';
import { AJuger } from './AJuger.js';
import { Molette } from './Molette.js';
import { Raccourci } from './Raccourci.js';

export interface EtiqueteuseProps extends Poste {
  /** Regarder la team du casier en jeu ; `null` quand ce n'est pas le moment. */
  revoir: Maintien | null;
  /** Grand écran, en ligne : j'ai caché ma fiche, l'étiqueteuse ne la répète pas. */
  cachee?: boolean;
  /** Feuilleter les teams pour trouver une idée. */
  surCatalogue: () => void;
}

export function Etiqueteuse({ partie: p, moi, agir, erreur, bloque, revoir, cachee = false, feuille = false, surCatalogue }: EtiqueteuseProps) {
  const grand = useGrand();
  const large = useLarge();
  const clavier = useClavier();
  const { nom, regle, champ, titre, acteur, aMoi, texte, saisie, avis, erreurDite, jouer, juger, valider, envoyer, taper } = useEtiqueteuse({ partie: p, moi, agir, erreur, bloque, feuille });
  const face = p.joueurs[autre(acteur)].nom;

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

      {avis && !erreurDite && <p className={`avis-machine ${derniereChance(p) ? 'urgent' : ''}`}>{typo(avis)}</p>}
      {erreurDite && (
        <p className="avis-machine erreur" role="alert">
          {typo(erreurDite)}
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

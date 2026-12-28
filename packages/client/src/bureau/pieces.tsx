/** Les petites pièces de la scène : ruban, tas d'étiquettes, fiche, score, touches. */
import { BoutonSon, LienArcade } from '@tombp/arcade';
import { Fragment, useLayoutEffect, useRef, type ButtonHTMLAttributes, type CSSProperties, type ReactNode } from 'react';

import { type Camp, type Etiquette as Donnee, type Famille, type Partie, type Verdict } from '@teamtom/engine';

import { Club, Fleur } from '../composants/Decor.js';
import { travers } from '../composants/Etiquette.js';
import type { Maintien } from '../lib/maintien.js';
import { motIndice, typo } from '../lib/textes.js';
import { useDecor, type Etabli, type Fond } from './Decors.js';

const lettres = (t: string): CSSProperties => ({ '--n': [...t].length }) as CSSProperties;

/** Un écran entier : son décor, sa barre, et tout ce qui se pose dessus. */
export function Scene({ nom, fond, etabli, barre, children }: { nom: string; fond: Fond; etabli: Etabli; barre: ReactNode; children: ReactNode }) {
  useDecor(fond, etabli);
  return (
    <div className={`b-salle b-${nom}`}>
      <div className="b-scene">
        <header className="b-barre">{barre}</header>
        {children}
      </div>
    </div>
  );
}

/** Le retour à l'arcade à gauche, le son à droite : comme dans tous les jeux de la collection. */
export const Arcade = () => <LienArcade id="TBP-014" className="b-arcade" />;
export const Son = () => <BoutonSon className="b-son" />;

export const Touche = ({ t }: { t: string }) => <kbd aria-hidden="true">{t}</kbd>;

export function Ruban({ texte, ton = '', className = '' }: { texte: string; ton?: Verdict | 'bleu' | 'jaune' | 'creme' | ''; className?: string }) {
  return (
    <span className={`b-ruban ${ton} ${className} ${[...texte].length > 24 ? 'long' : ''}`} style={lettres(texte)}>
      <span>
        {texte.split('’').map((t, i) => (
          <Fragment key={i}>
            {i > 0 && <i>’</i>}
            {t}
          </Fragment>
        ))}
      </span>
    </span>
  );
}

/** Le titre des écrans d'accueil : du ruban coupé aux ciseaux crantés. */
export function Banderole({ bandes, label }: { bandes: { texte: string; ton: 'bleu' | 'jaune' | '' }[]; label: string }) {
  const n = bandes.reduce((s, b) => s + [...b.texte].length + 1.2, 0);
  return (
    <h1 className="b-banderole" aria-label={label} style={{ '--n': n } as CSSProperties}>
      {bandes.map((b) => (
        <Ruban key={b.texte} texte={b.texte} ton={b.ton} />
      ))}
    </h1>
  );
}

/**
 * Des étiquettes aussi grandes que la place le permet : énormes à deux, encore
 * lisibles à quinze, jamais sous 16 px. Une par ligne tant qu'elles restent
 * grandes, côte à côte ensuite. Au-delà, le tas défile et montre la dernière.
 */
export function Tas({ className = '', max, cle, debut = false, children }: { className?: string; /** S'il défile, montrer le début plutôt que la dernière étiquette. */ debut?: boolean; /** En centièmes de rem, comme la scène. */ max: number; /** Change avec le contenu. */ cle: string; children: ReactNode }) {
  const boite = useRef<HTMLDivElement>(null);
  const dedans = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const b = boite.current;
    const d = dedans.current;
    if (!b || !d) return;
    const ajuster = () => {
      const u = parseFloat(getComputedStyle(document.documentElement).fontSize) / 100 || 1;
      // Au fond du casier, plus loin de l'œil, il faut écrire un peu plus gros pour rester à 16 px.
      const mini = Math.ceil(parseFloat(getComputedStyle(b).getPropertyValue('--mini')) || 16);
      /** La plus grande taille qui tient, ou 0 si même la plus petite déborde. */
      const essayer = (pile: boolean): number => {
        b.classList.toggle('en-pile', pile);
        let bas = mini;
        let haut = Math.max(bas + 1, Math.round(max * u));
        const tient = (t: number) => {
          b.style.setProperty('--t', `${t}px`);
          return d.offsetHeight <= b.clientHeight;
        };
        if (tient(haut)) return haut;
        if (!tient(bas)) return 0;
        while (haut - bas > 1) {
          const t = Math.round((bas + haut) / 2);
          if (tient(t)) bas = t;
          else haut = t;
        }
        return bas;
      };
      b.classList.remove('defile', 'serre');
      const seul = essayer(true);
      let range = seul < max * u ? essayer(false) : 0;
      if (seul === 0 && range === 0) {
        // Avant de faire défiler, on serre les rangs.
        b.classList.add('serre');
        range = essayer(false);
      }
      const pile = seul > 0 && range < seul + 3 * u;
      b.classList.toggle('en-pile', pile);
      b.style.setProperty('--t', `${(pile ? seul : range) || mini}px`);
      const trop = d.offsetHeight > b.clientHeight;
      b.classList.toggle('defile', trop);
      if (trop) b.scrollTop = debut ? 0 : b.scrollHeight;
    };
    ajuster();
    let vivant = true;
    // La police arrive après la première mesure, et elle est plus large.
    void document.fonts?.ready.then(() => vivant && ajuster());
    window.addEventListener('resize', ajuster);
    return () => {
      vivant = false;
      window.removeEventListener('resize', ajuster);
    };
  }, [cle, max, debut]);
  return (
    <div ref={boite} className={`b-tas ${debut ? 'debut' : ''} ${className}`}>
      <div ref={dedans} className="b-tas-dedans">
        {children}
      </div>
    </div>
  );
}

export function Etiquettes({ liste, neuve = null, titre, surToucher }: { liste: readonly Donnee[]; neuve?: number | null; titre: string; surToucher?: ((id: number) => void) | null }) {
  return (
    <ul className="b-etiquettes" aria-label={titre}>
      {liste.map((e) => {
        const props = { className: `b-etiquette ${e.id === neuve ? 'neuve' : ''}`, style: { rotate: travers(e.id) } };
        const contenu = (
          <>
            <Ruban texte={e.nom} ton={e.verdict} />
            {e.corrigee && <small className="corrigee">corrigée</small>}
          </>
        );
        return (
          <li key={e.id}>
            {surToucher ? (
              <button type="button" {...props} title="Corriger cette étiquette" aria-label={`${e.nom} : ${e.verdict}. Corriger`} onClick={() => surToucher(e.id)}>
                {contenu}
              </button>
            ) : (
              <span {...props}>{contenu}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** La règle secrète. Cachée, son texte n'est pas dans la page : il n'y a que des barres noires. */
export function Fiche({ titre, indice = null, texte, prise = null, className = '' }: { titre: string; indice?: Famille | null; texte: string | null; prise?: { mot: string; maintien: Maintien } | null; className?: string }) {
  const n = texte?.length ?? 0;
  return (
    <div className={`b-fiche ${className} ${n > 62 ? 'tres-longue' : n > 34 ? 'longue' : ''}`}>
      <h2>
        <b>{typo(titre)}</b> {indice && texte && !prise && <span>{typo(motIndice(indice))}</span>}
      </h2>
      <p role="status">
        Les personnages {texte ? <strong>{typo(texte)}</strong> : 'qui'}
        {!texte && !prise && indice && <span className="b-barre-dite indice">{typo(motIndice(indice))}</span>}
        {!texte && !prise && !indice && (
          <span className="b-barres" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
        )}
        {!texte && prise && (
          <span className="b-barre-dite" aria-hidden="true">
            Maintiens pour voir <kbd>T</kbd>
          </span>
        )}
      </p>
      {prise && <button type="button" className="b-prise" aria-label={prise.mot} {...prise.maintien.prise} />}
    </div>
  );
}

/** Les manches gagnées : un jeton par manche à gagner, ou un simple nombre quand on joue sans fin. */
export function Score({ partie: p }: { partie: Partie }) {
  const but = p.options.manches;
  const jetons = (c: Camp) => {
    const v = p.joueurs[c].victoires;
    if (but === 0) return <b className="b-nombre">{v}</b>;
    const l = Array.from({ length: but }, (_, i) => <i key={i} className={i < v ? 'gagne' : ''} />);
    return <span className="b-jetons">{c === 0 ? l : l.reverse()}</span>;
  };
  const [a, b] = p.joueurs;
  return (
    <p className="b-score" role="img" aria-label={`Manches gagnées : ${a.nom} ${a.victoires}, ${b.nom} ${b.victoires}${but ? `. Premier à ${but}` : ''}`}>
      <span className="camp-bleu">
        <em>{a.nom}</em>
        {jetons(0)}
      </span>
      <span className="camp-jaune">
        {jetons(1)}
        <em>{b.nom}</em>
      </span>
    </p>
  );
}

/** Un petit bouton de tôle sombre, vissé sur le couloir. */
export function Plaque({ className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" className={`b-plaque ${className}`} {...props} />;
}

/** Ce que dit l'écran : à qui, et quoi faire. Au-dessus de l'étiqueteuse, toujours. */
export function Consigne({ bandeau, children, gestes }: { bandeau?: ReactNode; children: ReactNode; gestes?: ReactNode }) {
  return (
    <div className="b-consigne">
      {bandeau && <div className="b-bandeau">{bandeau}</div>}
      <div className="b-ligne">
        <div className="b-dit" aria-live="polite">
          {children}
        </div>
        {gestes && <div className="b-gestes">{gestes}</div>}
      </div>
    </div>
  );
}

/** Ce que l'ancien propriétaire a laissé : un écusson sur le casier bleu, une fleur sur le jaune. */
export const Autocollant = ({ camp }: { camp: Camp }) => (camp === 0 ? <Club className="b-autocollant" /> : <Fleur className="b-autocollant" />);

export const couleur = (c: Camp): 'bleu' | 'jaune' => (c === 0 ? 'bleu' : 'jaune');

/** « Tom, propose un personnage » : le prénom dans la couleur de son casier. */
export function Interpelle({ camp, nom, titre }: { camp: Camp; nom: string; titre: string }) {
  return (
    <>
      <em className={`camp-${couleur(camp)}`}>{nom}</em>, {titre.charAt(0).toLowerCase() + titre.slice(1)}
    </>
  );
}


/** En ligne, avant la partie : entrer avec un code, attendre l'autre, ou apprendre que ça arrive. */
import type { CSSProperties, ReactNode } from 'react';

import { particularites, type Reglages } from '../lib/reglages.js';
import { typo } from '../lib/textes.js';
import { Champ, LeJeu, Niche, PanneauReglages } from './AccueilBureau.js';
import { Arcade, Autocollant, Banderole, Consigne, Ruban, Scene, Son } from './pieces.js';

const barre = (retour: string, surRetour: () => void) => (
  <>
    <Arcade />
    <span className="b-liens">
      <Son />
      <button type="button" onClick={surRetour}>
        {retour}
      </button>
    </span>
  </>
);

export function BientotBureau({ surRetour, surLocal }: { surRetour: () => void; surLocal: () => void }) {
  return (
    <Scene nom="seuil" fond="accueil" etabli="etabli-deux" barre={barre('Retour', surRetour)}>
      <Banderole label="Bientôt" bandes={[{ texte: 'Bientôt', ton: 'jaune' }]} />
      <LeJeu />
      <Niche cote="gauche">{null}</Niche>
      <Niche cote="droite">{null}</Niche>
      <Consigne>
        <p className="b-h1">Le jeu en ligne arrive bientôt.</p>
        <p>En attendant, jouez à deux devant le même écran.</p>
      </Consigne>
      <p className="b-panneau">
        <b>Même écran</b>
        <span>À deux, tout de suite</span>
      </p>
      <button type="button" className="b-touche" onClick={surLocal}>
        Jouer sur le même écran
      </button>
    </Scene>
  );
}

export interface SeuilProps {
  invite: string | null;
  nom: string;
  surNom: (v: string) => void;
  code: string;
  surCode: (v: string) => void;
  occupe: boolean;
  dit: string | null;
  /** `true` : rejoindre avec le code ; `false` : ouvrir une partie. */
  entrer: (avecCode: boolean) => void;
  surRetour: () => void;
}

export function SeuilBureau({ invite, nom, surNom, code, surCode, occupe, dit, entrer, surRetour }: SeuilProps) {
  return (
    <Scene nom="seuil" fond="accueil" etabli="etabli-deux" barre={barre('Retour', surRetour)}>
      <Banderole label={invite ? typo('On t’attend !') : 'Chacun son écran'} bandes={[{ texte: invite ? 'On t’attend' : 'Chacun son écran', ton: invite ? 'jaune' : 'bleu' }]} />
      <LeJeu />
      <form
        className="b-depart"
        onSubmit={(e) => {
          e.preventDefault();
          entrer(true);
        }}
      >
        <Niche cote="gauche">
          <Champ label="Ton prénom" valeur={nom} surValeur={surNom} />
        </Niche>
        <Niche cote="droite">
          <Champ label={invite ? 'Le code de l’invitation' : 'Le code reçu'} valeur={code} surValeur={(v) => surCode(v.toUpperCase())} max={8} placeholder="KZQB" />
        </Niche>
        <button type="submit" className="b-touche" disabled={occupe}>
          Rejoindre
        </button>
      </form>
      <section className="b-aile droite camp-jaune">
        <h2>{typo(invite ? 'Pas envie de rejoindre ?' : 'Pas de code ?')}</h2>
        <p>Ouvre ta partie : tu auras un code à envoyer.</p>
        <button type="button" className="b-plein" disabled={occupe} onClick={() => entrer(false)}>
          Ouvrir une partie
        </button>
        <Autocollant camp={1} />
      </section>
      <Consigne>
        {dit ? (
          <p className="b-refus b-h1" role="alert">
            {typo(dit)}
          </p>
        ) : (
          <p className="b-h1">{invite ? 'Écris ton prénom, et la partie commence.' : 'Ton prénom, le code, et c’est parti.'}</p>
        )}
      </Consigne>
      <p className="b-panneau" role="status">
        <b>{occupe ? 'Connexion…' : 'Partie'}</b>
        <span>{code || 'Quel code ?'}</span>
      </p>
    </Scene>
  );
}

export interface AttenteProps {
  code: string;
  nom: string;
  reglages: Reglages;
  limite: boolean;
  surReglages: (r: Reglages) => void;
  note: string | null;
  copierLien: () => void;
  copierCode: () => void;
  bandeau: ReactNode;
  surPartir: () => void;
}

export function AttenteBureau({ code, nom, reglages, limite, surReglages, note, copierLien, copierCode, bandeau, surPartir }: AttenteProps) {
  const dits = limite ? [] : particularites(reglages.options);
  return (
    <Scene nom="attente" fond="accueil" etabli="etabli-deux" barre={barre('Annuler la partie', surPartir)}>
      <p className="b-banderole b-le-code" style={{ '--n': 6 } as CSSProperties}>
        <Ruban texte={code} className="code-partie" />
      </p>
      <LeJeu />
      <Niche cote="gauche">
        <p className="b-occupant">
          <Ruban texte={nom} ton="bleu" />
        </p>
      </Niche>
      <div className="b-niche droite b-libre">
        <p>Casier libre</p>
      </div>
      <section className="b-aile droite camp-jaune">
        <h2>Il manque quelqu’un</h2>
        <p>{typo('Envoie le lien, ou dicte le code. La partie commence dès que vous êtes deux.')}</p>
        <button type="button" className="b-plein" onClick={copierCode}>
          Copier le code
        </button>
        {dits.length > 0 && <p className="b-dits">{typo(`${dits.join(', ')}.`)}</p>}
      </section>
      <Consigne bandeau={bandeau}>
        <h1 className="b-h1" role="status">
          {typo(note ?? 'Ce casier est libre : donne ce code à quelqu’un.')}
        </h1>
      </Consigne>
      <PanneauReglages reglages={reglages} surChoix={surReglages} limite={limite} />
      <button type="button" className="b-touche" onClick={copierLien}>
        Copier le lien
      </button>
    </Scene>
  );
}

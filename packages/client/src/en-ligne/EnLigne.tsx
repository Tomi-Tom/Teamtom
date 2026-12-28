/**
 * Chacun son appareil. La page ne tient aucune partie : il montre la vue que le
 * salon lui envoie, déjà filtrée, et envoie des intentions.
 */
import { BoutonSon } from '@tombp/arcade';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';

import { NOM_MAX, OPTIONS_ORIGINE, autre, completer, type Action, type Camp } from '@teamtom/engine';
import { normaliserCode, type MessageClient, type VueSalon } from '@teamtom/server/protocole';

import { FinBureau } from '../bureau/FinBureau.js';
import { PreparationBureau } from '../bureau/PreparationBureau.js';
import { AttenteBureau, BientotBureau, SeuilBureau } from '../bureau/SalonBureau.js';
import { TableBureau } from '../bureau/TableBureau.js';
import { DecorPorte } from '../composants/Decor.js';
import { Fin } from '../composants/Fin.js';
import { Preparation } from '../composants/Preparation.js';
import { ChoixReglages } from '../composants/Reglages.js';
import { Table } from '../composants/Table.js';
import { useBureau, useEcranAllume, useGrand } from '../lib/ecran.js';
import { ecrireReglages } from '../lib/memoire.js';
import type { Reglages } from '../lib/reglages.js';
import { useRetour } from '../lib/retour.js';
import { copier, partager, typo } from '../lib/textes.js';
import { adresseCanal, codeInvite, lienInvitation, oublierInvitation } from './adresse.js';
import { CanalSalon, type Demande, type EtatCanal } from './canal.js';
import { ecrireNom, lireNom, lirePlace } from './memoire.js';

/** Ce qu'on a tapé à l'accueil du grand écran. `code` à `null` : ouvrir une partie. */
export interface Entree {
  nom: string;
  code: string | null;
}

export interface EnLigneProps {
  reglages: Reglages;
  entree?: Entree | null;
  surAccueil: () => void;
  surLocal: () => void;
  /** `undefined` : l'adresse habituelle. Les tests en posent une autre. */
  adresse?: string | null;
}

export function EnLigne({ reglages, entree = null, surAccueil, surLocal, adresse = adresseCanal() }: EnLigneProps) {
  const [etat, setEtat] = useState<EtatCanal | null>(null);
  const canal = useRef<CanalSalon | null>(null);
  const [invite] = useState(() => normaliserCode(codeInvite() ?? ''));
  /** Une action partie, pas encore de réponse : un double appui ne joue pas deux fois. */
  const envoiJusqua = useRef(0);
  useEcranAllume();
  const grand = useGrand();
  const bureau = useBureau();

  const quitterEcran = () => {
    oublierInvitation();
    surAccueil();
  };
  useRetour(quitterEcran);

  const brancher = (d: Demande) => {
    if (adresse === null) return;
    canal.current?.arreter();
    canal.current = new CanalSalon(adresse, d, (e) => {
      envoiJusqua.current = 0;
      // Parti de soi-même : on rentre à l'accueil, il n'y a rien à expliquer.
      if (e.fin?.raison === 'parti') quitterEcran();
      else setEtat(e);
    });
  };

  // Celui qui ouvre la partie apporte son choix de teams.
  const reglagesPoses = useRef(false);
  const entrer = ({ nom, code: c }: Entree) => {
    ecrireNom(nom);
    reglagesPoses.current = c !== null;
    if (c === null) {
      brancher({ creer: true, nom });
      return;
    }
    const place = lirePlace();
    brancher({ creer: false, code: c, nom, ...(place?.code === c ? { jeton: place.jeton } : {}) });
  };

  useEffect(() => {
    if (entree) {
      entrer(entree);
      return () => canal.current?.arreter();
    }
    // Une place gardée se reprend toute seule, sauf invitation vers une autre partie.
    const place = lirePlace();
    if (place && (invite === null || invite === place.code)) brancher({ creer: false, ...place });
    return () => canal.current?.arreter();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const vue = etat?.fin ? null : (etat?.vue ?? null);
  const code = vue?.code ?? null;
  useEffect(() => {
    if (code) oublierInvitation();
  }, [code]);

  const envoyer = (m: MessageClient) => canal.current?.envoyer(m) ?? false;
  // Un salon plus ancien que la page ne connaît que « faciles » et « toutes ».
  const regler = (v: VueSalon, { niveau, options }: Reglages) => {
    if (v.options) envoyer({ t: 'reglages', niveau, options });
    else envoyer({ t: 'niveau', niveau: niveau === 'facile' ? 'facile' : 'tout' });
  };
  const seul = vue !== null && vue.partie === null;
  useEffect(() => {
    if (!seul || reglagesPoses.current || !vue) return;
    reglagesPoses.current = true;
    regler(vue, reglages);
  });

  if (adresse === null) {
    const local = () => {
      oublierInvitation();
      surLocal();
    };
    if (bureau) return <BientotBureau surRetour={quitterEcran} surLocal={local} />;
    return (
      <Cadre surRetour={quitterEcran}>
        <h1>Bientôt</h1>
        <p>
          {typo(
            grand
              ? 'Le jeu en ligne arrive bientôt. En attendant, jouez à deux devant le même écran.'
              : 'Le jeu en ligne arrive bientôt. En attendant, un seul téléphone suffit : on se le passe.',
          )}
        </p>
        <button
          type="button"
          className="touche"
          onClick={local}
        >
          {grand ? 'Jouer sur le même écran' : 'Jouer sur un seul téléphone'}
        </button>
      </Cadre>
    );
  }

  if (!vue) {
    return (
      <Seuil
        invite={invite}
        codeTape={entree?.code ?? ''}
        occupe={etat !== null && !etat.fin}
        message={etat?.fin?.message ?? etat?.erreur?.message ?? null}
        surRetour={quitterEcran}
        surEntrer={(nom, c) => entrer({ nom, code: c })}
      />
    );
  }

  const partir = () => {
    if (!envoyer({ t: 'partir' })) quitterEcran();
  };

  const coupee = etat?.liaison !== 'ouverte';
  const face = vue.membres[autre(vue.moi)];
  let bandeau: ReactNode = null;
  if (coupee) {
    bandeau = (
      <p className="bandeau" role="status">
        {typo('Connexion perdue. On rappelle, ta place est gardée.')}
      </p>
    );
  } else if (face && !face.connecte) {
    bandeau = (
      <div className="bandeau" role="status">
        <span>{typo(`${face.nom} n’est plus là. Sa place est gardée.`)}</span>
        {vue.peutLiberer && (
          <button type="button" onClick={() => envoyer({ t: 'liberer' })}>
            Ne plus attendre
          </button>
        )}
      </div>
    );
  }

  if (!vue.partie) {
    const salle = {
      code: vue.code,
      nom: vue.membres[vue.moi]?.nom ?? '',
      reglages: { niveau: vue.niveau, options: vue.options ?? OPTIONS_ORIGINE },
      limite: !vue.options,
      surReglages: (r: Reglages) => {
        ecrireReglages(r);
        regler(vue, r);
      },
      surPartir: partir,
    };
    if (bureau) return <Attente {...salle} bandeau={bandeau} />;
    return (
      <Cadre sorte="attente" surRetour={quitterEcran}>
        {bandeau}
        <Attente {...salle} />
      </Cadre>
    );
  }

  const agir = (camp: Camp, action: Action) => {
    if (camp !== vue.moi || Date.now() < envoiJusqua.current) return;
    if (envoyer({ t: 'jouer', action })) envoiJusqua.current = Date.now() + 2500;
  };
  const sortie = (
    <button type="button" className="sortie" onClick={partir}>
      Quitter la partie
    </button>
  );
  const partie = completer(vue.partie, 1);
  const commun = { partie, agir, bloque: coupee, bandeau };
  const [Avant, Jeu, Apres] = bureau ? [PreparationBureau, TableBureau, FinBureau] : [Preparation, Table, Fin];
  if (partie.phase === 'preparation') {
    return (
      <Avant
        key={partie.manche}
        {...commun}
        camp={vue.moi}
        partage={false}
        erreur={etat?.erreur ?? null}
        ancienne={vue.ancienne}
        sortie={sortie}
      />
    );
  }
  if (partie.phase === 'fini') return <Apres key={partie.manche} {...commun} moi={vue.moi} limite={!vue.options} sortie={sortie} />;
  return <Jeu {...commun} moi={vue.moi} erreur={etat?.erreur ?? null} surSortir={quitterEcran} surPartir={partir} />;
}

function Cadre({ sorte = '', surRetour, children }: { sorte?: 'seuil' | 'attente' | ''; surRetour: () => void; children: ReactNode }) {
  return (
    <div className={`ecran en-ligne ${sorte}`}>
      <header className="barre">
        <button type="button" className="retour" onClick={surRetour}>
          Retour
        </button>
        <span className="vide" />
        <BoutonSon />
      </header>
      <main>{children}</main>
    </div>
  );
}

function Seuil({
  invite,
  codeTape,
  occupe,
  message,
  surEntrer,
  surRetour,
}: {
  invite: string | null;
  codeTape: string;
  occupe: boolean;
  message: string | null;
  surEntrer: (nom: string, code: string | null) => void;
  surRetour: () => void;
}) {
  const [nom, setNom] = useState(lireNom);
  const [code, setCode] = useState(invite ?? codeTape);
  const grand = useGrand();
  const bureau = useBureau();
  const [manque, setManque] = useState<string | null>(null);
  const entrer = (avecCode: boolean) => {
    const c = normaliserCode(code);
    if (nom.trim() === '') setManque('Écris d’abord ton prénom.');
    else if (avecCode && c === null) setManque('Le code fait quatre lettres, comme KZQB.');
    else {
      setManque(null);
      surEntrer(nom, avecCode ? c : null);
    }
  };
  const surCode = (e: FormEvent) => {
    e.preventDefault();
    entrer(true);
  };
  const dit = manque ?? message;
  if (bureau) return <SeuilBureau {...{ invite, nom, code, occupe, dit, entrer, surRetour }} surNom={setNom} surCode={setCode} />;
  return (
    <Cadre sorte="seuil" surRetour={surRetour}>
      <h1>{typo(invite ? 'On t’attend !' : grand ? 'Chacun son écran' : 'Chacun le sien')}</h1>
      <div className="panneau tole camp-1">
        <DecorPorte camp={1} vie={false} />
        <span className="ouies" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
      <label className="champ-nom">
        <span>Ton prénom</span>
        <input value={nom} maxLength={NOM_MAX} onChange={(e) => setNom(e.target.value)} autoComplete="off" autoCapitalize="words" spellCheck={false} placeholder="Prénom" />
      </label>
      {dit && (
        <p className="avis-machine erreur" role="alert">
          {typo(dit)}
        </p>
      )}
      <form className="saisie rejoindre" onSubmit={surCode}>
        <label htmlFor="code">{invite ? 'Le code de l’invitation' : 'Tu as reçu un code ?'}</label>
        <input id="code" value={code} maxLength={8} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="KZQB" autoComplete="off" autoCapitalize="characters" spellCheck={false} enterKeyHint="go" />
        <button type="submit" className="touche gachette" disabled={occupe}>
          Rejoindre
        </button>
      </form>
      </div>
      <button type="button" className={`touche ${invite ? 'discrete' : ''}`} disabled={occupe} onClick={() => entrer(false)}>
        Ouvrir une partie
      </button>
      <p className="note" role="status">
        {occupe && 'Connexion en cours…'}
      </p>
    </Cadre>
  );
}

interface Salle {
  code: string;
  nom: string;
  reglages: Reglages;
  limite: boolean;
  surReglages: (r: Reglages) => void;
  surPartir: () => void;
  bandeau?: ReactNode;
}

function Attente({ code, nom, reglages, limite, surReglages, surPartir, bandeau }: Salle) {
  const [note, setNote] = useState<string | null>(null);
  const lien = lienInvitation(code);
  const grand = useGrand();
  const bureau = useBureau();
  const prendre = async (quoi: string, dit: string) => setNote((await copier(quoi)) ? dit : quoi);
  const copierLien = () => void prendre(lien, 'Lien copié : tu n’as plus qu’à le coller.');
  const copierCode = () => void prendre(code, 'Code copié : tu n’as plus qu’à le coller.');
  if (bureau) return <AttenteBureau {...{ code, nom, reglages, limite, surReglages, note, copierLien, copierCode, bandeau, surPartir }} />;
  return (
    <>
      <h1>Il manque quelqu’un</h1>
      <div className="panneau tole camp-1">
        <DecorPorte camp={1} />
        <span className="ouies" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <p>{typo('Ce casier est libre. Envoie le lien, ou dicte ce code :')}</p>
        <p className="code-partie">
          <span className="ruban">
            <span className="lettres">{code}</span>
          </span>
        </p>
      </div>
      {grand ? (
        <div className="touches deux copies">
          <button type="button" className="touche" onClick={copierLien}>
            Copier le lien
          </button>
          <button type="button" className="touche discrete" onClick={copierCode}>
            Copier le code
          </button>
        </div>
      ) : (
        <button
          type="button"
          className="touche"
          onClick={async () => {
            const r = await partager('Teamtom : viens deviner ma team secrète.', lien);
            setNote(r === 'copie' ? 'Lien copié : tu n’as plus qu’à le coller.' : r === 'rien' ? lien : null);
          }}
        >
          Inviter
        </button>
      )}
      <p className="note" role="status">
        {note ? typo(note) : 'La partie commence dès que vous êtes deux.'}
      </p>
      <ChoixReglages reglages={reglages} surChoix={surReglages} limite={limite} />
      <button type="button" className="sortie" onClick={surPartir}>
        Annuler la partie
      </button>
    </>
  );
}

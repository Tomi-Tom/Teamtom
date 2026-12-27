/**
 * Chacun le sien. Le téléphone ne tient aucune partie : il montre la vue que le
 * salon lui envoie, déjà filtrée, et envoie des intentions.
 */
import { BoutonSon } from '@tombp/arcade';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';

import { NOM_MAX, autre, type Action, type Camp, type Niveau } from '@teamtom/engine';
import { normaliserCode, type MessageClient } from '@teamtom/server/protocole';

import { ChoixNiveau } from '../composants/ChoixNiveau.js';
import { DecorPorte } from '../composants/Decor.js';
import { Fin } from '../composants/Fin.js';
import { Preparation } from '../composants/Preparation.js';
import { Table } from '../composants/Table.js';
import { useEcranAllume } from '../lib/ecran.js';
import { ecrireNiveau } from '../lib/memoire.js';
import { useRetour } from '../lib/retour.js';
import { partager, typo } from '../lib/textes.js';
import { adresseCanal, codeInvite, lienInvitation, oublierInvitation } from './adresse.js';
import { CanalSalon, type Demande, type EtatCanal } from './canal.js';
import { ecrireNom, lireNom, lirePlace } from './memoire.js';

export interface EnLigneProps {
  niveau: Niveau;
  surAccueil: () => void;
  surLocal: () => void;
  /** `undefined` : l'adresse habituelle. Les tests en posent une autre. */
  adresse?: string | null;
}

export function EnLigne({ niveau, surAccueil, surLocal, adresse = adresseCanal() }: EnLigneProps) {
  const [etat, setEtat] = useState<EtatCanal | null>(null);
  const canal = useRef<CanalSalon | null>(null);
  const [invite] = useState(() => normaliserCode(codeInvite() ?? ''));
  /** Une action partie, pas encore de réponse : un double appui ne joue pas deux fois. */
  const envoiJusqua = useRef(0);
  useEcranAllume();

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

  useEffect(() => {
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
  const seul = vue !== null && vue.partie === null;
  // Celui qui ouvre la partie apporte son choix de teams.
  const niveauPose = useRef(false);
  useEffect(() => {
    if (!seul || niveauPose.current || !vue) return;
    niveauPose.current = true;
    if (vue.niveau !== niveau) envoyer({ t: 'niveau', niveau });
  });

  if (adresse === null) {
    return (
      <Cadre surRetour={quitterEcran}>
        <h1>Bientôt</h1>
        <p>{typo('Le jeu en ligne arrive bientôt. En attendant, un seul téléphone suffit : on se le passe.')}</p>
        <button
          type="button"
          className="touche"
          onClick={() => {
            oublierInvitation();
            surLocal();
          }}
        >
          Jouer sur un seul téléphone
        </button>
      </Cadre>
    );
  }

  if (!vue) {
    return (
      <Seuil
        invite={invite}
        occupe={etat !== null && !etat.fin}
        message={etat?.fin?.message ?? etat?.erreur?.message ?? null}
        surRetour={quitterEcran}
        surEntrer={(nom, c) => {
          ecrireNom(nom);
          if (c === null) {
            niveauPose.current = false;
            brancher({ creer: true, nom });
            return;
          }
          niveauPose.current = true;
          const place = lirePlace();
          brancher({ creer: false, code: c, nom, ...(place?.code === c ? { jeton: place.jeton } : {}) });
        }}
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
    return (
      <Cadre surRetour={quitterEcran}>
        {bandeau}
        <Attente
          code={vue.code}
          niveau={vue.niveau}
          surNiveau={(n) => {
            ecrireNiveau(n);
            envoyer({ t: 'niveau', niveau: n });
          }}
          surPartir={partir}
        />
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
  const commun = { partie: vue.partie, agir, bloque: coupee, bandeau };
  if (vue.partie.phase === 'preparation') return <Preparation key={vue.partie.manche} {...commun} camp={vue.moi} partage={false} sortie={sortie} />;
  if (vue.partie.phase === 'fini') return <Fin key={vue.partie.manche} {...commun} moi={vue.moi} sortie={sortie} />;
  return <Table {...commun} moi={vue.moi} erreur={etat?.erreur ?? null} surSortir={quitterEcran} surPartir={partir} />;
}

function Cadre({ surRetour, children }: { surRetour: () => void; children: ReactNode }) {
  return (
    <div className="ecran en-ligne">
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
  occupe,
  message,
  surEntrer,
  surRetour,
}: {
  invite: string | null;
  occupe: boolean;
  message: string | null;
  surEntrer: (nom: string, code: string | null) => void;
  surRetour: () => void;
}) {
  const [nom, setNom] = useState(lireNom);
  const [code, setCode] = useState(invite ?? '');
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
  return (
    <Cadre surRetour={surRetour}>
      <h1>{typo(invite ? 'On t’attend !' : 'Chacun le sien')}</h1>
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

function Attente({ code, niveau, surNiveau, surPartir }: { code: string; niveau: Niveau; surNiveau: (n: Niveau) => void; surPartir: () => void }) {
  const [note, setNote] = useState<string | null>(null);
  const lien = lienInvitation(code);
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
      <p className="note" role="status">
        {note ? typo(note) : 'La partie commence dès que vous êtes deux.'}
      </p>
      <ChoixNiveau niveau={niveau} surChoix={surNiveau} />
      <button type="button" className="sortie" onClick={surPartir}>
        Annuler la partie
      </button>
    </>
  );
}

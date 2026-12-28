/** Avant la manche, sur ordinateur : on ouvre son casier, on lit sa fiche, on la retient. */
import { useEffect, useRef, useState } from 'react';

import { TEAM_LIBRE, TEAM_MAX, autre, trouverTeam } from '@teamtom/engine';

import { Club, Fleur } from '../composants/Decor.js';
import type { PreparationProps } from '../composants/Preparation.js';
import { usePreparation } from '../lib/preparation.js';
import { particularites } from '../lib/reglages.js';
import { de, typo } from '../lib/textes.js';
import { Arcade, Consigne, Fiche, Plaque, Scene, Score, Son, Touche, couleur } from './pieces.js';

export function PreparationBureau({ partie: p, camp, partage, agir, bloque = false, bandeau, erreur = null, ancienne = false, sortie }: PreparationProps) {
  const j = p.joueurs[camp];
  const face = p.joueurs[autre(camp)];
  const { donne } = p.options;
  const { choisit, reprendre, choisir, refus, ouvert, texte, dejaVue, libre, basculer, maintien, retenir } = usePreparation({ partie: p, camp, partage, agir, bloque, erreur });
  /** À deux sur le même écran, rien ne se montre avant que l'autre ait regardé ailleurs. */
  const [decouvert, setDecouvert] = useState(!partage);
  const [prise, setPrise] = useState<string | null>(null);
  const [ecrit, setEcrit] = useState(j.team === TEAM_LIBRE ? (j.texte ?? '') : '');
  const champ = useRef<HTMLInputElement>(null);
  const couvert = choisit && !decouvert;
  const cartes = choisit && decouvert && donne === 'trois';
  const ecrire = choisit && decouvert && donne === 'libre';

  // La garder, c'est aussi la retenir : on vient de la lire.
  const gardee = useRef<string | null>(null);
  const garder = () => {
    if (prise === null || bloque) return;
    gardee.current = prise;
    choisir({ t: 'choisir', id: prise });
  };
  useEffect(() => {
    if (gardee.current === null || gardee.current !== j.team || choisit || j.pret || bloque) return;
    gardee.current = null;
    retenir();
  });
  useEffect(() => {
    if (ecrire) champ.current?.focus({ preventScroll: true });
  }, [ecrire]);
  // 1, 2, 3 prennent une fiche, Entrée la garde ; et Entrée découvre, tant que c'est couvert.
  const clavier = useRef<(k: string) => boolean>(() => false);
  clavier.current = (k) => {
    if (couvert && k === 'Enter') setDecouvert(true);
    else if (cartes && ['1', '2', '3'].includes(k)) setPrise(j.choix[Number(k) - 1] ?? null);
    else if (cartes && k === 'Enter' && prise !== null) garder();
    else return false;
    return true;
  };
  useEffect(() => {
    const sur = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.altKey || e.metaKey || e.target instanceof HTMLInputElement || document.querySelector('[role="dialog"]')) return;
      if (e.key === 'Enter' && e.target instanceof HTMLElement && e.target.closest('button, a') && !e.target.closest('.b-carte')) return;
      if (clavier.current(e.key)) e.preventDefault();
    };
    window.addEventListener('keydown', sur);
    return () => window.removeEventListener('keydown', sur);
  }, []);

  const casier = ouvert || cartes || ecrire;
  const dits = p.edition < 2 ? [] : particularites(p.options);
  const attend = j.pret;
  const nomTeam = trouverTeam(prise)?.texte ?? null;

  const consigne = attend
    ? { titre: 'C’est retenu', detail: `On attend que ${face.nom} ait vu sa team.` }
    : couvert
      ? { titre: donne === 'trois' ? 'Trois teams t’attendent' : 'À toi d’inventer ta team', detail: `Quand ${face.nom} regarde ailleurs.` }
      : cartes
        ? { titre: 'Garde ta team préférée', detail: 'Les deux autres repartent.' }
        : ecrire
          ? { titre: 'Écris ta team secrète', detail: 'Il faut pouvoir répondre oui ou non pour n’importe quel personnage.' }
          : dejaVue
            ? { titre: 'Tu l’as retenue ?', detail: libre ? 'Tu pourras la revoir pendant la partie.' : 'Tu pourras la revoir au moment de répondre.' }
            : { titre: 'Regarde ta team', detail: libre ? 'Personne d’autre ne la voit.' : 'Le casier se referme dès que tu lâches.' };

  return (
    <Scene
      nom="preparation"
      fond={casier ? couleur(camp) : `${couleur(camp)}-ferme`}
      etabli="etabli-champ"
      barre={
        <>
          <Arcade />
          <p className="b-tour">Manche {p.manche}</p>
          <Score partie={p} />
          <span className="b-liens">
            <Son />
            {sortie}
          </span>
        </>
      }
    >
      <section className={`b-accroche ${casier ? 'b-porte' : 'b-mur'} camp-${couleur(camp)}`}>
        <h1>{typo(partage ? `${j.nom}, à toi l’écran` : `${j.nom}, voici ton casier`)}</h1>
        <p>{typo(partage ? `${face.nom} regarde ailleurs. Promis ?` : 'Ce qu’il y a dedans, garde-le pour toi.')}</p>
        {dits.length > 0 && <p className="b-dits">{typo(`Réglages : ${dits.join(', ')}.`)}</p>}
        {ancienne && <p className="b-dits">{typo(`La page de ${face.nom} n’est pas à jour : on joue sans réglages.`)}</p>}
        {casier && (camp === 0 ? <Club className="b-autocollant" /> : <Fleur className="b-autocollant" />)}
      </section>

      {ouvert && texte && (
        <div className="b-papiers b-grande">
          <Fiche titre={partage ? `La team ${de(j.nom)}` : 'Ta team'} texte={texte} />
        </div>
      )}
      {!casier && (
        <div className={`b-devant camp-${couleur(camp)}`} aria-hidden="true">
          <span className="b-plaque-nom">{j.nom}</span>
          {!couvert && (
            <p>
              {libre ? (dejaVue ? 'Rouvre quand tu veux' : 'Clique pour ouvrir') : dejaVue ? 'Maintiens pour revoir' : 'Maintiens pour ouvrir'} <Touche t="T" />
            </p>
          )}
        </div>
      )}
      {!choisit &&
        (libre ? (
          <button type="button" className="prise-porte b-prise-porte" aria-label={ouvert ? 'Fermer ton casier' : 'Ouvrir ton casier'} onClick={basculer} />
        ) : (
          <button type="button" className="prise-porte b-prise-porte" aria-label={`Maintenir pour ouvrir le casier de ${j.nom}`} {...maintien.prise} />
        ))}

      {cartes && (
        <div className="b-cartes" role="group" aria-label="Tes trois teams">
          {j.choix.map((id, i) => (
            <button key={id} type="button" className="b-carte" disabled={bloque} aria-pressed={prise === id} onClick={() => setPrise(id)} onDoubleClick={garder}>
              <small>Les personnages</small>
              <strong>{typo(`qui ${trouverTeam(id)?.texte ?? ''}`)}</strong>
              <Touche t={String(i + 1)} />
            </button>
          ))}
        </div>
      )}
      {ecrire && (
        <div className="b-papiers b-grande">
          <Fiche titre={partage ? `La team ${de(j.nom)}` : 'Ta team'} texte={`qui ${ecrit.trim() === '' ? '…' : ecrit}`} />
          <p className="b-conseil">{typo('Choisis une idée dont tu connais une dizaine de personnages : ce sera plus drôle pour tous les deux.')}</p>
        </div>
      )}

      <section className={`b-autre camp-${couleur(autre(camp))}`} aria-label={`Casier de ${face.nom}`}>
        <h2>{typo(`La team ${de(face.nom)}`)}</h2>
        <p className="b-indice">{typo(face.pret ? `${face.nom} est prêt : sa team est rangée.` : partage ? 'Ce sera son tour juste après.' : 'Chacun regarde la sienne.')}</p>
      </section>

      <Consigne
        bandeau={bandeau}
        gestes={
          attend ? null : ecrire ? (
            <Plaque disabled={bloque} onClick={() => choisir({ t: 'changer' })}>
              Pas d’idée, tire-m’en une
            </Plaque>
          ) : choisit ? null : (
            <Plaque disabled={!dejaVue || bloque} onClick={() => (donne === 'tirage' ? agir(camp, { t: 'changer' }) : reprendre())}>
              {donne === 'tirage' ? 'Une autre team' : donne === 'trois' ? 'Revoir les trois' : 'Réécrire'}
            </Plaque>
          )
        }
      >
        <h2 className="b-h1">{typo(consigne.titre)}</h2>
        {refus ? (
          <p className="b-refus" role="alert">
            {typo(refus)}
          </p>
        ) : (
          <p role={attend ? 'status' : undefined}>{typo(consigne.detail)}</p>
        )}
      </Consigne>

      {ecrire ? (
        <form
          className="b-saisie regle"
          onSubmit={(e) => {
            e.preventDefault();
            if (!bloque) choisir({ t: 'ecrire', texte: ecrit });
          }}
        >
          <label className="b-fente">
            <span className="b-qui">qui</span>
            <input
              id="ma-team"
              ref={champ}
              aria-label="C’est la team des personnages qui…"
              value={ecrit}
              maxLength={TEAM_MAX}
              className={ecrit.length > 21 ? 'longue' : ''}
              onChange={(e) => setEcrit(e.target.value)}
              placeholder="ont une cape"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
            />
          </label>
          <button type="submit" className="b-touche" disabled={bloque || ecrit.trim() === ''}>
            C’est ma team
          </button>
        </form>
      ) : (
        <>
          <p className={`b-fente b-affiche ${(nomTeam?.length ?? 0) > 20 ? 'longue' : ''}`} aria-hidden="true">
            {typo(attend ? 'On attend…' : couvert ? 'Secret' : cartes ? (nomTeam ?? '1, 2 ou 3 ?') : dejaVue ? 'Prêt ?' : 'Team ?')}
          </p>
          {couvert ? (
            <button type="button" className="b-touche" onClick={() => setDecouvert(true)}>
              {donne === 'trois' ? 'Voir mes trois teams' : 'Écrire ma team'}
            </button>
          ) : cartes ? (
            <button type="button" className="b-touche" disabled={prise === null || bloque} onClick={garder}>
              Je la garde <Touche t="↵" />
            </button>
          ) : (
            <button type="button" className="b-touche" disabled={attend || !dejaVue || bloque} onClick={retenir}>
              C’est retenu <Touche t="↵" />
            </button>
          )}
        </>
      )}
    </Scene>
  );
}

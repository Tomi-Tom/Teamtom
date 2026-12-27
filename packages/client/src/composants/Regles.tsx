import { OPTIONS_DEFAUT, type Options, type Verdict } from '@teamtom/engine';

import { typo } from '../lib/textes.js';

function Exemple({ nom, verdict }: { nom: string; verdict: Verdict }) {
  return (
    <span className="exemple">
      <span className={`ruban ${verdict}`}>
        <span className="lettres">{nom}</span>
      </span>{' '}
      {verdict}
    </span>
  );
}

export function Regles({ options: o = OPTIONS_DEFAUT }: { options?: Options }) {
  return (
    <ol className="regles">
      <li>{typo('Chacun reçoit une team secrète. Par exemple : les personnages qui portent un chapeau.')}</li>
      <li>
        {typo('À ton tour, propose un personnage. L’autre dit s’il est dans sa team :')}
        <span className="exemples">
          <Exemple nom="Zorro" verdict="dedans" />
          <Exemple nom="Heidi" verdict="dehors" />
        </span>
      </li>
      <li>{typo(
          `${o.regle === 1 ? 'Dès le premier tour' : `Dès le ${o.regle}e tour`}, tu peux tenter la règle après la réponse${o.essais ? `, ${o.essais} fois par manche au plus` : ''}. Tes mots suffisent : c’est l’autre qui dit si l’idée y est.`,
        )}</li>
      <li>{typo('Trouvé ? Si tu avais commencé, l’autre joue encore un tour pour égaliser.')}</li>
      {o.indice > 0 && o.donne !== 'libre' && <li>{typo(`Au tour ${o.indice}, un indice : la famille de chaque team s’affiche sur sa porte.`)}</li>}
      <li>{typo('Une erreur de réponse ? Touche l’étiquette pour la corriger.')}</li>
    </ol>
  );
}

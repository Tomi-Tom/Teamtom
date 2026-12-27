import type { Verdict } from '@teamtom/engine';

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

export function Regles() {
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
      <li>{typo('Dès le 3e tour, tu peux tenter la règle après la réponse. Tes mots suffisent : c’est l’autre qui dit si l’idée y est.')}</li>
      <li>{typo('Trouvé ? Si tu avais commencé, l’autre joue encore un tour pour égaliser.')}</li>
      <li>{typo('Une erreur de réponse ? Touche l’étiquette pour la corriger.')}</li>
    </ol>
  );
}

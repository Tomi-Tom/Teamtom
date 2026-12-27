import { typo } from '../lib/textes.js';

export function Regles() {
  return (
    <ol className="regles">
      <li>{typo('Chacun reçoit une team secrète. Par exemple : les personnages qui portent un chapeau.')}</li>
      <li>{typo('À ton tour, propose un personnage. L’autre dit s’il est dans sa team : vert dedans, rouge et rayé dehors.')}</li>
      <li>{typo('Dès le 3e tour, tu peux tenter la règle après la réponse. Tes mots suffisent : c’est l’autre qui dit si l’idée y est.')}</li>
      <li>{typo('Trouvé ? Si tu avais commencé, l’autre joue encore un tour pour égaliser.')}</li>
      <li>{typo('Une erreur de réponse ? Touche l’étiquette pour la corriger.')}</li>
    </ol>
  );
}

import { OPTIONS_DEFAUT, type Options, type Verdict } from '@teamtom/engine';

import { lesRegles } from '../lib/textes.js';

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
  const [team, tour, ...reste] = lesRegles(o);
  return (
    <ol className="regles">
      <li>{team}</li>
      <li>
        {tour}
        <span className="exemples">
          <Exemple nom="Zorro" verdict="dedans" />
          <Exemple nom="Heidi" verdict="dehors" />
        </span>
      </li>
      {reste.map((t) => (
        <li key={t}>{t}</li>
      ))}
    </ol>
  );
}

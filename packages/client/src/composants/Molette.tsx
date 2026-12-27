/** La molette de l'étiqueteuse : elle s'arrête sur la dernière lettre tapée. */
import { useRef } from 'react';

const LETTRES = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const PAS = 360 / LETTRES.length;

/** `repere` : où la lettre s'arrête, en degrés. Dans le coin au téléphone, en haut sur ordinateur. */
export function Molette({ texte, repere = -135 }: { texte: string; repere?: number }) {
  const angle = useRef(0);
  const lettre = [...texte.normalize('NFD').toUpperCase()].filter((l) => LETTRES.includes(l)).at(-1) ?? 'A';
  const cible = -LETTRES.indexOf(lettre) * PAS;
  // Le plus court chemin : de Z à A, un seul cran.
  const ecart = ((((cible - angle.current) % 360) + 540) % 360) - 180;
  angle.current += ecart;
  return (
    <svg className="molette" viewBox="-62 -62 124 124" aria-hidden="true">
      <circle r="60" className="molette-bord" />
      <g style={{ transform: `rotate(${angle.current + repere}deg)` }}>
        {[...LETTRES].map((l, i) => (
          <g key={l} transform={`rotate(${i * PAS})`}>
            <text y="-43" textAnchor="middle" className={l === lettre ? 'visee' : ''}>
              {l}
            </text>
            <path d="M0 -60V-56" transform={`rotate(${PAS / 2})`} />
          </g>
        ))}
        <circle r="30" className="molette-coeur" />
      </g>
      <path className="molette-repere" d="M0 -51l-6 -11h12z" transform={`rotate(${repere})`} />
    </svg>
  );
}

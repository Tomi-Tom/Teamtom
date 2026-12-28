/**
 * Ce qui fait un vrai casier : charnières, éclats de rouille, ouïes, et les
 * traces de ceux qui l'ont eu avant. Le bleu et le jaune n'ont pas vécu la même
 * vie. Rien ici ne porte d'information : tout est caché aux lecteurs d'écran.
 */
import type { Camp } from '@teamtom/engine';

/** Les éclats de peinture d'un bord, dessinés une fois, tournés pour l'autre. */
function Eclats({ cote, d }: { cote: 'g' | 'd'; d: string }) {
  return (
    <svg className={`eclats ${cote}`} viewBox="0 0 16 300" aria-hidden="true">
      <path className="ecaille" d={d} />
      <path className="rouille" d={d} />
    </svg>
  );
}
const ECLATS: Record<Camp, [string, string]> = {
  0: [
    'M0 18l5 2 1 6-4 3H0zM0 92l8-1 3 5-2 8-5 1-4 4zM0 131l4 2v4l-4 2zM0 214l6 3 1 9 4 4-3 6-8 1zM0 281l5 1 2 7-7 4z',
    'M16 40l-6 2-2 7 3 4 5-1zM16 118l-4 1-1 5 5 3zM16 176l-9 3-1 6 5 2 1 6 4 1zM16 262l-4 2-3 6 3 7 4 1z',
  ],
  1: [
    'M0 52l7 1 2 7-5 2-1 5-3 1zM0 160l4 1 1 5-5 3zM0 236l9 2 1 8-6 3-1 8-3 1z',
    'M16 12l-7 1-3 5 4 6 6 1zM16 84l-4 2-1 9 5 2zM16 150l-5 1-4 8 3 3 1 7 5 1zM16 222l-3 1-1 5 4 2zM16 284l-8 2-1 7 9 2z',
  ],
};

export function Ballon() {
  return (
    <svg className="ballon" viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="30" fill="#fbf5e3" />
      <path d="M32 21l10 7-4 12H26l-4-12z" fill="#1d1a17" />
      <path d="M20 4l12 6 12-6-6-3H26zM61 24l-8 7 4 12 5-8zM52 54l-10-1-5 9 8-3zM12 54l10-1 5 9-8-3zM3 24l8 7-4 12-5-8z" fill="#1d1a17" />
      <path d="M32 21V10M42 28l11 3M38 40l4 13M26 40l-4 13M22 28l-11 3" stroke="#8d8471" strokeWidth="2" />
      <path d="M58 45A30 30 0 0 1 12 54a34 34 0 0 0 46-9z" fill="#6b4718" opacity=".3" />
    </svg>
  );
}

/** L'autocollant d'un club, à moitié arraché. */
export function Club({ className = 'vie autocollant' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden="true">
      <path d="M50 4a46 46 0 0 1 43 62l-9-4-5 7-9-3-4 9-10-2-5 10-9-4-6 10A46 46 0 0 1 50 4z" fill="#f3ecd9" />
      <path d="M50 11a39 39 0 0 1 37 49l-8-3-6 7-9-3-3 9-11-2-4 9-9-4-4 7A39 39 0 0 1 50 11z" fill="#c4302b" />
      <path d="M50 24l6 13 14 1-11 9 4 14-13-8-13 8 4-14-11-9 14-1z" fill="#f3ecd9" />
      <path d="M37 89l6-10 9 4 5-10 10 2 4-9 9 3 5-7 9 4a46 46 0 0 1-57 23z" fill="#e9dfc6" opacity=".45" />
    </svg>
  );
}
/** Une fleur qui se décolle. */
export function Fleur({ className = 'vie autocollant' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden="true">
      <path
        d="M50 6c12-6 24 6 19 18 13-4 24 9 17 20 12 5 11 22-2 25l-14 20c-6 5-14 2-17-5-6 11-23 10-26-3-13 3-22-11-14-21-12-6-10-23 3-25-5-13 7-24 18-19 2-6 8-11 16-10z"
        fill="#f3ecd9"
      />
      <path d="M50 14c9-4 17 4 13 14 11-4 19 7 12 16 9 4 8 16-2 18l-7 17c-6 1-11-3-13-9-5 9-18 8-20-3-11 3-17-8-10-16-9-5-7-17 3-18-5-11 5-19 13-15 1-4 6-6 11-4z" fill="#2f7390" />
      <circle cx="48" cy="46" r="11" fill="#fbf7ea" />
      <path d="M84 69L70 89c-3-9 1-17 14-20z" fill="#cfc6ad" />
    </svg>
  );
}

/** Sur le bleu : l'autocollant d'un club, à moitié arraché, et un mot plié sous un aimant. */
function VieBleue() {
  return (
    <>
      <Club />
      <svg className="vie mot" viewBox="0 0 110 96" aria-hidden="true">
        <path d="M6 14l92-6 6 78-90 4z" fill="#0a1a21" opacity=".25" />
        <path d="M4 10l92-6 5 60-18 20-73 3z" fill="#fbf7ea" />
        <path d="M101 64l-18 20-2-18z" fill="#cfc6ad" />
        <text x="16" y="46" transform="rotate(-4 16 46)">
          16 h ?
        </text>
        <path d="M17 58c10-4 14 4 24 0s14 3 28-1" fill="none" stroke="#2b5d8a" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="52" cy="11" r="9" fill="#7c150e" />
        <circle cx="51" cy="9" r="9" fill="#c4302b" />
        <path d="M46 6a6 6 0 0 1 6-3" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" />
      </svg>
    </>
  );
}

/** Sur le jaune : une fleur qui se décolle, et le coin d'une affiche restée sous son scotch. */
function VieJaune() {
  return (
    <>
      <Fleur />
      <svg className="vie mot" viewBox="0 0 120 84" aria-hidden="true">
        <path d="M4 14l96-5 3 30-12 6-6 14-16 1-9 14-20-4-12 7-22-2z" fill="#fbf7ea" />
        <text x="15" y="43" transform="rotate(-3 15 43)">
          PERDU
        </text>
        <path d="M16 53l34-2M16 61l20-1" stroke="#1d3843" strokeWidth="2.500" strokeLinecap="round" />
        <path d="M-4 20L30 0l8 12L4 32z" fill="#e6d9a6" opacity=".85" />
        <path d="M82 0l34 14-6 13-34-14z" fill="#e6d9a6" opacity=".85" />
      </svg>
    </>
  );
}

/** Tout ce qui est dans la tôle, sous les étiquettes. */
export function DecorPorte({ camp, vie = true }: { camp: Camp; vie?: boolean }) {
  const [gauche, droite] = ECLATS[camp];
  return (
    <div className="decor-porte" aria-hidden="true">
      <Eclats cote="g" d={gauche} />
      <Eclats cote="d" d={droite} />
      <i className="charniere haut" />
      <i className="charniere bas" />
      <span className="ouies ouies-bas">
        <i />
        <i />
        <i />
      </span>
      {vie && (camp === 0 ? <VieBleue /> : <VieJaune />)}
    </div>
  );
}

/** Le fond d'un casier : éclairé d'en haut, une tablette, le ballon dessous. */
export function DecorFond() {
  return (
    <div className="decor-fond" aria-hidden="true">
      <i className="tablette" />
      <Ballon />
    </div>
  );
}

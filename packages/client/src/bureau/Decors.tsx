/**
 * Les décors de l'ordinateur, calculés en 3D (`decors/` à la racine) : un couloir derrière,
 * l'étiqueteuse et son banc devant. Ils restent dans la page d'un écran à l'autre, pour que
 * l'image suivante soit déjà là quand on se tourne vers l'autre casier.
 */
import { useLayoutEffect, useState, useSyncExternalStore } from 'react';

const FONDS = ['accueil', 'bleu', 'jaune', 'bleu-ferme', 'jaune-ferme'] as const;
const ETABLIS = ['etabli-deux', 'etabli-champ', 'etabli-choix'] as const;
export type Fond = (typeof FONDS)[number];
export type Etabli = (typeof ETABLIS)[number];

const IMAGES = import.meta.glob<string>('./decors/*.avif', { eager: true, query: '?url', import: 'default' });
const adresse = (nom: string): string => IMAGES[`./decors/${nom}.avif`] ?? '';
/** Ce qu'il faut poser sur un `<img>` : l'image courante, et la grande pour les grands écrans. */
export const image = (nom: string) => ({
  src: adresse(nom),
  srcSet: `${adresse(nom)} 2160w, ${adresse(`${nom}-grand`)} 3456w`,
  sizes: 'min(150vw, 240vh)',
  alt: '',
  draggable: false,
});

let pose: { fond: Fond; etabli: Etabli } = { fond: 'accueil', etabli: 'etabli-deux' };
const abonnes = new Set<() => void>();
const abonner = (f: () => void) => {
  abonnes.add(f);
  return () => void abonnes.delete(f);
};

/** L'écran affiché dit dans quel décor il se joue. */
export function useDecor(fond: Fond, etabli: Etabli): void {
  useLayoutEffect(() => {
    pose = { fond, etabli };
    for (const f of abonnes) f();
  }, [fond, etabli]);
}

export function Decors() {
  const { fond, etabli } = useSyncExternalStore(abonner, () => pose);
  // Le décor du moment d'abord ; les autres se chargent dans son dos.
  const [tous, setTous] = useState(false);
  const pile = (noms: readonly string[], ici: string, classe: string) => (
    <div className={classe}>
      {noms.map((n) => (tous || n === ici) && <img key={n} className={n === ici ? 'ici' : ''} {...image(n)} onLoad={() => n === fond && setTous(true)} />)}
    </div>
  );
  return (
    <div className="b-decors" aria-hidden="true">
      {pile(FONDS, fond, 'b-fonds')}
      {pile(ETABLIS, etabli, 'b-etablis')}
    </div>
  );
}

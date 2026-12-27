/** La touche du clavier, écrite discrètement sur son bouton. Rien au doigt. */
import { useClavier } from '../lib/ecran.js';

export function Raccourci({ touche }: { touche: string }) {
  return useClavier() ? <kbd aria-hidden="true">{touche}</kbd> : null;
}

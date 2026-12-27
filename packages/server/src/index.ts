/** Démarrage du salon local : `PORT` (3014 par défaut, TBP-014). */

import { creerServeur } from './noeud.js';

const PORT = Number(process.env.PORT ?? 3014);
const HOTE = process.env.HOST ?? '0.0.0.0';

const { http } = creerServeur();
http.listen(PORT, HOTE, () => {
  console.log(`Le salon de Teamtom écoute sur ws://localhost:${String(PORT)}/ws`);
});

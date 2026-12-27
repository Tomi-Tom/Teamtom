// Tout au plus long : prénoms de 16 lettres, personnage de 36, règle de 90, teams les plus bavardes.
import { nouvellePartie, jouer, TEAMS } from '../../packages/engine/dist/index.js';
import { ouvrir, tel, mesure, dire, planche } from './outils.mjs';
const D = 'teamtom/apres/';
const longues = [...TEAMS].sort((a, b) => b.texte.length - a.texte.length); console.log(longues.slice(0, 2).map((t) => t.texte).join(' | '));
let q = nouvellePartie(['Maximilien-Alexa', 'Wilhelmine-Agath'], 12, 'tout'); [0, 1].forEach((c) => Object.assign(q.joueurs[c], { team: longues[c].id, texte: longues[c].texte }));
q = jouer(jouer(q, 0, { t: 'pret' }), 1, { t: 'pret' });
const noms = ['Rumpelstiltskinrumpelstiltskinrumpel', 'Le Professeur Tournesol du Capitaine', 'Ed', 'Zorro', 'Merlin l’Enchanteur', 'Heidi', 'Nemo'];
let i = 0; const juge = () => { q = jouer(q, q.actif, { t: 'proposer', nom: noms[i++] }); };
const etats = {};
while (q.tour < 3) { juge(); if (i === 1) etats.juger = q; q = jouer(q, 1 - q.actif, { t: 'juger', verdict: i % 2 ? 'dehors' : 'dedans' }); }
juge(); q = jouer(q, 1 - q.actif, { t: 'juger', verdict: 'dehors' }); q = jouer(q, q.actif, { t: 'deviner', texte: 'sont apparus dans un dessin animé des années quatre-vingt et portent toujours un couvre-chef' }); etats.valider = q;
q = jouer(q, 1 - q.actif, { t: 'valider', juste: true }); etats.chance = q; q = jouer(q, q.actif, { t: 'abandonner' }); etats.fin = q;
const b = await ouvrir(); const f = [];
for (const [w, h] of [[320, 568], [390, 664], [844, 390]]) for (const n of ['juger', 'valider', 'chance', 'fin']) {
  const p = await tel(b, [w, h]);
  await p.addInitScript((s) => { localStorage.setItem('teamtom.partie', s); sessionStorage.setItem('teamtom.ecran', '"local"'); }, JSON.stringify({ v: 1, partie: etats[n] }));
  await p.goto('http://localhost:5195/'); await p.waitForTimeout(n === 'fin' ? 2400 : 900);
  if (n === 'valider') { const r = await p.locator('.revoir').boundingBox(); await p.t('touchStart', [[r.x + 40, r.y + 20]]); await p.waitForTimeout(450); }
  const x = `${D}long-${w}x${h}-${n}.png`; await p.screenshot({ path: x }); f.push(x); dire(`${w}x${h} ${n}`, await mesure(p), p.err); await p.context().close();
}
await planche(f, `${D}planche-textes-longs.jpg`, 560, 8); await b.close();

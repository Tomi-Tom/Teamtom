// Les cas durs, fabriqués avec le moteur : quinze étiquettes par porte, noms et règles au plus long.
import { nouvellePartie, jouer, TEAMS } from '../../packages/engine/dist/index.js';
import { ouvrir, pc, album, planche, D, URL } from './pc-outils.mjs';
const tailles = (process.argv[2] ?? '1280x720').split(',');
const longues = [...TEAMS].sort((a, b) => b.texte.length - a.texte.length);
const noms = 'Tintin,Hermione Granger,Shrek,Le Capitaine Haddock,Obélix,Pikachu,Le Professeur Tournesol du Capitaine,Mario,Batman,Fifi Brindacier,Gandalf,Homer Simpson,Lara Croft,Merlin l’Enchanteur,Zorro,Nemo,Heidi,Lupin,Dark Vador,Le Schtroumpf grognon,Blanche-Neige,Totoro,Sonic,Mary Poppins,Spider-Man,Astérix,Mulan,Bob l’éponge,Casper,Rumpelstiltskinrumpelstiltskinrumpel,Popeye'.split(',');
const faire = (prenoms, tours, extreme) => {
  let q = nouvellePartie(prenoms, 12, 'tout'); if (extreme) { [0, 1].forEach((c) => Object.assign(q.joueurs[c], { team: longues[c].id, texte: longues[c].texte })); }
  q = jouer(jouer(q, 0, { t: 'pret' }), 1, { t: 'pret' }); let i = 0; const e = {};
  const propose = () => { q = jouer(q, q.actif, { t: 'proposer', nom: noms[i++] }); };
  while (i < tours * 2) { propose(); q = jouer(q, 1 - q.actif, { t: 'juger', verdict: i % 3 ? 'dehors' : 'dedans' }); if (q.phase === 'deviner') { if (i === 12 || i === 19) { q = jouer(q, q.actif, { t: 'deviner', texte: 'portent un chapeau ridicule' }); q = jouer(q, 1 - q.actif, { t: 'valider', juste: false }); } else q = jouer(q, q.actif, { t: 'passer' }); } }
  e.proposer = q; propose(); e.juger = q; q = jouer(q, 1 - q.actif, { t: 'juger', verdict: 'dehors' });
  if (q.phase === 'deviner') { e.deviner = q; q = jouer(q, q.actif, { t: 'deviner', texte: 'sont apparus dans un dessin animé des années quatre-vingt et portent toujours un couvre-chef' }); e.valider = q; q = jouer(q, 1 - q.actif, { t: 'valider', juste: true }); e.chance = q; }
  e.fin = jouer(q, q.actif, { t: 'abandonner' }); return e;
};
const long = ['Maximilien-Alexa', 'Wilhelmine-Agath'], b = await ouvrir();
for (const t of tailles) {
  const p = await pc(b, t), vue = album(p, `etats-${t}`); await p.goto(URL);
  const montrer = async (nom, partie) => { await p.evaluate((s) => { localStorage.setItem('teamtom.partie', s); sessionStorage.setItem('teamtom.ecran', '"local"'); }, JSON.stringify({ v: 1, partie })); await p.reload(); await vue(nom, partie.phase === 'fini' ? 2600 : 900); };
  await montrer('quinze', faire(['Léa', 'Tom'], 15).proposer);
  const e = faire(long, 15, true); for (const n of ['juger', 'valider', 'chance', 'fin']) await montrer(`long-${n}`, e[n]);
  await montrer('trois-fin', faire(['Léa', 'Tom'], 3).fin);
  await p.evaluate(() => sessionStorage.clear()); await p.reload(); await vue('accueil-reprise', 1700);
  await planche(vue.fichiers, `${D}planche-etats-${t}.jpg`, 450, 4); await p.context().close();
}
await b.close();

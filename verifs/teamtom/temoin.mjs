// Le téléphone ne doit pas changer sans qu'on le veuille : les mêmes écrans, ici et sur `main`, point par point.
// Les écarts sont écrits, pas punis : à chacun de les regarder.
import { execSync, spawn } from 'node:child_process'; import sharp from 'sharp';
import { nouvellePartie, jouer, OPTIONS_ORIGINE } from '../../packages/engine/dist/index.js'; import { ouvrir, tel } from './outils.mjs';
const sh = (c) => execSync(c, { stdio: 'inherit' }), D = 'teamtom/temoin/';
sh('git fetch --depth 1 origin main && git worktree add /tmp/avant FETCH_HEAD && cp -a ../node_modules /tmp/avant/node_modules');
const page = spawn('npx', ['vite', '--port', '5197', '--strictPort'], { cwd: '/tmp/avant/packages/client', stdio: 'ignore', detached: true });
for (let i = 0; i < 60; i++) { try { if ((await fetch('http://localhost:5197/')).ok) break; } catch { /* pas encore */ } await new Promise((r) => setTimeout(r, 1000)); }
let q = nouvellePartie(['Léa', 'Tom'], 12, 'facile', OPTIONS_ORIGINE, 1); const E = { prepa: q }; q = jouer(jouer(q, 0, { t: 'pret' }), 1, { t: 'pret' }); E.table = q;
['Tintin', 'Shrek', 'Hermione Granger', 'Obélix'].forEach((nom, i) => { q = jouer(q, q.actif, { t: 'proposer', nom }); E.juger = q; q = jouer(q, 1 - q.actif, { t: 'juger', verdict: i % 2 ? 'dehors' : 'dedans' }); });
q = jouer(q, q.actif, { t: 'proposer', nom: 'Zorro' }); q = jouer(q, 1 - q.actif, { t: 'juger', verdict: 'dehors' }); E.deviner = q; q = jouer(q, q.actif, { t: 'deviner', texte: 'ont une cape' }); E.valider = q; q = jouer(q, 1 - q.actif, { t: 'valider', juste: false }); E.rate = q; E.fin = jouer(q, q.actif, { t: 'abandonner' });
const b = await ouvrir(); let ecarts = 0, vus = 0;
for (const [w, h] of [[390, 844], [360, 640], [844, 390]]) {
  const pages = await Promise.all([5197, 5195].map(async (port) => { const p = await tel(b, [w, h], { reducedMotion: 'reduce' }); await p.goto(`http://localhost:${port}/`); await p.evaluate(() => document.fonts.ready); return p; }));
  const comparer = async (nom, attente = 700) => {
    const [x, y] = await Promise.all(pages.map(async (p, i) => { await p.waitForTimeout(attente); return p.screenshot({ path: `${D}${w}x${h}-${nom}-${i ? 'apres' : 'avant'}.png` }); }));
    const [r, s] = await Promise.all([x, y].map((z) => sharp(z).removeAlpha().raw().toBuffer())); let d = 0; for (let i = 0; i < r.length; i += 3) if (Math.abs(r[i] - s[i]) + Math.abs(r[i + 1] - s[i + 1]) + Math.abs(r[i + 2] - s[i + 2]) > 12) d++;
    vus++; if (d) ecarts++; console.log(`${d ? 'KO' : 'OK'} ${w}x${h} ${nom} : ${d} points différents`);
  };
  const tous = (f) => Promise.all(pages.map(f));
  await comparer('accueil', 1700); await tous((p) => p.tape(p.getByRole('button', { name: /règles/ }))); await comparer('regles'); await tous((p) => p.goBack());
  await tous((p) => p.tape('.casier-choix.camp-0')); await comparer('prenoms'); await tous((p) => p.tape('.retour')); await tous((p) => p.tape('.casier-choix.camp-1')); await comparer('seuil');
  for (const [n, partie] of Object.entries(E)) { await tous(async (p) => { await p.evaluate((s) => { localStorage.setItem('teamtom.partie', s); sessionStorage.setItem('teamtom.ecran', '"local"'); }, JSON.stringify({ v: 1, partie })); await p.reload(); await p.evaluate(() => document.fonts.ready); }); await comparer(n, 1200);
    if (n === 'juger') { await tous((p) => p.tape('.bouton-menu')); await comparer('menu'); } }
  await tous((p) => p.context().close());
}
console.log(`${vus} écrans comparés, ${ecarts} différents`); await b.close(); process.kill(-page.pid); process.exit(0);

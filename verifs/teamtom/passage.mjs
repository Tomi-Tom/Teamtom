// Le jour de la mise en ligne, page et salon ne changent pas à la même seconde. On joue pour de vrai les
// deux mélanges, avec la dernière version d'avant les réglages : vieille page et salon neuf, puis l'inverse.
import { execSync, spawn } from 'node:child_process';
import { ouvrir, tel, mesure, dire, planche } from './outils.mjs'; import { trouverTeam, OPTIONS_ORIGINE } from '../../packages/engine/dist/index.js';
const AVANT = '4d2cc48a8e09bd61980ef8000d2f75c6629f34d1', D = 'teamtom/passage/', ko = (v, q) => console.log(`${v ? 'OK' : 'KO'} ${q}`);
const sh = (c, o = {}) => execSync(c, { stdio: 'inherit', ...o }), fils = [];
sh(`git fetch --depth 1 origin ${AVANT} && git worktree add /tmp/avant ${AVANT} && cp -a ../node_modules /tmp/avant/node_modules`); sh('npm run build -w @teamtom/engine', { cwd: '/tmp/avant' });
const lancer = (cwd, commande, env) => fils.push(spawn('npx', commande, { cwd, env: { ...process.env, ...env }, stdio: 'ignore', detached: true }));
const page = (racine, port, salon) => lancer(`${racine}/packages/client`, ['vite', '--port', String(port), '--strictPort'], { VITE_CHANNEL_URL: `ws://localhost:${salon}/ws` }); const ici = execSync('git rev-parse --show-toplevel').toString().trim();
lancer('/tmp/avant/packages/server', ['tsx', 'src/index.ts'], { PORT: '3315' }); page('/tmp/avant', 5196, 3314); page('/tmp/avant', 5197, 3315); page(ici, 5198, 3315);
for (const port of [5196, 5197, 5198]) for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch { /* pas encore */ } await new Promise((r) => setTimeout(r, 1000)); }
const b = await ouvrir(), f = [];
async function jouer(nom, [portA, portB], neuf) {
  const [A, B] = await Promise.all([0, 1].map(() => tel(b, [390, 844]))); let i = 0;
  for (const p of [A, B]) { p.trames = []; p.on('websocket', (w) => w.on('framereceived', (x) => { try { const m = JSON.parse(String(x.payload)); if (m.t === 'etat') p.trames.push(m.vue); if (m.t === 'erreur') p.trames.erreur = m.message; } catch { /* rien */ } })); }
  const but = (p, n) => p.getByRole('button', { name: n, exact: true }); const vue = async (p, n) => { await p.waitForTimeout(450); const x = `${D}${nom}-${String(++i).padStart(2, '0')}-${n}.png`; await p.screenshot({ path: x }); f.push(x); dire(`${nom} ${n}`, await mesure(p), p.err); for (const e of p.err.splice(0)) console.log(`KO ${e.startsWith('PAGE') ? 'EXC ' : ''}${e}`); };
  // La page neuve a des réglages bien à elle : ils ne doivent rien casser.
  for (const [p, port] of [[A, portA], [B, portB]]) { await p.goto(`http://localhost:${port}/`); await p.evaluate(() => { localStorage.setItem('teamtom.niveau', '"tout"'); localStorage.setItem('teamtom.options', JSON.stringify({ donne: 'trois', essais: 3, manches: 2, indice: 5, regle: 1, sans: ['nom'] })); }); await p.reload(); }
  await A.tape('.casier-choix.camp-1'); await A.locator('.champ-nom input').fill('Léa'); await A.tape(but(A, 'Ouvrir une partie')); await A.locator('.code-partie').waitFor(); await vue(A, 'attente');
  await B.goto(`http://localhost:${portB}/?salon=${(await A.locator('.code-partie').innerText()).trim()}`); await B.locator('.champ-nom input').fill('Tom'); await B.tape(but(B, 'Rejoindre'));
  const der = (p) => p.trames.at(-1), equipes = async (ou) => { const t = [A, B].map((p) => der(p).partie.joueurs[der(p).moi].team); ko(t.every((x) => trouverTeam(x)?.edition === 1), `${nom} ${ou} : deux teams que tout le monde connaît`); if (neuf) ko(JSON.stringify(der(A).partie.options) === JSON.stringify(OPTIONS_ORIGINE), `${nom} ${ou} : réglages d’origine`); };
  const pret = async (photo) => { for (const p of [A, B]) { const l = p.locator('.prise-porte'); await l.waitFor(); await p.waitForTimeout(400); if (photo) await vue(p, 'prepa'); const r = await l.boundingBox(); await p.t('touchStart', [[r.x + 90, r.y + 90]]); await p.waitForTimeout(400); ko((await p.locator('.fiche:not(.cachee)').innerText()).trim().length > 6, `${nom} : la fiche a son texte`); await p.t('touchEnd', []); await p.tape(but(p, 'C’est retenu')); } await A.locator('.machine').waitFor(); await B.locator('.machine').waitFor(); };
  await pret(true); await equipes('au début'); let n = 0;
  const tour = async (regle, juste) => { await A.waitForTimeout(500); const v = der(A), act = v.partie.actif === v.moi ? A : B, face = act === A ? B : A; await act.locator('#saisie').fill(`Personnage ${++n}`); await act.tape(but(act, 'Imprimer')); await but(face, 'Dedans').waitFor(); await face.waitForTimeout(550); await face.tape(but(face, 'Dedans')); if (n <= 4) return;
    await act.locator('.saisie.regle').waitFor(); if (!regle) { await act.tape(but(act, 'Je passe')); return; } await act.locator('#saisie').fill(regle); await act.tape(but(act, 'Tenter')); await but(face, 'Oui, trouvé').waitFor(); await face.waitForTimeout(550); await face.tape(but(face, juste ? 'Oui, trouvé' : 'Non, raté')); };
  for (let k = 0; k < 4; k++) await tour(); await tour('ont une cape', false); await tour(); await vue(A, 'table'); await vue(B, 'table');
  await tour('ont un chapeau', true); await tour('ont une épée', false); await A.locator('.fin').waitFor(); await A.waitForTimeout(1600); await vue(A, 'fin'); await vue(B, 'fin');
  await B.tape(but(B, 'Rejouer')); await A.locator('.prise-porte').waitFor(); await pret(false); await equipes('manche 2'); ko(!A.trames.erreur && !B.trames.erreur, `${nom} : aucun refus du salon ${A.trames.erreur ?? ''}${B.trames.erreur ?? ''}`);
  for (const p of [A, B]) await p.context().close();
}
await jouer('vieille-page-ouvre', [5196, 5195], true); await jouer('page-neuve-ouvre', [5195, 5196], true); await jouer('vieux-salon', [5198, 5198], false); await jouer('vieux-salon-pages-melees', [5198, 5197], false);
await planche(f, `${D}planche-passage.jpg`, 620, 8); await b.close(); for (const x of fils) try { process.kill(-x.pid); } catch { /* déjà fini */ } process.exit(0);

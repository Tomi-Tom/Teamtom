// Ordinateur et tablette : une page à la souris et au clavier, et ce qu'on mesure dessus.
import { ouvrir, planche } from './outils.mjs';
import { texteTeam } from '../../packages/engine/dist/index.js';
export { ouvrir, planche, texteTeam };
export const D = 'teamtom/apres-pc/', URL = process.env.URL_JEU ?? 'http://localhost:5195/';
export const taille = (t) => t.replace('t', '').split('x').map(Number);
// Le mode strict de développement ouvre puis ferme une première ligne : ce n'est pas une panne.
const normal = /closed before the connection/;
export async function pc(b, t, opt = {}) {
  const [width, height] = taille(t), doigt = t.endsWith('t');
  const c = await b.newContext({ viewport: { width, height }, deviceScaleFactor: 1, hasTouch: doigt, isMobile: doigt, ...opt });
  if (!doigt) await c.grantPermissions(['clipboard-read', 'clipboard-write']);
  const p = await c.newPage(); p.err = []; p.nom = t; p.trames = [];
  p.on('pageerror', (e) => p.err.push('EXC ' + e.message));
  p.on('console', (m) => m.type() === 'error' && !normal.test(m.text()) && p.err.push('console ' + m.text()));
  p.on('websocket', (w) => w.on('framereceived', (f) => p.trames.push(String(f.payload))));
  p.but = (n) => p.getByRole('button', { name: n, exact: true });
  p.actif = (s) => p.evaluate((q) => document.activeElement?.matches(q) ?? false, s);
  return p;
}
export const ko = (vrai, quoi) => console.log(vrai ? `OK ${quoi}` : `KO ${quoi}`);
export const mesure = (p) => p.evaluate(() => {
  const cache = (e) => { for (let x = e; x; x = x.parentElement) { const s = getComputedStyle(x); if (s.clipPath === 'inset(50%)' || s.visibility === 'hidden' || s.display === 'none' || +s.opacity < 0.05) return true; } return false; };
  const nom = (e) => (e.ariaLabel || e.innerText || e.id || e.className.baseVal || e.className || e.tagName).toString().replace(/\s+/g, ' ').slice(0, 40);
  const boite = [...document.querySelectorAll('[role=dialog]')].pop() ?? document;
  const r = { petits: [], coupes: [], dehors: [], couverts: [], cibles: [], defile: [] };
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) {
    const n = w.currentNode, e = n.parentElement;
    if (!n.data.trim() || !e || e.closest('script,style') || (e.closest('[aria-hidden=true]') && !e.closest('kbd')) || cache(e)) continue;
    const f = parseFloat(getComputedStyle(e).fontSize); if (f < 15.95) r.petits.push(`${n.data.trim().slice(0, 24)} ${f.toFixed(1)}`);
  }
  for (const e of document.querySelectorAll('.porte-nom,.touche,.a-qui span,h1,h2,.fiche,.marque span,.coffre-fond,.machine,.reprise,.porte-accueil .tole,.etapes li')) {
    if (cache(e) || e.closest('.entrebaillement')) continue; const titre = e.matches('h1,h2'), x = e.matches('.machine') ? 0 : e.scrollWidth - e.clientWidth, y = titre ? 0 : e.scrollHeight - e.clientHeight;
    if (e.clientWidth && (x > 3 || y > 3)) r.coupes.push(`${nom(e)} +${x},+${y}`);
  }
  // Une étiquette sur deux lignes ressemble à deux étiquettes.
  for (const e of document.querySelectorAll('.mur .lettres')) if (e.getClientRects().length > 1 && e.textContent.length < 32) r.coupes.push(`étiquette sur ${e.getClientRects().length} lignes : ${nom(e)}`);
  for (const e of document.querySelectorAll('.code-partie .lettres')) if (e.getClientRects().length > 1) r.coupes.push('le code passe à la ligne');
  for (const e of document.querySelectorAll('.ecran,.mur,.feuille:not(.catalogue)')) { if (getComputedStyle(e).overflowY === 'hidden') continue; const y = e.scrollHeight - e.clientHeight; if (y > 1) r.defile.push(`${e.className} ${y}`); }
  const doigt = matchMedia('(pointer: coarse)').matches;
  for (const e of boite.querySelectorAll('button,a,input,summary')) {
    if (cache(e)) continue; const b = e.getBoundingClientRect(); if (b.width < 2) continue;
    // Une feuille qui défile en cache un bout : c'est normal, on ne juge que ce qu'on y voit.
    const boiteVue = e.closest('.feuille')?.getBoundingClientRect(); if (boiteVue && (b.top < boiteVue.top || b.bottom > boiteVue.bottom)) continue;
    if (b.left < -1 || b.right > innerWidth + 1 || b.top < -1 || b.bottom > innerHeight + 1) r.dehors.push(nom(e));
    if (doigt && (b.width < 35.5 || b.height < 35.5)) r.cibles.push(`${nom(e)} ${Math.round(b.width)}x${Math.round(b.height)}`);
    const q = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); if (q && !e.contains(q) && !q.contains(e)) r.couverts.push(`${nom(e)} <- ${nom(q)}`);
  }
  const roue = document.querySelector('.molette')?.getBoundingClientRect(), barre = document.querySelector('.barre')?.getBoundingClientRect();
  if (roue && roue.width && innerWidth >= 1000 && barre && roue.top < barre.bottom - 1) r.coupes.push(`la molette passe sous la barre de ${Math.round(barre.bottom - roue.top)}`);
  if (document.documentElement.scrollWidth > innerWidth) r.dehors.push('la page déborde');
  // L'écran coupe ce qui dépasse sans rien dire : chaque grande pièce doit garder sa marge.
  for (const e of document.querySelectorAll('.porte-accueil,.etapes,.machine,.mur')) { if (cache(e)) continue; const b = e.getBoundingClientRect(); if (b.width && (b.left < 8 || b.right > innerWidth - 8)) r.dehors.push(`${nom(e)} touche le bord (${Math.round(b.left)} à ${Math.round(b.right)} sur ${innerWidth})`); }
  const t = [...document.querySelectorAll('.mur')].map((m) => m.style.getPropertyValue('--taille')).filter(Boolean); if (t.length) r.taille = t;
  return r;
});
export function album(p, prefixe) {
  const f = []; let i = 0;
  const vue = async (n, attente = 450) => {
    await p.waitForTimeout(attente); const x = `${D}${prefixe}-${String(++i).padStart(2, '0')}-${n}.png`; await p.screenshot({ path: x }); f.push(x);
    const m = await mesure(p), t = m.taille; delete m.taille; const l = Object.entries(m).filter(([, v]) => v.length).map(([k, v]) => `${k} : ${[...new Set(v)].join(' | ')}`);
    console.log(`${l.length ? 'KO' : 'OK'} ${prefixe} ${n}${t ? ` (étiquettes ${t.join(' et ')})` : ''}${l.map((x) => '\n    ' + x).join('')}`);
    for (const e of p.err.splice(0)) console.log(`KO ${e}`);
  };
  vue.fichiers = f; return vue;
}

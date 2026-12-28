// L'ordinateur : la scène du casier ouvert. Ce qu'on mesure sur chaque image, sans remplacer l'œil.
import { ouvrir, pc, ko, planche, taille, texteTeam, URL } from './pc-outils.mjs';
export { ouvrir, pc, ko, planche, taille, texteTeam, URL };
export const D = 'teamtom/bureau/';
const mesure = (p) => p.evaluate(() => {
  const cache = (e) => { for (let x = e; x; x = x.parentElement) { const s = getComputedStyle(x); if (s.clipPath === 'inset(50%)' || s.visibility === 'hidden' || s.display === 'none' || +s.opacity < 0.05) return true; } return false; };
  const nom = (e) => (e.ariaLabel || e.innerText || e.value || e.className || e.tagName).toString().replace(/\s+/g, ' ').slice(0, 40);
  const boite = [...document.querySelectorAll('[role=dialog]')].pop() ?? document.body;
  const r = { petits: [], coupes: [], dehors: [], couverts: [], chevauchent: [], defile: [] };
  const w = document.createTreeWalker(boite, NodeFilter.SHOW_TEXT), textes = [];
  while (w.nextNode()) {
    const n = w.currentNode, e = n.parentElement;
    if (!n.data.trim() || !e || e.closest('script,style') || cache(e) || (boite === document.body && e.closest('.b-annonce'))) continue;
    const f = parseFloat(getComputedStyle(e).fontSize), mini = e.closest('.b-dit') ? 17.95 : 15.95;
    if (f < mini) r.petits.push(`${n.data.trim().slice(0, 24)} ${f.toFixed(1)}`);
    const range = document.createRange(); range.selectNodeContents(n); const b = range.getBoundingClientRect();
    if (e.closest('.b-liste')) continue;
    if (b.width > 1) textes.push([e, n.data.trim().slice(0, 28), b]);
    if (b.left < 2 || b.top < 2 || b.right > innerWidth - 2 || b.bottom > innerHeight - 2) if (!e.closest('.defile')) r.dehors.push(`${n.data.trim().slice(0, 24)} (${[b.left, b.top, b.right, b.bottom].map(Math.round)})`);
  }
  // Deux textes l'un sur l'autre : l'idée à juger se pose exprès sur le tas, on ne la compte pas.
  const libre = (e) => e.closest('.b-idee,.b-essai,.b-essais');
  for (let i = 0; i < textes.length; i++) for (let j = i + 1; j < textes.length; j++) {
    const [a, ta, x] = textes[i], [b, tb, y] = textes[j]; if (a.contains(b) || b.contains(a) || libre(a) || libre(b) || a.closest('.defile') || b.closest('.defile')) continue;
    const l = Math.min(x.right, y.right) - Math.max(x.left, y.left), h = Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top);
    if (l > 4 && h > 7) r.chevauchent.push(`« ${ta} » et « ${tb} » ${Math.round(l)}x${Math.round(h)}`);
  }
  for (const e of boite.querySelectorAll('button,p,h1,h2,h3,.b-page,.b-fiche,.b-panneau,.b-touche,.b-autre,.b-ruban,.b-mot,.b-aile,.b-niche')) {
    if (cache(e) || e.closest('.sr')) continue; const x = e.scrollWidth - e.clientWidth, y = e.scrollHeight - e.clientHeight;
    if (e.clientWidth && getComputedStyle(e).display !== 'inline' && ((x > 3 && !e.matches('.b-fiche,.b-niche,.b-mot')) || (y > 5 && !e.matches('h1,h2,h3,p,.b-fiche')))) r.coupes.push(`${nom(e)} +${x},+${y}`);
  }
  for (const e of boite.querySelectorAll('.defile')) r.defile.push(`${e.className} ${e.scrollHeight - e.clientHeight}`);
  for (const e of boite.querySelectorAll('button,a,input')) {
    if (cache(e) || e.closest('.b-liste,.defile')) continue; const b = e.getBoundingClientRect(); if (b.width < 2) continue;
    const q = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); if (q && !e.contains(q) && !q.contains(e) && !q.closest('.b-idee')) r.couverts.push(`${nom(e)} <- ${nom(q)}`);
  }
  if (document.documentElement.scrollWidth > innerWidth || document.documentElement.scrollHeight > innerHeight) r.dehors.push('la page déborde');
  r.taille = [...document.querySelectorAll('.b-tas')].map((m) => m.style.getPropertyValue('--t')).filter(Boolean);
  return r;
});
export function album(p, prefixe) {
  const f = []; let i = 0;
  const vue = async (n, attente = 500) => {
    await p.waitForTimeout(attente); const x = `${D}${prefixe}-${String(++i).padStart(2, '0')}-${n}.png`; await p.screenshot({ path: x }); f.push(x);
    const m = await mesure(p), t = m.taille; delete m.taille; const l = Object.entries(m).filter(([, v]) => v.length).map(([k, v]) => `${k} : ${[...new Set(v)].slice(0, 8).join(' | ')}`);
    console.log(`${l.length ? 'KO' : 'OK'} ${prefixe} ${n}${t.length ? ` (étiquettes ${t.join(' ')})` : ''}${l.map((y) => '\n    ' + y).join('')}`);
    for (const e of p.err.splice(0)) console.log(`KO ${e}`);
  };
  vue.fichiers = f; return vue;
}
/** Une partie fabriquée, montrée telle quelle sur l'écran partagé. */
export async function montrer(p, partie, attente = 900) {
  await p.evaluate((s) => { localStorage.setItem('teamtom.partie', s); sessionStorage.setItem('teamtom.ecran', '"local"'); }, JSON.stringify({ v: 1, partie }));
  await p.reload(); await p.waitForTimeout(partie.phase === 'fini' ? 2300 : attente);
}

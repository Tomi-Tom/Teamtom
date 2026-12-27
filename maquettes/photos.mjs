// Photographie chaque maquette en 1440x900 et signale ce qui est trop petit ou déborde.
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
import sharp from 'sharp';

const base = new URL('.', import.meta.url).href;
mkdirSync('photos', { recursive: true });
const vues = ['A', 'B', 'C'].flatMap((d) => [
  [`${d}-table`, `${d}-table.html?n=7`],
  [`${d}-table-2-etiquettes`, `${d}-table.html?n=2`],
  [`${d}-table-15-etiquettes`, `${d}-table.html?n=15`],
  [`${d}-choix-de-team`, `${d}-choix.html`],
  [`${d}-accueil`, `${d}-accueil.html`],
]);
const nav = await chromium.launch({ channel: 'chrome', args: ['--mute-audio', '--allow-file-access-from-files'] });
const page = await nav.newPage({ viewport: { width: 1440, height: 900 } });
for (const [nom, adresse] of vues) {
  await page.goto(base + adresse);
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => window.pret);
  await page.waitForTimeout(150);
  await page.screenshot({ path: `photos/${nom}.png` });
  const soucis = await page.evaluate(() => {
    const r = [];
    for (const e of document.querySelectorAll('body *')) {
      const propre = [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim());
      if (!propre && e.tagName !== 'INPUT') continue;
      const t = parseFloat(getComputedStyle(e).fontSize);
      const b = e.getBoundingClientRect();
      const quoi = e.textContent.trim().slice(0, 30);
      if (t < 16) r.push(`petit ${t}px « ${quoi} »`);
      if (b.width && (b.left < 0 || b.top < 0 || b.right > 1440 || b.bottom > 900)) r.push(`hors écran « ${quoi} » ${[b.left, b.top, b.right, b.bottom].map(Math.round)}`);
      if (e.clientWidth > 1 && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') r.push(`déborde « ${quoi} »`);
    }
    for (const z of document.querySelectorAll('[data-tas]')) if (z.scrollHeight > z.clientHeight + 1) r.push(`tas trop plein ${z.className} ${z.scrollHeight}/${z.clientHeight}`);
    return [...new Set(r)];
  });
  console.log(nom, soucis.length ? '\n  ' + soucis.join('\n  ') : 'rien à signaler');
}
await nav.close();
const l = 960, h = 600, g = 24;
async function planche(nom, colonnes) {
  const cases = ['A', 'B', 'C'].flatMap((d, i) => colonnes.map((q, j) => ({ f: `photos/${d}-${q}.png`, left: g + j * (l + g), top: g + i * (h + g) })));
  await sharp({ create: { width: colonnes.length * (l + g) + g, height: 3 * (h + g) + g, channels: 3, background: '#e6e8ea' } })
    .composite(await Promise.all(cases.map(async (c) => ({ input: await sharp(c.f).resize(l, h).toBuffer(), left: c.left, top: c.top }))))
    .jpeg({ quality: 90 })
    .toFile(`photos/${nom}.jpg`);
}
await planche('planche', ['table', 'accueil']);
await planche('planche-autres-etats', ['table-2-etiquettes', 'table-15-etiquettes', 'choix-de-team']);

// Du calcul (PNG) à la page (AVIF) : une image pour les écrans courants, une pour les grands.
import { readdirSync } from 'node:fs';
import sharp from 'sharp';
const [de, vers] = process.argv.slice(2);
for (const f of readdirSync(de).filter((x) => x.endsWith('.png'))) {
  const nom = f.slice(0, -4);
  for (const [suite, large] of [['', 2160], ['-grand', 3456]]) {
    const r = await sharp(`${de}/${f}`).resize({ width: large }).avif({ quality: 74, effort: 6 }).toFile(`${vers}/${nom}${suite}.avif`);
    console.log(`${nom}${suite} : ${r.width}x${r.height}, ${Math.round(r.size / 1024)} Ko`);
  }
}

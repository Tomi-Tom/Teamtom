// Une partie en ligne entière, à deux contextes, au doigt.
import { ouvrir, tel, mesure, dire, planche } from './outils.mjs';
const T = { a:[390,844], b:[390,664], c:[360,640], d:[320,568], e:[844,390], f:[1280,800] };
const D = 'teamtom/apres/', URL = 'http://localhost:5195/';
const [ka, kb] = (process.argv[2] ?? 'a,b').split(',');
const b = await ouvrir(); const f = []; let i = 0;
const ouvre = (k) => tel(b, T[k], k === 'f' ? { isMobile: false, deviceScaleFactor: 1 } : {});
const A = await ouvre(ka), B = await ouvre(kb);
const but = (p, n) => p.getByRole('button', { name: n, exact: true });
const vue = async (p, n) => { await p.waitForTimeout(400); const x = `${D}net-${ka}${kb}-${String(++i).padStart(2, '0')}-${n}.png`; await p.screenshot({ path: x }); f.push(x); dire(`${p === A ? 'Léa' : 'Tom'} ${n}`, await mesure(p), p.err); p.err.length = 0; };
const ecris = async (p, sel, t) => { await p.tape(sel); await p.keyboard.insertText(t); };
await A.goto(URL); await A.waitForTimeout(500); await A.tape('.casier-choix.camp-1'); await vue(A, 'seuil');
await ecris(A, '.champ-nom input', 'Léa'); await A.tape(but(A, 'Ouvrir une partie')); await A.locator('.code-partie').waitFor(); await vue(A, 'attente');
const code = (await A.locator('.code-partie').innerText()).trim();
await B.goto(`${URL}?salon=${code}`); await vue(B, 'invite'); await ecris(B, '.champ-nom input', 'Tom'); await B.tape(but(B, 'Rejoindre'));
for (const p of [A, B]) { await p.locator('.prise-porte').waitFor(); const r = await p.locator('.prise-porte').boundingBox(); await p.t('touchStart', [[r.x + 90, r.y + 90]]); await p.waitForTimeout(350); await p.t('touchEnd', []); await p.tape(but(p, 'C’est retenu')); await p.waitForTimeout(200); if (p === A) await vue(A, 'prepa-attend'); }
const teams = {}; await A.locator('.machine').waitFor();
let actif = (await A.locator('.machine').getAttribute('class')).includes('attend') ? B : A;
const autre = (p) => (p === A ? B : A);
const noms = ['Dark Vador', 'Shrek', 'Mickey', 'Hermione', 'Obélix', 'Pikachu', 'Haddock', 'Mario', 'Batman'];
let n = 0;
const tour = async (regle, juste, photo) => {
  const j = autre(actif);
  await ecris(actif, '#saisie', noms[n]); await actif.tape(but(actif, 'Imprimer')); await j.getByTestId('a-juger').waitFor();
  if (photo) { await vue(actif, 'attend-verdict'); await vue(j, 'juge'); }
  const r = await j.getByTestId('a-juger').boundingBox(); const s = n % 2 ? 1 : -1; const x = r.x + r.width / 2, y = r.y + r.height / 2; await j.glisse([[x, y], [x + s * 125, y]], 160); n++;
  if (n > 4) { await actif.locator('.saisie.regle').waitFor(); if (photo) await vue(j, 'attend-regle');
    if (regle) { await ecris(actif, '#saisie', regle); await actif.tape(but(actif, 'Tenter')); await but(j, 'Oui, trouvé').waitFor(); if (photo) await vue(j, 'valide'); await j.tape(but(j, juste ? 'Oui, trouvé' : 'Non, raté')); }
    else await actif.tape(but(actif, 'Je passe')); }
  await actif.waitForTimeout(1300); actif = j;
};
for (let k = 0; k < 4; k++) await tour();
await tour('ont une cape', false, true); await vue(actif, 'essai-rate');
// Correction de sa propre porte, vue des deux côtés ; la porte d'en face ne se touche pas.
const cor = autre(actif); await cor.waitForTimeout(200); if (await cor.locator('.casier.camp-' + (cor === A ? 1 : 0) + ' button.etiquette').count()) console.log('KO porte adverse modifiable');
if (await cor.locator('.casier.devant.camp-' + (cor === A ? 0 : 1)).count() === 0 && await cor.locator('.casier:not(.devant) .vers-porte').isVisible()) { const r = await cor.locator('.casier:not(.devant)').boundingBox(); const w = cor.viewportSize().width; await cor.doigt(r.x < 0 ? 8 : w - 8, r.y + 60); await cor.waitForTimeout(700); }
await cor.tape(cor.locator('button.etiquette')); await cor.tape(cor.locator('.feuille .touche')); await actif.waitForTimeout(400);
console.log('correction vue en face :', await actif.locator('.corrigee').count() === 1, '| chez soi :', await cor.locator('.corrigee').count() === 1);
// Coupure et reprise.
await B.context().setOffline(true); await B.reload().catch(() => {}); await vue(A, 'absent');
await B.context().setOffline(false); await B.goto(URL); await B.locator('.machine').waitFor(); await A.waitForTimeout(500); console.log('reprise :', await A.locator('.bandeau').count() === 0); await vue(B, 'repris');
await tour(null); await tour('ont une moustache', true); if (await A.locator('.machine').count()) { await vue(actif, 'derniere-chance'); await tour(null); }
await A.locator('.fin').waitFor(); await A.waitForTimeout(1400); await vue(A, 'fin'); await vue(B, 'fin');
await A.tape(but(A, 'Rejouer')); await B.locator('.prise-porte').waitFor(); await vue(B, 'manche2');
await B.tape(but(B, 'Quitter la partie')); await A.locator('.code-partie').waitFor(); await vue(A, 'seul'); await vue(B, 'parti');
await planche(f, `${D}planche-net-${ka}${kb}.jpg`, 620, 9); await b.close();

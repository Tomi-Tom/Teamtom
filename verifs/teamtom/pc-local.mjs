// À deux devant le même écran, une partie entière. `souris` ou `clavier`.
import { ouvrir, pc, album, ko, planche, texteTeam, D, URL } from './pc-outils.mjs';
const [t = '1440x900', main = 'souris'] = process.argv.slice(2); const clavier = main === 'clavier', doigt = t.endsWith('t');
const b = await ouvrir(), p = await pc(b, t), vue = album(p, `local-${t}-${main}`), k = p.keyboard;
const partie = () => p.evaluate(() => JSON.parse(localStorage.getItem('teamtom.partie')).partie);
const cache = async (ou) => { const q = await partie(), corps = await p.evaluate(() => document.body.textContent); ko(q.joueurs.every((j) => !corps.includes(texteTeam(j.team))), `secret fermé, ${ou}`); };
const tab = async (sel) => { for (let i = 0; i < 40; i++) { if (await p.actif(sel)) return; await k.press('Tab'); } throw Error('Tab n’atteint pas ' + sel); };
const clic = (l) => (doigt ? l.tap() : l.click());
await p.goto(URL); await vue('accueil', 1700);
if (clavier) { await tab('.porte-accueil.camp-0 input'); await k.type('Léa'); await k.press('Tab'); await k.type('Tom'); await k.press('Enter'); }
else { const c = p.locator('.porte-accueil.camp-0 input'); await clic(p.but('Distribuer les teams')); await vue('sans-prenom'); await c.nth(0).fill('Léa'); await c.nth(1).fill('Tom'); await clic(p.but('Distribuer les teams')); }
for (const n of ['lea', 'tom']) {
  if (n === 'lea') { await vue('prepa'); await cache('avant d’ouvrir'); } else await p.waitForTimeout(500);
  const r = await p.locator('.prise-porte').boundingBox();
  if (clavier) await k.down('t'); else if (doigt) await p.locator('.prise-porte').dispatchEvent('pointerdown', { button: 0, isPrimary: true, pointerId: 1 }); else { await p.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await p.mouse.down(); }
  await vue('prepa-' + n, 600); ko(await p.locator('.fiche').count() === 1, 'la porte tenue montre la fiche');
  if (clavier) await k.up('t'); else if (doigt) await p.evaluate(() => window.dispatchEvent(new Event('pointerup'))); else await p.mouse.up();
  await p.waitForTimeout(200); await cache('porte lâchée');
  if (clavier) await k.press('Enter'); else await clic(p.but('C’est retenu'));
}
await vue('table', 900); await cache('sur la table');
const noms = ['Tintin', 'Dark Vador', 'Shrek', 'Hermione Granger', 'Obélix', 'Pikachu', 'Le Capitaine Haddock', 'Mario', 'Batman', 'Fifi Brindacier', 'Gandalf', 'Homer Simpson', 'Lara Croft', 'Merlin', 'Zorro'];
let n = 0;
const ecrit = async (texte, bouton) => {
  await p.locator('#saisie').waitFor(); await p.waitForTimeout(150);
  if (!doigt) ko(await p.actif('#saisie'), `le curseur est dans le champ (${texte})`);
  if (doigt) await clic(p.locator('#saisie'));
  await k.type(texte); if (clavier) await k.press('Enter'); else await clic(p.but(bouton));
};
const repond = async (touche, bouton) => { await p.waitForTimeout(520); if (clavier) await k.press(touche); else await clic(p.but(bouton)); };
const propose = async () => { await ecrit(noms[n++], 'Imprimer'); await p.getByTestId('a-juger').waitFor(); };
const juge = (dedans) => repond(dedans ? 'ArrowRight' : 'ArrowLeft', dedans ? 'Dedans' : 'Dehors');
// Écrire ne déclenche rien, même T et les flèches.
if (!doigt) { await k.type('Tt'); await k.press('ArrowLeft'); await k.press('ArrowRight'); ko((await partie()).phase === 'proposer' && (await p.locator('#saisie').inputValue()) === 'Tt', 'T et flèches dans le champ n’écrivent que du texte'); for (let i = 0; i < 2; i++) await k.press('Backspace'); }
if (doigt) { // Le clavier d'une tablette réduit la page : la composition ne doit pas changer sous les doigts.
  const { width, height } = p.viewportSize(); await clic(p.locator('#saisie')); await p.setViewportSize({ width, height: Math.round(height * 0.52) }); await vue('clavier-ouvert', 700);
  ko(await p.evaluate(() => document.documentElement.classList.contains('grand')) && await p.actif('#saisie'), 'clavier ouvert, même composition et même champ'); await p.setViewportSize({ width, height }); await p.waitForTimeout(500);
}
await propose(); await vue('juger');
if (clavier) { await k.down('t'); await vue('revoir'); ko(await p.locator('.fiche').count() === 1, 'T tenue montre la fiche'); await k.up('t'); await p.waitForTimeout(150); await cache('T lâchée'); await juge(true); }
else if (!doigt) { const r = await p.locator('.coffre-prise').boundingBox(); await p.mouse.move(r.x + r.width / 2, r.y + 30); await p.mouse.down(); await vue('revoir'); await p.mouse.up(); await p.waitForTimeout(150); await cache('coffre lâché');
  const e = await p.getByTestId('a-juger').boundingBox(); const x = e.x + e.width / 2, y = e.y + e.height / 2; await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + 60, y, { steps: 4 }); await p.mouse.move(x + 150, y, { steps: 6 }); await vue('glisse', 80); await p.mouse.up(); }
else await juge(true);
await vue('collee', 500);
await propose(); await repond('ArrowDown', 'Je ne connais pas'); await vue('inconnu');
for (let i = 0; i < 3; i++) { await propose(); await juge(i === 1); await p.waitForTimeout(400); }
const tour = async (regle, juste, photo) => {
  await propose(); await juge(n % 3 === 0); await p.locator('.saisie.regle').waitFor(); if (photo) await vue('deviner', 600);
  if (!regle) { if (clavier) { await p.waitForTimeout(200); await k.press('Tab'); await k.press('Tab'); await k.press('Enter'); } else await clic(p.but('Je passe')); return; }
  await ecrit(regle, 'Tenter'); await p.locator('.face-a-face').waitFor(); if (photo) await vue('valider'); await repond(juste ? 'ArrowRight' : 'ArrowLeft', juste ? 'Oui, trouvé' : 'Non, raté');
};
await tour('qui portent un chapeau ridicule', false, true); await vue('rate', 700);
await tour(null); await tour('sont verts ou presque', false); await tour(null); await vue('tour5', 5000);
if (!clavier) { const e = p.locator('button.etiquette').first(); if (!doigt) { await e.hover(); await vue('survol'); } await clic(e); await vue('corriger'); await clic(p.locator('.feuille .touche').first()); await vue('corrigee'); }
await clic(p.locator('.bouton-menu')); await vue('menu'); if (doigt) await clic(p.but('Continuer')); else await k.press('Escape'); await p.waitForTimeout(300); ko(await p.locator('.feuille').count() === 0, 'Échap ferme la feuille'); if (!doigt) ko(await p.actif('#saisie'), 'le curseur revient au champ');
await tour('ont une cape', true); await vue('derniere-chance', 900); await tour('ont un sabre', false);
await vue('fin', 2600); if (clavier) await k.press('Enter'); else await clic(p.but('Rejouer')); await vue('manche2'); await cache('nouvelle manche');
await planche(vue.fichiers, `${D}planche-local-${t}-${main}.jpg`, 450, 4); await b.close();

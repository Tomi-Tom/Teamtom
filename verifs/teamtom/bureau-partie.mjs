// À deux devant le même ordinateur, une partie entière : `bureau-partie.mjs 1440x900 souris|clavier [reduit]`.
import { ouvrir, pc, album, ko, planche, texteTeam, D, URL } from './bureau-outils.mjs';
const [t = '1440x900', main = 'souris', reduit] = process.argv.slice(2); const clavier = main === 'clavier';
const b = await ouvrir(), p = await pc(b, t, reduit ? { reducedMotion: 'reduce' } : {}), vue = album(p, `partie-${t}-${main}`), k = p.keyboard;
const partie = () => p.evaluate(() => JSON.parse(localStorage.getItem('teamtom.partie')).partie);
const cache = async (ou) => { const q = await partie(), corps = await p.evaluate(() => document.body.textContent.replace(/\u00a0/g, ' ')); ko(q.joueurs.every((j) => !corps.includes(texteTeam(j.team))), `secret fermé, ${ou}`); };
const tab = async (sel) => { for (let i = 0; i < 40; i++) { if (await p.actif(sel)) return; await k.press('Tab'); } throw Error('Tab n’atteint pas ' + sel); };
await p.goto(URL); await vue('accueil', 1700); const champs = p.locator('.b-depart .b-champ');
if (clavier) { await tab('.b-depart .b-champ'); await k.type('Léa'); await k.press('Tab'); await k.type('Tom'); await k.press('Enter'); } else { await champs.nth(0).fill('Léa'); await champs.nth(1).fill('Tom'); await p.but('Distribuer les teams').click(); }
for (const n of ['lea', 'tom']) {
  await p.waitForTimeout(600); await cache('casier fermé'); const r = await p.locator('.prise-porte').boundingBox();
  if (clavier) await k.down('t'); else { await p.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await p.mouse.down(); }
  await vue('prepa-' + n); const q = await partie(), corps = await p.evaluate(() => document.body.textContent.replace(/\u00a0/g, ' ')), c = n === 'lea' ? 0 : 1; ko(corps.includes(texteTeam(q.joueurs[c].team)) && !corps.includes(texteTeam(q.joueurs[1 - c].team)), 'tenir montre sa team, pas l’autre');
  if (clavier) await k.up('t'); else await p.mouse.up(); await p.waitForTimeout(150); await cache('casier lâché');
  if (clavier) await k.press('Enter'); else await p.but('C’est retenu').click();
}
await vue('table', 900); await cache('sur la table');
const noms = ['Tintin', 'Dark Vador', 'Shrek', 'Hermione Granger', 'Obélix', 'Pikachu', 'Le Capitaine Haddock', 'Mario', 'Batman', 'Fifi Brindacier', 'Gandalf', 'Homer Simpson', 'Lara Croft', 'Merlin', 'Zorro']; let n = 0;
const ecrit = async (texte, bouton) => { await p.locator('#saisie').waitFor(); await p.waitForTimeout(200); ko(await p.actif('#saisie'), `le curseur est dans la fente (${texte})`); await k.type(texte); if (clavier) await k.press('Enter'); else await p.but(bouton).click(); };
const repond = async (touche, bouton) => { await p.waitForTimeout(520); if (clavier) await k.press(touche); else await p.but(bouton).click(); };
const propose = async () => { await ecrit(noms[n++], 'Imprimer'); await p.getByTestId('a-juger').waitFor(); };
const juge = (d) => repond(d ? 'ArrowRight' : 'ArrowLeft', d ? 'Dedans' : 'Dehors');
await k.type('Tt'); await k.press('ArrowLeft'); ko((await partie()).phase === 'proposer' && (await p.locator('#saisie').inputValue()) === 'Tt', 'écrire ne déclenche rien'); await p.locator('#saisie').fill('');
await propose(); await vue('juger');
if (clavier) { await k.down('t'); await vue('revoir'); await k.up('t'); await p.waitForTimeout(150); await cache('T lâchée'); await juge(true); }
else { const r = await p.locator('.b-prise').boundingBox(); await p.mouse.move(r.x + r.width / 2, r.y + 60); await p.mouse.down(); await vue('revoir'); await p.mouse.up(); await p.waitForTimeout(150); await cache('fiche lâchée');
  const e = await p.getByTestId('a-juger').boundingBox(), x = e.x + e.width / 2, y = e.y + e.height / 2; await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + 60, y, { steps: 4 }); await p.mouse.move(x + 150, y, { steps: 6 }); await vue('glisse', 80); await p.mouse.up(); }
await vue('collee', 300); ko((await partie()).joueurs.flatMap((j) => j.porte)[0].verdict === 'dedans', 'dedans');
await propose(); await repond('ArrowDown', 'Je ne connais pas'); await vue('inconnu'); for (let i = 0; i < 3; i++) { await propose(); await juge(i === 1); await p.waitForTimeout(300); }
const tour = async (regle, juste, photo) => { await propose(); await juge(n % 3 === 0); await p.locator('.b-saisie.regle').waitFor(); if (photo) await vue('deviner');
  if (!regle) { if (clavier) { await tab('.b-gestes .b-plaque'); await k.press('Enter'); } else await p.but('Je passe').click(); return; }
  await ecrit(regle, 'Tenter'); await p.locator('.b-idee').waitFor(); if (photo) await vue('valider'); await repond(juste ? 'ArrowRight' : 'ArrowLeft', juste ? 'Oui, trouvé' : 'Non, raté'); };
await tour('qui portent un chapeau ridicule', false, true); await vue('rate'); await tour(null); await tour('sont verts ou presque', false); await tour(null); await vue('tour5', 1500);
await p.but('Menu').click(); await vue('pause'); await k.press('Escape'); await p.waitForTimeout(300); ko(await p.locator('[role=dialog]').count() === 0 && await p.actif('#saisie'), 'Échap ferme, le curseur revient');
await tour('ont une cape', true); await vue('derniere-chance', 900); await tour('ont un sabre', false); await vue('fin', 2600);
if (clavier) await k.press('Enter'); else await p.but('Rejouer').click(); await vue('manche2'); await cache('nouvelle manche');
await planche(vue.fichiers, `${D}planche-partie-${t}-${main}.jpg`, 450, 4); await b.close();

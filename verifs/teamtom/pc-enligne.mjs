// Chacun son écran, une partie entière. Deux tailles ; « t » à la fin : au doigt. En dessous de 700 px, c'est un téléphone.
import { ouvrir, pc, album, ko, planche, texteTeam, taille, D, URL } from './pc-outils.mjs';
const [ta = '1440x900', tb = '1366x768', main = 'souris'] = process.argv.slice(2); const clavier = main === 'clavier';
const b = await ouvrir(), A = await pc(b, ta), B = await pc(b, tb, taille(tb)[0] < 700 ? { deviceScaleFactor: 2 } : {}); const tel = (p) => taille(p.nom)[0] < 700;
const va = album(A, `net-${ta}-${tb}-lea`), vb = album(B, `net-${ta}-${tb}-tom`); A.vue = va; B.vue = vb;
const autre = (p) => (p === A ? B : A);
const clic = (p, l) => (p.nom.endsWith('t') ? l.tap() : l.click());
const vues = (p) => p.trames.map((x) => { try { return JSON.parse(x); } catch { return null; } }).filter((m) => m?.t === 'etat' && m.vue.partie).map((m) => m.vue);
const secret = async (ou) => { for (const p of [A, B]) { const v = vues(p), der = v.at(-1), sienne = vues(autre(p)).at(-1).partie.joueurs[1 - der.moi].team, corps = await p.evaluate(() => document.body.textContent);
  ko(v.filter((x) => x.partie.phase !== 'fini').every((x) => x.partie.joueurs[1 - x.moi].team === null) && !corps.includes(texteTeam(sienne)), `${p === A ? 'Léa' : 'Tom'} ne reçoit ni ne voit la team d’en face, ${ou}`); } };
await A.goto(URL); await A.waitForTimeout(900);
const f = A.locator('.porte-accueil.camp-1'); await clic(A, f.getByRole('button', { name: 'Rejoindre' })); await va('sans-prenom');
await f.locator('input').first().fill('Léa'); if (clavier) await A.keyboard.press('Enter'); else await clic(A, A.but('Ouvrir une partie'));
await A.locator('.code-partie').waitFor(); await va('attente'); const code = (await A.locator('.code-partie').innerText()).trim();
if (!A.nom.endsWith('t')) { await A.but('Copier le lien').click(); await va('lien-copie'); ko((await A.evaluate(() => navigator.clipboard.readText())).endsWith(`?salon=${code}`), 'le lien est copié'); await A.but('Copier le code').click(); ko(await A.evaluate(() => navigator.clipboard.readText()) === code, 'le code est copié'); }
if (tel(B)) { await B.goto(`${URL}?salon=${code}`); await B.locator('.champ-nom input').fill('Tom'); await clic(B, B.but('Rejoindre')); }
else { await B.goto(`${URL}?salon=${code}`); await vb('invite', 900); await B.goto(URL); await B.evaluate(() => sessionStorage.clear()); await B.goto(URL); const g = B.locator('.porte-accueil.camp-1 input'); await g.nth(0).fill('Tom'); await g.nth(1).fill(code.toLowerCase()); await vb('code-tape'); await B.keyboard.press('Enter'); }
for (const p of [A, B]) {
  await p.locator('.prise-porte').waitFor(); await p.waitForTimeout(600); if (p === A) await p.vue('prepa');
  if (tel(p)) { await p.locator('.prise-porte').dispatchEvent('pointerdown', { button: 0, isPrimary: true, pointerId: 1 }); await p.waitForTimeout(200); await p.evaluate(() => window.dispatchEvent(new Event('pointerup'))); } else if (clavier) await p.keyboard.press('t'); else await clic(p, p.locator('.prise-porte'));
  if (!tel(p)) await p.vue('prepa-ouverte', 600); if (clavier && !tel(p)) await p.keyboard.press('Enter'); else await clic(p, p.but('C’est retenu')); await p.waitForTimeout(300); if (p === A) await p.vue('prepa-attend');
}
await A.locator('.machine').waitFor(); await A.waitForTimeout(700); await secret('au début'); await A.vue('table'); await B.vue('table');
let actif = vues(A).at(-1).partie.actif === vues(A).at(-1).moi ? A : B, n = 0;
const noms = ['Tintin', 'Dark Vador', 'Shrek', 'Hermione Granger', 'Obélix', 'Pikachu', 'Le Capitaine Haddock', 'Mario', 'Batman', 'Gandalf', 'Merlin', 'Zorro'];
const kb = (p) => clavier && !tel(p);
const ecrit = async (p, texte, bouton) => { await p.locator('.machine:not(.attend) #saisie').waitFor(); await p.waitForTimeout(200); if (!p.nom.endsWith('t')) { ko(await p.actif('#saisie'), `curseur dans le champ (${texte})`); await p.keyboard.type(texte); } else await p.locator('#saisie').fill(texte); if (kb(p)) await p.keyboard.press('Enter'); else await clic(p, p.but(bouton)); };
const repond = async (p, touche, bouton) => { await p.but(bouton).waitFor(); await p.waitForTimeout(550); if (kb(p)) await p.keyboard.press(touche); else await clic(p, p.but(bouton)); };
const tour = async (regle, juste, photo) => {
  const j = autre(actif); await ecrit(actif, noms[n++], 'Imprimer'); await j.getByTestId('a-juger').waitFor(); if (photo) { await actif.vue('attend-verdict'); await j.vue('juge'); }
  await repond(j, n % 2 ? 'ArrowRight' : 'ArrowLeft', n % 2 ? 'Dedans' : 'Dehors');
  if (n > 4) { await actif.locator('.saisie.regle').waitFor(); if (photo) await actif.vue('devine'); if (regle) { await ecrit(actif, regle, 'Tenter'); await j.but('Oui, trouvé').waitFor(); if (photo) await j.vue('valide'); await repond(j, juste ? 'ArrowRight' : 'ArrowLeft', juste ? 'Oui, trouvé' : 'Non, raté'); } else await clic(actif, actif.but('Je passe')); }
  await actif.waitForTimeout(400); actif = j;
};
await tour(null, false, true); for (let i = 0; i < 3; i++) await tour();
await tour('portent une couronne', false, true); await A.vue('essai-rate'); await B.vue('essai-rate');
await secret('au milieu');
// Cacher sa fiche, puis la remontrer.
if (!tel(A)) { await clic(A, A.locator('.coffre-bouton')); await A.vue('fiche-cachee'); ko(await A.locator('.fiche').count() === 0, 'ma fiche se cache'); await clic(A, A.locator('.coffre-bouton')); ko(await A.locator('.fiche').count() === 1, 'ma fiche revient'); }
ko(await A.locator('.a-droite button.etiquette').count() === 0 || tel(A), 'la porte d’en face ne se corrige pas');
await clic(A, A.locator('button.etiquette').first()); await clic(A, A.locator('.feuille .touche').first()); await B.locator('.corrigee').waitFor(); ko(true, 'la correction se voit en face');
await B.context().setOffline(true); await B.reload().catch(() => {}); await A.locator('.bandeau').waitFor({ timeout: 20000 }); await A.vue('absent'); B.err.length = 0; await B.context().setOffline(false); await B.goto(URL); await B.locator('.machine').waitFor(); await A.locator('.bandeau').waitFor({ state: 'detached' }); ko(true, 'coupure puis reprise'); B.err.length = 0;
// La trame de fin d'un ancien fil ne doit pas masquer l'état : on relit qui joue.
await B.waitForTimeout(400); { const v = vues(B).at(-1); actif = v.partie.actif === v.moi ? B : A; }
await tour('ont une moustache', true); if (await A.locator('.machine').count()) { await actif.vue('derniere-chance'); await tour('ont un sabre', true); }
await A.locator('.fin').waitFor(); await A.vue('fin', 2600); await B.vue('fin', 300);
if (kb(A)) await A.keyboard.press('Enter'); else await clic(A, A.but('Rejouer')); await B.locator('.prise-porte').waitFor(); await A.waitForTimeout(500); await secret('nouvelle manche');
await planche([...va.fichiers, ...vb.fichiers], `${D}planche-net-${ta}-${tb}.jpg`, 420, 4); await b.close();

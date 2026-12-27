import { ouvrir, tel, mesure, dire, planche } from './outils.mjs';
const T = { a:[390,844], b:[390,664], c:[360,640], d:[320,568], e:[844,390], f:[1280,800] };
const D = 'teamtom/apres/', URL = 'http://localhost:5195/';
const choix = process.argv[2] ? process.argv[2].split(',') : ['b'];
const b = await ouvrir();
for (const k of choix) {
  const pc = k === 'f';
  const p = await tel(b, T[k], pc ? { isMobile: false, hasTouch: true, deviceScaleFactor: 1 } : {});
  let i = 0; const f = [];
  const vue = async (n, attente = 350) => { await p.waitForTimeout(attente); const x = `${D}${k}-${String(++i).padStart(2, '0')}-${n}.png`; await p.screenshot({ path: x }); f.push(x); dire(`${k} ${n}`, await mesure(p), p.err); p.err.length = 0; };
  const but = (n) => p.getByRole('button', { name: n, exact: true });
  const ecris = async (sel, t) => { await p.tape(sel); await p.keyboard.insertText(t); };
  const tenir = async (l, n) => { const r = await l.boundingBox(); await p.t('touchStart', [[r.x + r.width / 2, r.y + r.height / 2]]); await vue(n, 500); await p.t('touchEnd', []); await p.waitForTimeout(120); if (await p.locator('.papier-team').count()) throw Error('secret encore là'); };
  await p.goto(URL); await vue('accueil', 900);
  await p.tape(but('Les règles, en vitesse')); await vue('regles'); await p.goBack(); await p.waitForTimeout(200);
  if (await p.locator('.feuille').count()) console.log('KO retour ne ferme pas la feuille');
  await p.tape(p.locator('.casier-choix.camp-0')); await vue('prenoms');
  await ecris('.casier-nom.camp-0 input', 'Léa'); await ecris('.casier-nom.camp-1 input', 'Tom');
  await p.tape(but('Distribuer les teams')); await vue('prepa');
  for (const n of ['prepa-lea', 'prepa-tom']) { await tenir(p.locator('.prise-porte'), n); await p.tape(but('C’est retenu')); await p.waitForTimeout(300); }
  await vue('table');
  const noms = ['Dark Vador', 'Shrek', 'Mickey', 'Hermione Granger', 'Obélix', 'Pikachu', 'Le Capitaine Haddock', 'Mario', 'Batman', 'Fifi Brindacier', 'Gandalf', 'Homer Simpson', 'Lara Croft', 'Le Schtroumpf grognon'];
  let n = 0;
  const glisse = async (sens, photo) => { const r = await p.getByTestId('a-juger').boundingBox(); const x = r.x + r.width / 2, y = r.y + r.height / 2; await p.glisse([[x, y], [x + sens * 125, y + 4]], 200, false); if (photo) await vue(photo, 60); await p.t('touchEnd', []); };
  const propose = async () => { await ecris('#saisie', noms[n]); await p.tape(but('Imprimer')); await p.getByTestId('a-juger').waitFor(); };
  await ecris('#saisie', noms[0]); await vue('saisie');
  await p.tape(but('Imprimer')); await vue('juger');
  await glisse(0.3); await p.waitForTimeout(400); if (!(await p.getByTestId('a-juger').count())) console.log('KO petit geste a jugé');
  await tenir(p.locator('.revoir'), 'revoir');
  await glisse(-1, 'geste-dehors'); n++; await vue('collee', 420); await p.waitForTimeout(1200);
  await propose(); await glisse(1, 'geste-dedans'); n++; await p.waitForTimeout(1500);
  for (; n < 4; n++) { await propose(); await p.tape(but(n % 2 ? 'Dedans' : 'Dehors')); await p.waitForTimeout(1300); }
  await vue('tour3');
  await propose(); await p.tape(but('Je ne connais pas')); await vue('inconnu'); n++;
  const tour = async (regle, juste, photo) => {
    await propose(); await p.tape(but(n % 3 ? 'Dehors' : 'Dedans')); n++; await p.locator('.saisie.regle').waitFor(); if (photo) await vue('deviner', 700);
    if (!regle) return p.tape(but('Je passe'));
    await ecris('#saisie', regle); await p.tape(but('Tenter')); if (photo) { await vue('valider'); await tenir(p.locator('.revoir'), 'valider-revoir'); }
    await p.tape(but(juste ? 'Oui, trouvé' : 'Non, raté'));
  };
  await tour('qui portent un chapeau ridicule', false, true); await vue('rate', 500); await p.waitForTimeout(900);
  await tour(null); await p.waitForTimeout(1200);
  await tour('sont verts ou presque', false); await p.waitForTimeout(1200); await tour(null); await p.waitForTimeout(1200);
  await p.tape(p.locator('.casier.devant .etiquette').first()); await vue('corriger'); await p.tape(p.locator('.feuille .touche').first()); await vue('corrigee', 300);
  await p.reload(); await vue('recharge', 700);
  if (!pc && k !== 'e') { const r = await p.locator('.couloir').boundingBox(); const s = await p.locator('.casier.devant').getAttribute('class'); const d = s.includes('camp-0') ? -1 : 1; const y = r.y + 60; await p.glisse([[195 * T[k][0] / 390 - d * 90, y], [195 * T[k][0] / 390 + d * 90, y]], 160); await vue('autre-porte', 900); }
  await p.tape('.bouton-menu'); await vue('menu'); await p.tape(but('Continuer')); await p.waitForTimeout(250);
  await tour('ont une cape', true); await vue('derniere-chance', 1300);
  await tour('ont un sabre', n % 2 === 0); await vue('fin-mystere', 700); await vue('fin', 1700);
  await p.tape(but('Rejouer')); await vue('manche2');
  await planche(f, `${D}planche-${k}.jpg`, pc ? 420 : k === 'e' ? 330 : 620, pc || k === 'e' ? 4 : 9);
  await p.context().close();
}
await b.close();

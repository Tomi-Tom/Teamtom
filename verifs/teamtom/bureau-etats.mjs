// Chaque écran de l'ordinateur, y compris les cas durs : `bureau-etats.mjs 1440x900`.
import { nouvellePartie, jouer, lireOptions, TEAMS } from '../../packages/engine/dist/index.js';
import { ouvrir, pc, album, ko, planche, montrer, taille, D, URL } from './bureau-outils.mjs';
const t = process.argv[2] ?? '1440x900', b = await ouvrir(), p = await pc(b, t), vue = album(p, `etats-${t}`), k = p.keyboard;
const dans = (g, n) => p.getByRole('group', { name: g, exact: true }).getByRole('button', { name: n, exact: true }).click();
const noms = 'Tintin,Hermione Granger,Shrek,Le Capitaine Haddock,Obélix,Pikachu,Mary Poppins,Mario,Batman,Fifi Brindacier,Gandalf,Homer Simpson,Lara Croft,Merlin l’Enchanteur,Zorro,Nemo,Heidi,Lupin,Dark Vador,Le Schtroumpf grognon,Blanche-Neige,Totoro,Sonic,Matilda,Spider-Man,Astérix,Mulan,Bob l’éponge,Casper,Elsa,Popeye,Indiana Jones'.split(',');
const grands = ['Le Professeur Tournesol du Capitaine', 'Rumpelstiltskinrumpelstiltskinrumpel', 'Le Petit Chaperon rouge et son loup', 'Le Joueur de flûte de Hamelin', 'La Belle au bois dormant réveillée', 'Le Vaillant Petit Tailleur', 'Le Chevalier Lancelot du Lac', 'La Marchande d’allumettes'];
const longs = noms.map((n, i) => (i % 4 === 1 ? grands[(i - 1) / 4] : n));
const longues = [...TEAMS].sort((x, y) => y.texte.length - x.texte.length);
const neuve = (prenoms = ['Léa', 'Tom'], o = {}, niveau = 'facile') => nouvellePartie(prenoms, 12, niveau, lireOptions(o));
function faire({ prenoms, tours, o = { manches: 3, essais: 3, indice: 5 }, liste = noms, extreme = false, essais = {} }) {
  let q = neuve(prenoms, o); q.manche = 2; q.joueurs[0].victoires = 1;
  if (extreme) [0, 1].forEach((c) => Object.assign(q.joueurs[c], { team: longues[c].id, texte: longues[c].texte }));
  q = jouer(jouer(q, 0, { t: 'pret' }), 1, { t: 'pret' }); let i = 0; const e = {};
  const propose = () => { q = jouer(q, q.actif, { t: 'proposer', nom: liste[i++] }); };
  const juge = () => { q = jouer(q, 1 - q.actif, { t: 'juger', verdict: [0, 3, 4].includes(i % 7) ? 'dedans' : 'dehors' }); };
  const devine = (texte, juste) => { q = jouer(q, q.actif, { t: 'deviner', texte }); if (texte && !juste) e.valider = q; q = jouer(q, 1 - q.actif, { t: 'valider', juste }); };
  while (i < tours * 2) { propose(); juge(); if (q.phase === 'deviner') { if (essais[i]) devine(essais[i], false); else q = jouer(q, q.actif, { t: 'passer' }); } }
  e.proposer = q; propose(); e.juger = q; juge();
  if (q.phase === 'deviner') { e.deviner = q; devine(extreme ? 'sont apparus dans un dessin animé des années quatre-vingt et portent toujours un couvre-chef' : 'ont une cape', true); e.chance = q; }
  e.fin = jouer(q, q.actif, { t: 'abandonner' }); return e;
}
await p.goto(URL); await vue('accueil', 1700);
await p.but('Distribuer les teams').click(); await vue('accueil-refus'); await p.but('Rejoindre').click(); await vue('accueil-refus-ligne');
await p.but('Les règles').click(); await vue('regles'); await k.press('Escape'); await p.waitForTimeout(200); ko(await p.locator('[role=dialog]').count() === 0, 'Échap ferme le classeur');
await p.but('Réglages').click(); await vue('reglages');
await dans('Ta team', 'Une sur trois'); await dans('Essais', '3'); await dans('Pour gagner', '3'); await dans('Les familles de teams', 'Nom et lettres'); await vue('reglages-changes');
const o = await p.evaluate(() => JSON.parse(localStorage.getItem('teamtom.options'))); ko(o.donne === 'trois' && o.essais === 3 && o.manches === 3 && o.sans.join() === 'nom', 'les réglages sont gardés');
await p.but('C’est réglé').click(); await vue('accueil-regle');
await p.but('Toutes les teams').click(); await vue('catalogue', 900); const lignes = () => p.locator('.b-liste li').count(); ko(await lignes() === TEAMS.length, `${TEAMS.length} teams dans le catalogue`);
await p.evaluate(() => { document.querySelector('.b-liste').scrollTop = 5200; }); await vue('catalogue-defile');
await k.type('zorro'); await vue('catalogue-zorro'); const z = await lignes(); ko(z > 0 && z < 40, `« zorro » : ${z} teams`);
await p.locator('.b-champ').last().fill('qsdfgh'); await vue('catalogue-vide'); await p.locator('.b-teams .b-champ').fill('');
await dans('Niveau', 'Corsées'); await p.getByRole('group', { name: 'Famille', exact: true }).getByText('Pouvoirs et talents').click(); await vue('catalogue-filtre'); ko(await lignes() === TEAMS.filter((x) => x.famille === 'pouvoir' && x.difficulte === 'corse').length, 'famille et niveau se combinent');
await p.goBack(); await p.waitForTimeout(250); ko(await p.locator('.b-teams').count() === 0 && await p.locator('.b-accueil').count() === 1, 'retour ferme le catalogue, pas le jeu');
// Avant la manche.
await montrer(p, neuve()); await vue('prepa-fermee'); await k.down('t'); await vue('prepa-ouverte'); await k.up('t'); await vue('prepa-vue');
let j = neuve(['Maximilien-Alexa', 'Wilhelmine-Agath']); Object.assign(j.joueurs[0], { team: longues[0].id, texte: longues[0].texte }); await montrer(p, j); await vue('prepa-longue-fermee'); await k.down('t'); await vue('prepa-longue-ouverte'); await k.up('t');
await montrer(p, jouer(neuve(), 0, { t: 'pret' })); await vue('prepa-tom'); await k.down('t'); await vue('prepa-tom-ouverte'); await k.up('t');
await montrer(p, neuve(undefined, { donne: 'trois', manches: 3 }, 'tout')); await vue('trois-couvert'); await k.press('Enter'); await vue('trois'); await k.press('2'); await vue('trois-prise');
await montrer(p, neuve(undefined, { donne: 'libre' })); await k.press('Enter'); await vue('ecrire'); ko(await p.actif('#ma-team'), 'le curseur est dans la fente'); await k.type('??'); await k.press('Enter'); await vue('ecrire-refus'); await p.locator('#ma-team').fill('ont peur du noir mais jamais des araignées ni des souris'); await vue('ecrire-longue');
// La table, de deux à quinze étiquettes par casier.
await montrer(p, faire({ tours: 0 }).proposer); await vue('table-vide');
await montrer(p, faire({ tours: 1 }).proposer); await vue('table-deux');
const e7 = faire({ tours: 7, essais: { 9: 'portent une cape', 11: 'ont des pouvoirs' } }); for (const n of ['proposer', 'juger', 'deviner', 'valider', 'chance']) { await montrer(p, e7[n]); await vue(`table-${n}`); if (n === 'juger') { await k.down('t'); await vue('table-revoir'); await k.up('t'); } }
await montrer(p, faire({ tours: 15, essais: { 9: 'portent une cape', 13: 'sont apparus dans un dessin animé des années quatre-vingt' } }).proposer); await vue('table-quinze');
const l = faire({ prenoms: ['Maximilien-Alexa', 'Wilhelmine-Agath'], tours: 15, liste: longs, extreme: true, o: { manches: 5, indice: 5 }, essais: { 9: 'sont apparus dans un dessin animé des années quatre-vingt et portent toujours un couvre-chef', 11: 'ont une cape' } });
for (const n of ['proposer', 'juger', 'deviner', 'valider', 'chance']) { await montrer(p, l[n]); await vue(`longs-${n}`); }
// Une étiquette se colle, une correction, la pause.
await montrer(p, e7.juger); await k.press('ArrowRight'); await vue('collee', 250); await vue('casier-suivant', 1300); ko(await p.actif('#saisie'), 'le curseur est prêt pour la suite');
await p.locator('button.b-etiquette').first().click(); await vue('corriger'); await p.locator('.b-mot .b-plaque').first().click(); await vue('corrigee'); await p.but('Menu').click(); await vue('pause'); await p.but('Abandonner la manche').click(); await vue('abandon'); await k.press('Escape');
await montrer(p, e7.valider); await k.press('ArrowLeft'); await vue('rate', 300); await montrer(p, e7.valider); await k.press('ArrowRight'); await vue('trouve', 300);
// Le clavier : ce qui a le focus se voit.
await montrer(p, e7.deviner); for (const n of ['touche', 'passe', 'catalogue']) { await k.press('Tab'); if (n !== 'touche') await vue(`focus-${n}`, 200); }
// Les fins.
await montrer(p, faire({ tours: 3 }).fin); await vue('fin-courte'); await montrer(p, faire({ tours: 15 }).fin); await vue('fin-quinze'); await montrer(p, l.fin); await vue('fin-longue');
let g = neuve(undefined, { manches: 2 }); g.joueurs[1].victoires = 1; g = jouer(jouer(jouer(g, 0, { t: 'pret' }), 1, { t: 'pret' }), 0, { t: 'abandonner' }); await montrer(p, g); await vue('partie-gagnee');
await p.evaluate(() => sessionStorage.clear()); await montrer(p, e7.proposer); await p.evaluate(() => sessionStorage.clear()); await p.reload(); await vue('accueil-reprise', 1700);
await planche(vue.fichiers, `${D}planche-etats-${t}.jpg`, Math.min(450, taille(t)[1]), 4); await b.close();

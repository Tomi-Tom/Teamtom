// Réglages, catalogue, team choisie ou écrite, indice, essais comptés, partie gagnée : `contenu.mjs 390x844t`.
import fs from 'node:fs'; import { nouvellePartie, jouer, lireOptions, texteDe, trouverTeam, TEAMS } from '../../packages/engine/dist/index.js';
import { ouvrir, pc, album, ko, planche, taille, URL } from './pc-outils.mjs'; import { mesure, dire } from './outils.mjs';
const t = process.argv[2] ?? '390x844t', [w, h] = taille(t), petit = w < 700 || h <= 500, doigt = t.endsWith('t');
const b = await ouvrir(), p = await pc(b, t, petit ? { deviceScaleFactor: 2 } : {}); const D = 'teamtom/contenu/'; fs.mkdirSync(D, { recursive: true }); const f = []; let i = 0;
const surPc = album(p, `contenu-${t}`);
const vue = async (n, attente = 450) => {
  if (!petit) { await surPc(n, attente); return; }
  await p.waitForTimeout(attente); const x = `${D}${t}-${String(++i).padStart(2, '0')}-${n}.png`; await p.screenshot({ path: x }); f.push(x); dire(`${t} ${n}`, await mesure(p), p.err); for (const e of p.err.splice(0)) console.log(`KO ${e}`);
};
const clic = (l) => (doigt ? l.first().tap() : l.first().click()); const but = (n) => p.but(n);
const dans = (g, n) => clic(p.getByRole('group', { name: g, exact: true }).getByRole('button', { name: n, exact: true }));
const plat = (s) => s.replace(/\u00a0/g, ' '); const corps = async () => plat(await p.evaluate(() => document.body.textContent));
const lignes = () => p.locator('.catalogue li').count(); const defile = (s, y) => p.evaluate(([q, v]) => { document.querySelector(q).scrollTop = v; }, [s, y]);
const partie = () => p.evaluate(() => JSON.parse(localStorage.getItem('teamtom.partie')).partie);
const montrer = async (q) => { await p.evaluate((s) => { localStorage.setItem('teamtom.partie', s); sessionStorage.setItem('teamtom.ecran', '"local"'); }, JSON.stringify({ v: 1, partie: q })); await p.reload(); await p.waitForTimeout(q.phase === 'fini' ? 2400 : 700); };
// L'accueil et les réglages.
await p.goto(URL); await vue('accueil', 1700);
await clic(but('Réglages')); await vue('reglages');
await dans('Ta team', 'Une sur trois'); await dans('Essais', '3'); await dans('Pour gagner', '3'); await dans('Les familles de teams', 'Nom et lettres'); await vue('reglages-changes');
await defile('.feuille', 9999); await vue('reglages-bas'); await clic(but('C’est réglé')); await vue('accueil-regle');
const o = await p.evaluate(() => JSON.parse(localStorage.getItem('teamtom.options'))); ko(o.donne === 'trois' && o.essais === 3 && o.manches === 3 && o.sans.join() === 'nom', 'les réglages sont gardés');
// Le catalogue, depuis l'accueil.
const debut = Date.now(); await clic(but('Toutes les teams')); await p.locator('.catalogue li').first().waitFor(); console.log(`catalogue ouvert en ${Date.now() - debut} ms`); await vue('catalogue');
ko(await lignes() === TEAMS.length, `${TEAMS.length} teams dans le catalogue`); await defile('.catalogue', 5200); await vue('catalogue-defile'); await defile('.catalogue', 0);
await p.locator('.catalogue input').fill('zorro'); await vue('catalogue-zorro'); const z = await lignes(); ko(z > 0 && z < 40, `« zorro » : ${z} teams`);
await p.locator('.catalogue input').fill('qsdfgh'); await vue('catalogue-vide'); ko(await lignes() === 0, 'recherche sans réponse'); await p.locator('.catalogue input').fill('');
await dans('Niveau', 'Corsées'); await dans('Famille', 'Pouvoirs et talents'); await vue('catalogue-filtre'); ko(await lignes() === TEAMS.filter((x) => x.famille === 'pouvoir' && x.difficulte === 'corse').length, 'famille et niveau se combinent');
await p.goBack(); await p.waitForTimeout(250); ko(await p.locator('.feuille').count() === 0 && await p.locator('.accueil').count() === 1, 'retour ferme le catalogue, pas le jeu');
// Une team sur trois.
if (petit) { await clic(p.locator('.casier-choix.camp-0')); await vue('prenoms'); } const c = p.locator(petit ? '.casier-nom input' : '.porte-accueil.camp-0 input');
await c.nth(0).fill('Léa'); await c.nth(1).fill('Tom'); await clic(but('Distribuer les teams'));
for (const camp of [0, 1]) {
  await but('Voir mes trois teams').waitFor(); const cartes = (await partie()).joueurs.map((j) => j.choix.map((x) => trouverTeam(x).texte)); let s = await corps();
  ko(cartes.flat().every((x) => !s.includes(x)), `cartes couvertes (${camp})`); if (!camp) await vue('trois-couvert'); await clic(but('Voir mes trois teams')); s = await corps();
  ko((cartes[camp].length === 3) && cartes[camp].every((x) => s.includes(x)) && cartes[1 - camp].every((x) => !s.includes(x)), `ses trois cartes, pas celles d’en face (${camp})`); if (!camp) await vue('trois');
  await clic(p.locator('.fiche-choix')); await p.waitForTimeout(300); s = await corps(); ko(cartes.flat().every((x) => !s.includes(x)), `la fiche est rangée (${camp})`); if (!camp) await vue('trois-gardee'); await clic(but('C’est retenu')); await p.waitForTimeout(300);
}
await p.locator('.machine').waitFor(); await vue('table');
// La sienne, écrite.
const ouvre = (r, niveau = 'tout', noms = ['Léa', 'Tom']) => nouvellePartie(noms, 12, niveau, lireOptions(r));
await montrer(ouvre({ donne: 'libre' })); await clic(but('Écrire ma team')); await vue('ecrire'); await p.locator('#ma-team').fill('??'); await clic(but('C’est ma team')); await vue('ecrire-refus');
await p.locator('#ma-team').fill('ceux qui ont peur du noir'); await clic(but('C’est ma team')); await vue('ecrire-gardee'); ko(texteDe((await partie()).joueurs[0]) === 'qui ont peur du noir' && !(await corps()).includes('peur du noir'), 'écrite, nettoyée, cachée');
// L'indice, le catalogue en jeu, le dernier essai.
let q = ouvre({ essais: 3, indice: 5, sans: ['nom', 'drole'] }, 'tout', petit ? ['Maximilien-Alexa', 'Wilhelmine-Agath'] : ['Léa', 'Tom']); q = jouer(jouer(q, 0, { t: 'pret' }), 1, { t: 'pret' });
const noms = 'Tintin,Hermione Granger,Shrek,Obélix,Pikachu,Mario,Batman,Gandalf,Homer Simpson,Lara Croft,Merlin,Zorro,Nemo,Heidi,Totoro,Sonic'.split(','); let n = 0;
const tour = (essai) => { q = jouer(q, q.actif, { t: 'proposer', nom: noms[n++] }); q = jouer(q, 1 - q.actif, { t: 'juger', verdict: n % 3 ? 'dehors' : 'dedans' }); if (q.phase !== 'deviner') return; if (!essai) { q = jouer(q, q.actif, { t: 'passer' }); return; } q = jouer(q, q.actif, { t: 'deviner', texte: essai }); q = jouer(q, 1 - q.actif, { t: 'valider', juste: false }); };
while (q.tour < 3) tour(); tour('ont une cape'); tour(); tour('sont verts'); tour(); ko(q.tour === 5, 'tour 5'); await montrer(q); await vue('indice'); ko(await p.locator('.indice').count() === 2, 'un indice par porte');
await clic(p.locator('.bouton-menu')); await vue('menu'); await clic(but('Toutes les teams')); await vue('catalogue-en-jeu'); ko(await lignes() === TEAMS.filter((x) => !['nom', 'drole'].includes(x.famille)).length, 'en jeu, seulement ce qui peut sortir'); await clic(but('Fermer'));
q = jouer(q, q.actif, { t: 'proposer', nom: noms[n++] }); q = jouer(q, 1 - q.actif, { t: 'juger', verdict: 'dehors' }); await montrer(q); await vue('dernier-essai'); await clic(but('Toutes les teams')); await p.locator('.catalogue').waitFor(); await clic(but('Fermer'));
q = jouer(jouer(q, q.actif, { t: 'deviner', texte: 'ont un chien' }), 1 - q.actif, { t: 'valider', juste: false }); tour(); tour(); await montrer(q); await vue('seul-a-chercher');
while (q.phase !== 'fini') tour('ont un vélo'); await montrer(q); await vue('personne'); ko((await corps()).includes('Personne n’a trouvé'), 'manche nulle');
await clic(but('Réglages')); await vue('fin-reglages'); await clic(but('C’est réglé'));
// La partie gagnée.
q = ouvre({ manches: 2 }); q.joueurs[1].victoires = 1; q = jouer(jouer(jouer(q, 0, { t: 'pret' }), 1, { t: 'pret' }), 0, { t: 'abandonner' }); await montrer(q); await vue('partie-gagnee');
await clic(but('Nouvelle partie')); await p.waitForTimeout(400); q = await partie(); ko(q.manche === 1 && q.joueurs.every((j) => j.victoires === 0), 'nouvelle partie, score à zéro');
await planche(petit ? f : surPc.fichiers, `${D}planche-contenu-${t}.jpg`, petit ? (w > h ? 330 : 620) : 450, petit && w < h ? 9 : 4); await b.close();

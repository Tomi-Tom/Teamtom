# Teamtom

**TBP-014** · Devine la team secrète d'en face, à 2 joueurs, sur le même écran ou chacun le sien.
Téléphone, tablette et ordinateur, et on peut mélanger.
On propose des personnages, l'autre dit dedans ou dehors, et on cherche la règle.

- En ligne : https://teamtom.tombp.fr
- Statut : jouable en ligne et sur le même écran
- Dépôt : https://github.com/Tomi-Tom/Teamtom

## Reprendre en 2 minutes

Prendre **Node 24**. `package.json` annonce « 20 ou plus », mais Vitest et Wrangler, dans les versions
verrouillées, demandent au moins 22.19.

```bash
npm install
npm run dev            # la page seule, http://localhost:5194 : suffit pour un seul téléphone
npm run dev:en-ligne   # la page + le salon local sur le port 3014 : pour jouer chacun sur le sien
```

Avant de livrer :

```bash
npm run build          # d'abord : les autres vérifications lisent le moteur compilé
npm run typecheck      # les quatre paquets
npm test               # moteur, serveur, worker, page
```

Un envoi sur la branche `contenu`, `pc` ou `mobile` lance tout cela chez GitHub, plus des parties entières dans un vrai
navigateur : une ligne de `verifs/plan.txt` par machine, scripts dans `verifs/teamtom/`. `temoin.mjs` compare
le téléphone à la version de `main`, point par point : c'est lui qui dit si on l'a changé sans le vouloir. `passage.mjs` joue une vieille page avec le
salon neuf, puis l'inverse.

## Où est quoi

```
packages/
  engine/   les règles, les réglages et les 479 teams, en TypeScript pur, hasard rejouable
  server/   le salon en ligne : deux places, qui voit quoi. Partagé avec le worker
  worker/   le salon en production (Cloudflare Worker + Durable Object)
  client/   la page (React, Vite)
docs/       les règles
vendor/     copie figée du paquet commun @tombp/arcade
```

À ouvrir en premier :

- **Règles** : `packages/engine/src/partie.ts` ; **teams** : `reserve.ts` ; **réglages** : `options.ts`
- **Réglages et catalogue, côté page** : `lib/reglages.ts` et `lib/catalogue.ts` (sans dessin),
  `composants/Reglages.tsx`, `Catalogue.tsx`, `ChoisirTeam.tsx`
- **Page** : `packages/client/src/App.tsx`, qui choisit entre l'accueil et les deux modes
- **La table**, la même dans les deux modes : `packages/client/src/composants/Table.tsx`,
  `Etiqueteuse.tsx` (ce qu'on fait), `AJuger.tsx` (l'étiquette qu'on glisse)
- **Un seul téléphone** : `packages/client/src/ecrans/JeuLocal.tsx`, `lib/memoire.ts`
- **En ligne, côté page** : `packages/client/src/en-ligne/EnLigne.tsx`, `canal.ts`
- **En ligne, côté serveur** : `packages/server/src/salon.ts`, `protocole.ts` (messages)
- **Styles** : `packages/client/src/styles.css` (mise en page), `univers.css` et
  `composants/Decor.tsx` (le couloir, la tôle, les traces de vie), `pc.css` (ordinateur et tablette)
- **Propre au grand écran** : `ecrans/AccueilGrand.tsx`, `composants/Coffre.tsx` (la fiche en haut du casier),
  `composants/Mur.tsx` (taille des étiquettes), `lib/raccourcis.ts` (clavier)

## Comment ça marche

**Le moteur** est le même dans les deux modes : `jouer(partie, camp, action)` rend une nouvelle partie,
ou lève une `ErreurTeamtom` avec un message prêt à afficher. La page affiche selon `partie.phase` :
`preparation`, `proposer`, `juger`, `deviner`, `valider`, `fini`.

**Un seul téléphone.** Aucun serveur. La partie est rangée dans le navigateur (`teamtom.partie`) après
chaque action et reprend après un rechargement. Une team ne s'affiche que pendant qu'on **maintient** la
porte (`lib/maintien.ts`) : doigt levé, téléphone tourné ou application quittée, elle se referme.

**En ligne.** Un code de quatre lettres, ou un lien `?salon=CODE`.

1. Le téléphone envoie une intention par WebSocket, une connexion qui reste ouverte.
2. **Le salon décide**, avec le moteur, et enregistre son état.
3. Chacun reçoit sa propre vue : jamais la team d'en face avant la fin de la manche.

Un jeton (`teamtom.salon`) rend la place au retour. Après 30 s d'absence, l'autre peut libérer la place.

**Mise à jour sans casse.** Page et salon ne sont pas publiés à la même seconde, et des pages restent
ouvertes. En entrant, une page annonce l'`edition` de la réserve qu'elle connaît (rien : la 1). Si l'une des
deux date d'avant les réglages, le salon joue avec ceux d'origine et des teams de la 1. Dans l'autre sens, un
salon ancien n'envoie pas d'`options` : la page cache alors ses réglages.

## L'univers et le téléphone

Un couloir de casiers, un soir : néon en haut à gauche, tôle bleue et tôle jaune, intérieur ocre éclairé.
L'outil du jeu est une étiqueteuse à ruban. Polices Overpass et Overpass Mono, livrées avec le jeu ;
sons fabriqués par la page, aucun fichier.

Le geste du jeu : glisser l'étiquette à droite pour « dedans », à gauche pour « dehors ». Des boutons font
la même chose. Sur téléphone, une porte à la fois ; couché, les deux côte à côte.

## Ordinateur et tablette

À partir de 700 × 501 px, `lib/ecran.ts` pose la classe `grand` sur la page, et tout `pc.css` en dépend : rien
de ce fichier ne touche au téléphone. Dès 1000 px de large, un casier de chaque côté et l'étiqueteuse au
milieu ; en dessous (tablette debout), l'étiqueteuse en bas. Les tailles suivent l'écran, jamais sous 16 px.

- **Le secret.** Sur le même écran, on maintient la porte, ou la touche T. Chacun son écran, ma fiche reste
  ouverte en haut de mon casier, avec un bouton pour la cacher.
- **Le clavier.** Entrée valide, ← dehors, → dedans, ↓ je ne connais pas, T ma team, Échap ferme. Les
  raccourcis se taisent dans un champ, sous une feuille, et 0,45 s après chaque changement de question.

## Mise en ligne

- **La page** : projet Vercel `teamtom`. Tant que le dépôt n'y est pas relié (l'application Vercel de
  GitHub doit avoir accès à `Teamtom`), un push ne publie rien : lancer
  `vercel deploy --prod --scope tomitoms-projects`. `VITE_CHANNEL_URL` est posée dans `vercel.json`.
- **Le serveur** : le Worker `teamtom-salon`, à la main, avec `npm run worker:deploy`
  (après `npx wrangler login` une fois).

Variables (noms seulement) : `VITE_CHANNEL_URL` (adresse du serveur), `ORIGINES` (sites admis, dans
`packages/worker/wrangler.jsonc`), `PORT` et `HOST` (salon local).

## Pièges connus

- Un changement du moteur ou de `packages/server` demande de republier **aussi** le worker.
- Si l'adresse du site change, mettre à jour `ORIGINES` et redéployer le worker, sinon il refuse la page.
- **Tout ce qui part vers un joueur passe par `vuePour`** (`packages/engine/src/partie.ts`) : c'est le seul
  filtre. La graine du hasard et la liste des teams sorties sont cachées aussi, elles trahiraient la team.
- Clavier ouvert, un téléphone debout devient « plus large que haut » : les styles du téléphone couché
  demandent aussi une largeur minimale (560 px).
- Changer une fiche au hub ne change rien ici tant que l'archive de `vendor/` n'est pas remplacée.

## Documentation

- [docs/REGLES.md](docs/REGLES.md) : les règles telles que codées, et comment ajouter une team

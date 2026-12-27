# Les règles de Teamtom, telles que codées

Deux joueurs. Tout est dans `packages/engine/src/partie.ts`.

1. **La team.** Chacun reçoit une team secrète, par exemple « les personnages qui portent un chapeau ».
   Tant qu'on n'a pas dit « C'est retenu », on peut en demander une autre.
2. **Le tour.** On propose un personnage, en écriture libre. L'autre dit s'il est dans **sa** team :
   étiquette verte pour dedans, rouge et rayée pour dehors.
3. **« Je ne connais pas »** ne coûte pas le tour : on propose quelqu'un d'autre.
4. **Pas deux fois le même** sur une même porte. « Dark Vador » et « DARK-VADOR », c'est pareil.
5. **La règle.** À partir du 3e tour, après la réponse, on peut tenter la règle avec ses mots, ou passer.
   C'est l'autre qui dit si l'idée y est. Un essai raté reste affiché sur la porte.
6. **La dernière chance.** Si celui qui a commencé trouve, l'autre joue encore un tour. S'il trouve aussi,
   c'est l'égalité et chacun marque. Commencer n'est donc pas un avantage.
7. **Se corriger.** Une réponse donnée par erreur se corrige à tout moment, et la correction se voit.
8. **Abandonner** donne la manche à l'autre et ouvre les deux casiers.
9. **Manche suivante.** Celui qui commence change. Une team déjà sortie ne revient pas tant qu'il en reste.

Longueurs : 16 caractères pour un prénom, 36 pour un personnage, 90 pour une règle, 60 pour une team écrite.

## Les réglages

Dans `packages/engine/src/options.ts`. Tout se choisit avant la manche ; en ligne, par celui qui ouvre la
partie, puis par celui qui relance. Le salon relit chaque valeur : l'inconnu redevient la valeur de départ.

| Réglage | Valeurs (la première est celle de départ) |
| --- | --- |
| Niveau | faciles, moyennes, corsées, toutes |
| Ta team | au sort, une à garder sur trois, écrite soi-même |
| Pour gagner | sans fin, ou premier à 2, 3 ou 5 manches |
| Un indice | au tour 8, au tour 5, jamais : la famille de chaque team s'affiche sur sa porte |
| Essais | sans limite, 5 ou 3 chacun par manche |
| Tenter la règle | au tour 3, tout de suite, au tour 5 |
| Familles | toutes, ou celles qu'on garde |

- **Essais comptés.** Qui n'en a plus ne propose plus : l'autre continue seul. Si personne n'en a plus et que
  rien n'est trouvé, la manche est nulle.
- **Team écrite.** Elle n'a pas de famille, donc pas d'indice.
- **Pas de minuteur.** Réfléchir est le jeu ; il presserait aussi celui qui doit répondre, et une coupure de
  réseau ferait perdre un tour.

## Le catalogue

« Toutes les teams » s'ouvre à l'accueil et pendant la partie. En jeu, il ne montre que ce que les réglages
permettent : tout le monde le sait déjà, il ne dit donc rien des deux secrets.

## Ajouter une team

Une ligne dans `packages/engine/src/reserve.ts`, dans sa famille :
identifiant, édition, niveau, texte, trois exemples. Trois exigences : on peut répondre oui ou non sur presque
tout le monde, on trouve sans peine dix personnages dedans, et on peut la deviner. Rien de blessant sur le
corps, l'origine ou le genre.

- **Niveau** : `facile` si ça se voit ou s'entend du premier coup, `corse` s'il faut ruser, `moyen` entre les deux.
- **Identifiant** : il ne change plus jamais, il est gardé dans les parties en cours.
- **Édition** : une fois la 2 en ligne, un nouvel ajout prend 3, et `EDITION` monte à 3 dans `teams.ts`. Sinon
  une page restée ouverte recevrait une team qu'elle ne sait pas lire.

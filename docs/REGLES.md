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

Longueurs : 16 caractères pour un prénom, 36 pour un personnage, 90 pour une règle.

## Ajouter une team

Dans `packages/engine/src/teams.ts`. Trois exigences : on peut répondre oui ou non sur presque tout le
monde, on trouve sans peine dix personnages dedans, et on peut la deviner. `facile: true` si ça se voit
ou s'entend du premier coup. L'identifiant ne change plus jamais : il est gardé dans les parties en cours.

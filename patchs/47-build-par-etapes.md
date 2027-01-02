# Builds : un guide découpé par acte devient un seul build

- **Auteur :** keryanpennaneach
- **Date :** 02/01/2027
- **Issue :** #47

## Ce qui change pour le joueur
- Un guide Mobalytics découpé en fichiers (Act 1, Act 2, … maps, endgame) est importé d'un coup et forme un seul build. Si le guide a aussi plusieurs versions d'endgame (Low Budget, High Budget…), elles deviennent des étapes au choix pour les maps. Un guide fait seulement de variantes, sans actes ni niveaux, garde ses choix séparés.
- L'étape suit la progression : l'acte le plus avancé, puis les maps. Gemmes, arbre, stuff et conseils suivent l'étape.
- Dans « Changer de build », la ligne « Étape » permet de choisir à la main. Le choix tient jusqu'à ce que le perso le dépasse ; « Revenir en automatique » l'efface.
- Un seul filtre et un seul fichier Build Planner pour tous les actes, découpés par niveau. Il faut les choisir une fois en jeu.
- Un perso qui suivait un guide acte par acte passe tout seul sur le build réuni. Les anciens fichiers par acte ne sont pas effacés.
- Plusieurs fichiers d'endgame : l'overlay prend le premier, le joueur choisit le sien.
- Un hideout (zone de haut niveau) ne fait plus passer un perso de campagne pour un perso en maps : cela faussait aussi la pénalité de résistances.
- Le fichier Build Planner posé par l'overlay n'est plus doublé en « (2) » quand le build change.

Le clic sur « Download Build File » reste à faire à la main : les conditions de Mobalytics (section 8) interdisent le téléchargement par un logiciel.

À savoir :
- Un perso qui suivait déjà une version d'endgame précise repart sur la première : il faut rechoisir la sienne une fois.
- Les gemmes cochées à la main sur un guide découpé sont à recocher.
- Après un import, la fenêtre de l'appli revient au premier plan.

## Fichiers touchés
`live/app/buildsheet.js` (réunion des étapes), `live/app/buildui.js` (étape suivie, boutons), `live/app/pose.js` (pas de trou entre deux pièces du guide), `live/app/renderer.js`, `live/app/filtreui.js`, `live/core.js` (actions « stage » et « move », réglage `gStep`), `live/poser.js`, `live/logchars.js`.

## Risques
- L'étape dépend du nom des fichiers du guide. Un nom inattendu donne des choix séparés, comme avant.
- Si le journal du jeu est incomplet, l'acte peut être en retard : l'étape avance alors quand le niveau dépasse l'acte de plus de 10.
- Ordre des étapes et niveaux de chaque acte : ceux de la campagne, le guide ne les donne pas.

## Pas testé en jeu
- Le changement d'étape, le filtre unique et le fichier Build Planner unique. Essayé seulement hors du jeu, avec un vrai guide de 11 étapes et un faux journal.

## Pour annuler
Bouton **Revert** de la pull request, en remettant cette note et en ajoutant celle de l'annulation, puis publier un nouveau numéro si la version est déjà sortie.

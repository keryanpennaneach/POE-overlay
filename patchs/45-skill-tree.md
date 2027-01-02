# Skill tree : nouvel onglet, et un code PoB peut servir de build

- **Auteur :** keryanpennaneach
- **Date :** 02/01/2027
- **Issue :** #45

## Ce qui change pour le joueur
- Nouvel onglet « Skill tree » : l'arbre, les points pris, ceux du build, et les prochains à prendre.
- « Suivre un code PoB » : le code copié sur poe.ninja ou dans Path of Building devient le build suivi (arbre, gemmes, ascendance, filtre, Build Planner).
- Le prochain passif affiché en jeu et au tableau de bord vient d'abord du build choisi.

## Fichiers touchés
Nouveaux : `live/pobbuild.js`, `live/app/skdata.js`, `live/app/skpath.js`, `live/app/sktree.js`, `outils/gen-skdata.js`, `outils/essai-pob.js`.
Modifiés : `live/core.js`, `live/app/renderer.js`, `live/app/buildui.js`, `live/app/index.html`, `live/app/icons.js`, `live/app/theme.css`, `outils/essai.js`, `LISEZ-MOI.txt`.

## Risques
- Le code ne donne pas d'ordre de passifs : l'overlay propose le plus proche d'abord.
- Un code de build de haut niveau ne dit pas quel support prendre à quel niveau.

## Pas testé en jeu
Tout. Essayé avec un faux journal et un code fabriqué au format de Path of Building, pas avec un vrai code de poe.ninja.

## Pour annuler
Bouton **Revert** de la pull request, en remettant cette note et en ajoutant celle de l'annulation, puis publier un nouveau numéro si la version est déjà sortie.

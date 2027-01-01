# Ascendance : un point pris en jeu reste affiché comme pris

- **Auteur :** keryanpennaneach
- **Date :** 01/01/2027
- **Issue :** #17

## Ce qui change pour le joueur
Un point pris en jeu ne disparaît plus de l'onglet Ascendance après la lecture d'un code poe.ninja. C'est le cas signalé avec « Herald of the Dreamer » : le nœud restait éteint alors que ses voisins étaient cochés.

Le code de poe.ninja peut dater d'avant les derniers points. L'overlay le croyait quand même et cachait le point pour de bon, même repris en jeu. Maintenant :
- ce que le jeu a enregistré après le code l'emporte, pour un point pris comme pour un point rendu ;
- un point d'ascendance connu du jeu mais absent du code est gardé, tant que le total tient dans les 8 points (les nœuds gratuits, comme Sanguimancy, ne comptent pas).

Les calculs utilisent la même liste de points, ils profitent donc de la correction. Un perso déjà touché est réparé au prochain lancement pour ses points d'ascendance. Pour un passif ordinaire, il faut recopier son code.

## Fichiers touchés
- `live/logchars.js` : heure de la dernière prise ou du dernier retrait de chaque nœud, et fusion du code et du journal (`taken`, `codeAt`)
- `live/core.js` : `passOf` et `syncApply` s'en servent

## Risques
Si un point d'ascendance a été rendu sans que le journal du jeu le dise, il peut rester affiché pris tant que le total ne dépasse pas 8 points.

Un point d'ascendance échangé contre un autre à 8 points, avec un code d'avant l'échange et sans changer de niveau depuis, reste affiché comme dans le code jusqu'au prochain code.

Un passif ordinaire pris juste avant un code en retard, sans changer de niveau depuis, peut encore manquer jusqu'au prochain code.

## Pas testé en jeu
Reproduit et corrigé avec un faux journal seulement. La cause est probable pour le joueur qui l'a signalé, pas prouvée : son journal n'a pas été lu. À essayer avec un Acolyte of Chayula : ouvrir l'onglet Ascendance et comparer les points verts avec l'arbre du jeu, avant et après avoir copié son code poe.ninja.

## Pour annuler
Bouton **Revert** de la pull request, en remettant cette note et en ajoutant celle de l'annulation, puis publier un nouveau numéro si la version est déjà sortie.

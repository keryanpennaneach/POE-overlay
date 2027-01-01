# Bulle Alt : le conseil de craft se calcule sans la figer

- **Auteur :** lev0thys
- **Date :** 01/01/2027
- **Issue :** #25

## Ce qui change pour le joueur
Quand tu maintiens Alt sur un objet qui peut se crafter, la bulle ne se fige plus pendant que le conseil se prépare.

Mesuré sous Linux avec quatre arcs rares :

| | Avant | Après |
| --- | --- | --- |
| Blocage de la bulle | 0,15 à 0,21 s | aucun de plus de 0,05 s |
| Conseil affiché | | le même |

Si tu passes à un autre objet, le calcul de l'ancien est abandonné.

## Fichiers touchés
- `live/app/craftpaths.js` : le calcul peut faire des pauses ; `plan` le fait d'un bloc comme avant (page Craft), `planAsync` par tranches de 8 ms (bulle)
- `live/app/renderer.js` : `bubblePlan` utilise `planAsync`

## Risques
- Le conseil peut apparaître environ 0,1 s plus tard qu'avant, car la bulle reste prioritaire.
- Si le conseil n'apparaissait plus du tout dans la bulle, le problème viendrait d'ici. Les deux façons de calculer donnent le même résultat que l'ancien code sur 84 cas (objets normaux, magiques et rares, quatre budgets).

## Pas testé en jeu
À essayer : maintenir Alt sur plusieurs objets rares à la suite, et vérifier que le conseil de craft apparaît à chaque fois. La page Craft garde le calcul d'un bloc.

## Pour annuler
Bouton **Revert** de la pull request, en remettant cette note et en ajoutant celle de l'annulation, puis publier un nouveau numéro si la version est déjà sortie.

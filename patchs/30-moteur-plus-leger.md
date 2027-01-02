# Calculs : plus rapides, trois fois moins de mémoire

- **Auteur :** lev0thys
- **Date :** 02/01/2027
- **Issue :** #30

## Ce qui change pour le joueur
Quand seuls un objet, une gemme ou le niveau changent, le moteur de calcul garde l'arbre en mémoire au lieu de tout recharger.

Mesuré sous Linux, perso de niveau 76 :

| | Avant | Après |
| --- | --- | --- |
| 180 demandes à la suite (calculs, comparaisons, nœuds) | 60 s | 26 s |
| 740 demandes au hasard, imports compris | 221 s | 165 s |
| Mémoire du moteur, au plus | 1 000 Mo | 330 Mo |
| Alt pendant le classement des supports | 0,8 à 1 s | 0,3 s |
| Classement des supports | 12 s | 6 s |

## Fichiers touchés
- `live/pobserver.lua` : `reuse` vide les objets et les gemmes en gardant l'arbre ; réglage de la mémoire après le premier calcul

## Risques
- Si un reste du calcul précédent n'était pas vidé, des dégâts seraient faux après un changement de pièce ou de gemme, et justes après un redémarrage. La première relecture (#37) a trouvé ce cas après la lecture d'un code Path of Building. C'est corrigé : après un import, tout est rechargé. Ensuite, 740 demandes au hasard, dont 69 imports, donnent les mêmes réponses que l'ancien code. Plus de 2 500 autres, sans import, avaient déjà été comparées sans différence.
- Avec un Squire, ou quand l'arbre change, tout est rechargé comme avant : pas de gain de temps dans ces cas.

## Pas testé en jeu
À essayer : changer une pièce puis la remettre, les dégâts doivent revenir à la même valeur.

## Pour annuler
Bouton **Revert** de la pull request, en remettant cette note et en ajoutant celle de l'annulation, puis publier un nouveau numéro si la version est déjà sortie.

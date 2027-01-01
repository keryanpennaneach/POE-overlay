# Calculs : la bulle Alt passe avant le classement des supports

- **Auteur :** lev0thys
- **Date :** 01/01/2027
- **Issue :** #9

## Ce qui change pour le joueur
Comparer un objet (Alt ou pavé 2) pendant que l'onglet Gemmes classe les supports ne fait plus attendre la fin du classement.

Mesuré sous Linux avec le vrai moteur et un jeu simulé, perso de niveau 76 :

| | Avant | Après |
| --- | --- | --- |
| Comparaison demandée pendant le classement | 7,8 s | 0,7 à 0,9 s |
| Comparaison en temps normal | 0,3 s | 0,3 s |
| Résultat du classement | | le même |

Quand le perso change, les calculs longs qui ne servent plus sont abandonnés. Après plus de 150 calculs puis 10 minutes sans demande, le moteur est relancé pour libérer sa mémoire, qui peut approcher 1 Go.

## Fichiers touchés
- `live/core.js` : file d'attente du moteur, classement des supports découpé en petits calculs
- `outils/essai.js` et `.github/workflows/verifier.yml` : le vrai moteur est essayé sous Windows à chaque pull request

## Risques
- Le classement change le perso dans le moteur à chaque essai, puis le remet avant une comparaison. Si cela ratait, une comparaison partirait de mauvais dégâts. L'essai automatique compare les deux.
- Pendant la relance du moteur (environ 10 secondes, après 10 minutes sans rien demander), une comparaison n'a pas le calcul exact. Les dégâts affichés restent ceux d'avant, et un changement de pièce fait à ce moment apparaît quand le moteur est prêt.
- Les conseils de points d'arbre restent un seul calcul, jusqu'à 2,4 secondes : une comparaison peut encore l'attendre juste après un changement de pièce.

## Pas testé en jeu
Rien n'a été essayé avec le vrai jeu. À essayer : ouvrir l'onglet Gemmes, attendre 5 secondes, puis maintenir Alt sur un objet. L'essai automatique utilise un perso de niveau 2, trop léger pour montrer la lenteur d'avant.

## Pour annuler
Bouton **Revert** de la pull request, en remettant cette note et en ajoutant celle de l'annulation, puis publier un nouveau numéro si la version est déjà sortie.

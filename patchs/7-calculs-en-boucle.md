# Calculs : la fenêtre cachée ne relance plus Path of Building

- **Auteur :** lev0thys
- **Date :** 01/01/2027
- **Issue :** #7

## Ce qui change pour le joueur
Après un passage entre le mode jeu et le mode appli, les dégâts et la vie affichés ne changent plus tout seuls, et Path of Building ne recalcule plus en boucle.

Avant, la fenêtre cachée gardait d'anciennes données et redemandait son calcul toutes les 5 secondes, à la place de celui de la fenêtre visible. Maintenant, seule la fenêtre du mode en cours peut demander un calcul, même si elle est masquée ou réduite.

Mesuré sous Linux avec le vrai moteur et un jeu simulé, 30 secondes sans rien toucher :

| | Avant | Après |
| --- | --- | --- |
| Temps de calcul du moteur | 4,4 s | 0 s |
| Dégâts affichés | alternent entre 516 et 1 | 516 |

## Fichiers touchés
- `live/core.js` : les demandes `pob-build` et `pob-supports` venant de l'autre fenêtre sont ignorées
- `outils/essai.js` : l'essai échoue si les calculs se relancent sans raison (17 secondes de plus)

## Risques
Si une fenêtre était ignorée à tort, les dégâts ne se mettraient plus à jour après un changement de pièce ou de gemme. Juste après un changement de mode, le calcul peut attendre jusqu'à 5 secondes, comme avant.

## Pas testé en jeu
Rien n'a été essayé sous Windows avec le vrai jeu. À essayer : équiper une pièce en mode jeu, passer en mode appli (pavé 0), changer une gemme ou une pièce, revenir en jeu, et vérifier que les dégâts restent stables et suivent bien les changements.

## Pour annuler
Bouton **Revert** de la pull request, en remettant cette note et en ajoutant celle de l'annulation, puis publier un nouveau numéro si la version est déjà sortie.

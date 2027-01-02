# Essai automatique : attendre le moteur avant de compter les calculs

- **Auteur :** lev0thys
- **Date :** 02/01/2027
- **Issue :** #42

## Ce qui change pour le joueur
Rien. L'essai automatique n'échoue plus quand Path of Building met longtemps à démarrer. Il vérifie toujours que les calculs ne se relancent pas sans raison, mais seulement après le premier calcul réussi.

## Fichiers touchés
- `outils/essai.js`

## Risques
L'essai peut durer jusqu'à une minute de plus si le moteur ne démarre pas, puis il échoue comme avant. Un calcul relancé pendant le démarrage du moteur n'est plus signalé.

## Pas testé en jeu
Sans objet.

## Pour annuler
Bouton **Revert** de la pull request, en remettant cette note et en ajoutant celle de l'annulation.

# Craft : les plans gardés prennent moins de mémoire

- **Auteur :** lev0thys
- **Date :** 02/01/2027
- **Issue :** #33

## Ce qui change pour le joueur
Les conseils sont les mêmes. Chaque fenêtre garde les 12 derniers plans au lieu de 40, sans les objets simulés des chemins non conseillés.

## Fichiers touchés
- `live/app/craftpaths.js` : `keep` et la fin de `compute`

## Risques
Revenir sur un objet vu il y a plus de 12 plans refait le calcul.

Vérifié sur 84 objets : mêmes conseils avant et après.

## Pas testé en jeu
Rien de particulier à essayer.

## Pour annuler
Bouton **Revert** de la pull request, en remettant cette note et en ajoutant celle de l'annulation, puis publier un nouveau numéro si la version est déjà sortie.

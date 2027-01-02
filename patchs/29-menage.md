# Ménage : fichier de trace limité et code inutilisé retiré

- **Auteur :** lev0thys
- **Date :** 02/01/2027
- **Issue :** #29

## Ce qui change pour le joueur
Rien à l'écran. `debug.txt` ne grossit plus sans fin : au-delà de 2 Mo, seuls les derniers 500 Ko sont gardés.

## Fichiers touchés
- `live/core.js` : `dbg`
- `live/app/renderer.js` : `buyPanel`, `nodeCard`, `recCard`, `recDoll`, `runRewardKeys` et `guideSrc` retirés, car rien ne les appelait

## Risques
Une fonction retirée qui servirait encore donnerait une page vide. Toutes les pages ont été ouvertes sans erreur.

## Pas testé en jeu
Rien de particulier à essayer.

## Pour annuler
Bouton **Revert** de la pull request, en remettant cette note et en ajoutant celle de l'annulation, puis publier un nouveau numéro si la version est déjà sortie.

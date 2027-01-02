# Réglages : un fichier abîmé ne fait plus perdre le stuff

- **Auteur :** lev0thys
- **Date :** 02/01/2027
- **Issue :** #32

## Ce qui change pour le joueur
Si le fichier des réglages est illisible (coupure de courant, disque plein), l'overlay reprend la copie faite au dernier lancement réussi. Avant, il repartait de zéro et effaçait stuff, gemmes et réglages.

## Fichiers touchés
- `live/core.js` : lecture de `config.json`. Deux fichiers nouveaux à côté : `config.copie.json`, et `config.abime.json` si un fichier abîmé a été trouvé.

## Risques
- Ce qui a changé depuis le dernier lancement réussi est perdu.
- Pour repartir de zéro exprès, il faut maintenant supprimer `config.json` et `config.copie.json`.
- Un champ du mauvais type dans `config.json` est ignoré.

Essayé sous Linux avec un fichier coupé, rempli de zéros, du mauvais type, absent, et normal.

## Pas testé en jeu
Une vraie coupure de courant sous Windows.

## Pour annuler
Bouton **Revert** de la pull request, en remettant cette note et en ajoutant celle de l'annulation, puis publier un nouveau numéro si la version est déjà sortie.

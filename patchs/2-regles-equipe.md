# Équipe : règles de travail à trois

- **Auteur :** lev0thys
- **Date :** 01/01/2027
- **Issue :** #2

## Ce qui change pour le joueur
Rien : le code de l'overlay ne change pas.

## Fichiers touchés
`CONTRIBUTING.md`, `CLAUDE.md`, `DECISIONS.md`, `README.md`, `.github/`, `outils/publier.py`, `patchs/`

## Risques
`outils/publier.py` fabrique désormais le zip de mise à jour. S'il se trompe, `LANCER.bat` affiche « Mise à jour non installée » et garde l'ancienne version, ou l'overlay ne s'ouvre pas après la mise à jour.

## Pas testé en jeu
Une mise à jour par `LANCER.bat`, sous Windows, avec un zip fait par le script. À essayer à la prochaine publication.

## Pour annuler
Bouton **Revert** de la pull request.

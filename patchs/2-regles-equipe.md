# Équipe : règles de travail à trois

- **Auteur :** lev0thys
- **Date :** 01/01/2027
- **Issue :** #2

## Ce qui change pour le joueur
Rien : le code de l'overlay ne change pas.

## Fichiers touchés
`CONTRIBUTING.md`, `CLAUDE.md`, `REVIEW.md`, `DECISIONS.md`, `README.md`, `.github/`, `outils/publier.py`, `outils/essai.js`, `outils/essai-maj.ps1`, `patchs/`

## Risques
- Personne n'approuve à la main : un bug que ni les vérifications ni la relecture ne voient arrive sur `main`, donc chez ceux qui installent l'overlay à neuf. Les autres ne le reçoivent qu'à la publication suivante.
- `outils/publier.py` fabrique désormais le zip de mise à jour. S'il se trompe, `LANCER.bat` affiche « Mise à jour non installée » et garde l'ancienne version, ou l'overlay ne s'ouvre pas après la mise à jour.
- Tant que `main` n'est pas protégé par le propriétaire du dépôt, rien n'empêche techniquement d'y pousser directement.

## Pas testé en jeu
Rien à essayer en jeu : `live/` ne change pas.

## Pour annuler
Bouton **Revert** de la pull request. Les vérifications disparaissent avec.

# Équipe : vérifications et fusions plus rapides

- **Auteur :** lev0thys
- **Date :** 02/01/2027
- **Issue :** #38

## Ce qui change pour le joueur
Rien : le code de l'overlay ne change pas.

## Fichiers touchés
`CONTRIBUTING.md`, `CLAUDE.md`, `REVIEW.md`, `DECISIONS.md`, `.github/`

## Risques
- Deux changements sans fichier en commun peuvent quand même se gêner. On le verrait sur `main` juste après la fusion, avec des vérifications rouges, et non plus avant.
- Une relecture courte regarde moins de choses. Elle est réservée aux changements qui ne touchent ni calcul, ni lancement, ni sauvegarde, ni site contacté.

## Pas testé en jeu
Rien à essayer en jeu.

## Pour annuler
Bouton **Revert** de la pull request, en remettant cette note et en ajoutant celle de l'annulation.

# Nouveautés : la liste des changements de chaque version, dans l'appli

- **Auteur :** keryanpennaneach
- **Date :** 02/01/2027
- **Issue :** #55
- **Type :** ajout

## Ce qui change pour le joueur
Nouveau bouton « Nouveautés » en bas du menu de l'appli : chaque version avec sa date, ses ajouts, ses corrections et le pseudo GitHub de leur auteur.

Pour l'équipe : `outils/publier.py` écrit cette page à chaque publication, depuis les notes de `patchs/` et l'historique Git. Une version publiée avec l'ancien script est ajoutée à la publication suivante. Les notes ont une nouvelle ligne « Type » (ajout, correction ou équipe).

## Fichiers touchés
- `live/app/nouveautes.js` (données) et `live/app/news.js` (page), nouveaux
- `live/app/index.html`, `live/app/renderer.js`, `live/app/icons.js`, `live/app/theme.css` : le bouton et la page
- `outils/publier.py`, `outils/essai-maj.ps1`, `patchs/MODELE.md`, `CONTRIBUTING.md`

## Risques
- Les versions 1.0 à 1.12 n'avaient pas de notes : leur texte est écrit à la main d'après les commits, tous attribués à keryanpennaneach.
- Une note sans ligne « Type » est classée « ajout », ou « correction » si elle répare un patch.
- Publier demande l'historique Git complet. Avec une copie partielle, le script s'arrête et dit quoi faire.
- Le menu a un bouton de plus : sur un petit écran il peut falloir le faire défiler.

## Pas testé en jeu
La page, sur un vrai PC. Elle ne lit rien du jeu.

## Pour annuler
Bouton **Revert** de la pull request, en remettant cette note et en ajoutant celle de l'annulation, puis publier un nouveau numéro si la version est déjà sortie.

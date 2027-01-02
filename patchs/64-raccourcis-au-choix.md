# Raccourcis : chaque touche de l'overlay peut être changée

- **Auteur :** keryanpennaneach
- **Date :** 02/01/2027
- **Issue :** #64
- **Type :** ajout

## Ce qui change pour le joueur
- F8 > « Raccourcis clavier » : clique sur une touche, appuie sur la nouvelle. Échap annule, Retour arrière enlève la touche, un bouton remet celles d'origine.
- Au choix : pavé numérique, F1 à F12, Inser, Début, Fin, Page préc. et suiv., ou Ctrl avec une lettre ou un chiffre. L'overlay marche donc sans pavé numérique.
- Les textes de l'overlay affichent la touche choisie.
- Refusé, avec la raison : une touche déjà prise, une lettre sans Ctrl (elle partirait en écrivant dans le chat), Ctrl+C, Ctrl+V, F4, et Maj pour les actions qui lisent un objet.
- F6, F8, F9, F10 et Maj+F10 ne peuvent devenir que des touches F, avec Ctrl ou Maj si besoin. F6 et F8 ne peuvent pas être enlevées.
- Alt (la bulle) ne se change pas. Alt + 3, 4 et `*` suivent les touches Prix, 2e anneau et Craft.

## Fichiers touchés
- `live/app/touches.js`, nouveau : la liste des touches, les règles et l'écran de choix
- `live/core.js` : `setupAlt` et `registerKeys`. `live/preload.js`
- `live/app/index.html`, `renderer.js`, `craft.js`, `allie.js`, `conseil.js`, `theme.css`
- `outils/essai.js`, `LISEZ-MOI.txt`

Pour l'équipe : dans un texte, `<kbd>2</kbd>` désigne la touche d'origine, et l'overlay affiche celle du joueur à la place.

## Risques
- Toutes les touches passent par le même code, réécrit : si l'une ne répond plus, c'est ici.
- Le jeu reçoit aussi la touche choisie, sauf pour F6, F8, F9 et F10 : mieux vaut en prendre une que le jeu n'utilise pas.
- Ctrl+lettre ne marche plus avec AltGr, pour qu'écrire @ ou € ne déclenche rien.
- Le bouton « Jeu » de l'appli garde l'ancienne touche 0 dans son info-bulle.

## Pas testé en jeu
Un vrai clavier sous Windows : l'essai automatique invente les appuis. À essayer : changer Comparer et Réglages, s'en servir en jeu, puis remettre les touches d'origine.

## Pour annuler
Bouton **Revert** de la pull request, en remettant cette note et en ajoutant celle de l'annulation, puis publier un nouveau numéro si la version est déjà sortie.

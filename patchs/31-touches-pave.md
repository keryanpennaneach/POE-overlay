# Touches du pavé : réponse immédiate, et toujours le bon objet

- **Auteur :** lev0thys
- **Date :** 02/01/2027
- **Issue :** #31

## Ce qui change pour le joueur
Après 1, 2, 3, 4, `*` ou Ctrl+D, l'overlay lit l'objet dès que le jeu l'a copié, au lieu de regarder toutes les 0,5 s. La bulle Alt fait pareil.

Mesuré sous Linux, avec un jeu simulé qui met 40 ms à copier :

| | Avant | Après |
| --- | --- | --- |
| Touche 2, délai médian | 0,45 s | 0,09 s |
| Bulle Alt | 0,29 s | 0,25 s |
| Ancien objet pris pour le nouveau | 12 fois sur 40 | jamais |

## Fichiers touchés
- `live/core.js` : `askCopy`, `takeClip`, `clipSoon` et `setupAlt`

## Risques
- L'objet présent dans le presse-papiers est effacé au moment de la touche, puis remis si le jeu n'a rien copié. Un texte personnel n'est jamais effacé.
- Deux touches à la suite (2 puis 1, Alt puis 2…) : la première relecture a trouvé qu'une touche pouvait être ignorée si l'écart était d'environ 0,75 s. C'est corrigé, et vérifié sur 11 600 suites de touches simulées  avec 1, 2, 3, `*` et Alt : aucune n'est ignorée, et l'ancien texte est toujours remis si rien n'est copié. Avant ce changement, certains écarts en rataient déjà.
- La bulle Alt pouvait ne pas s'ouvrir quand un texte sans rapport était dans le presse-papiers. Corrigé aussi.
- Reste un défaut, déjà présent avant : Ctrl+D sans objet sous la souris, suivi d'une autre touche dans la seconde et demie, peut afficher le prix au lieu de l'action demandée. Alt dans le vide puis Ctrl+D peut ne rien afficher.
- Une touche gardée enfoncée ne lance plus qu'une seule lecture.
- Si le jeu met plus de 0,3 s à copier, on retombe sur l'ancien délai.

## Pas testé en jeu
Le vrai temps de copie du jeu n'est pas connu. À essayer : 1, 2, 3 et `*` sur plusieurs objets à la suite, et Alt.

## Pour annuler
Bouton **Revert** de la pull request, en remettant cette note et en ajoutant celle de l'annulation, puis publier un nouveau numéro si la version est déjà sortie.

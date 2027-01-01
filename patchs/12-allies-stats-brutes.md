# Calculs : Squire et sbires pris en compte, comparaison et recherches sur les stats brutes

- **Auteur :** keryanpennaneach
- **Date :** 01/01/2027
- **Issue :** #12

## Ce qui change pour le joueur
- **Squire du Knight :** nouvel onglet « Squire » dans Équipement. On lui donne les objets lus avec la touche 2 et on coche ses compétences. Dès qu'il a une arme et une attaque, « Où gagner des dégâts », la comparaison, les recherches « À améliorer » et la note se calculent sur lui. On peut forcer « Ton perso » ou « Ton Squire ».
- **Sbires et compagnons :** leurs dégâts sont calculés quand le moteur sait le faire. Sinon l'overlay le dit, sans inventer de chiffre.
- **Stats brutes partout :** la comparaison et toutes les recherches au marché ignorent la qualité et les sockets, pour la pièce portée comme pour les annonces. La ligne de forge compte. Les totaux du perso affichés ailleurs gardent ses runes et sa qualité.
- Le marché ne demande plus le même nombre de sockets. Le site compte qualité et runes dans ses dégâts et ses défenses : chaque annonce lue est donc recalculée en brut avant d'être retenue.

## Fichiers touchés
- `live/pobserver.lua` (nouveau) : version du serveur de calcul avec les alliés. Lancée à la place de celle de `pob/`, qui reste en secours.
- `live/app/allie.js` (nouveau) : page Squire. `live/app/brut.js` (nouveau) : texte d'un objet sans qualité ni runes.
- `live/core.js`, `live/preload.js`, `live/meilleur.js`, `live/tradecheck.js`, `live/app/renderer.js`, `profil.js`, `note.js`, `index.html`, `theme.css`.

## Risques
- Si `live/pobserver.lua` plantait, plus aucun dégât ne s'afficherait (point « PoB » éteint en haut).
- La qualité posée par un catalyseur sur un bijou reste comprise dans la valeur de ses lignes : seule la mention de qualité est ignorée.
- Les dégâts du Squire servent à comparer deux objets : sa survie et le temps où il ne tape pas ne sont pas comptés. Certaines compétences restent à 0 dans le moteur, la page écrit alors « pas calculé par le moteur ».
- Une recherche avec un minimum de dégâts ou de défenses lit jusqu'à 20 annonces au lieu de 10 si les premières ne passent qu'avec leurs runes.

## Pas testé en jeu
Essayé sous Linux avec le vrai moteur, des persos inventés et un faux marché, plus une vraie recherche sous Windows. Pas essayé : un vrai Squire équipé en jeu, un build sbires en jeu.

## Pour annuler
Bouton **Revert** de la pull request, en remettant cette note et en ajoutant celle de l'annulation, puis publier un nouveau numéro si la version est déjà sortie.

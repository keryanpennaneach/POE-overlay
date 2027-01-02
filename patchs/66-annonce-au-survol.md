# Marché : l'objet complet au survol d'une annonce

- **Auteur :** keryanpennaneach
- **Date :** 02/01/2027
- **Issue :** #66

## Ce qui change pour le joueur
Dans les résultats du marché de l'appli (recherche, Suggestion auto, « À améliorer »), passer la souris sur une annonce affiche sa fiche, comme sur le site de trade : propriétés, niveau d'objet, niveau demandé, mods avec leur palier (P8, S3...), total des résistances élémentaires et prix. Elle disparaît quand la souris quitte l'annonce. Aucune recherche de plus n'est envoyée au site : tout vient de l'annonce déjà lue.

Le total des résistances est calculé par l'overlay, sans les runes. Il peut donc différer de celui du site, et la fiche le dit quand une rune donne des résistances.

## Fichiers touchés
`live/app/annonce.js` (nouveau), `live/core.js`, `live/app/renderer.js`, `live/app/index.html`, `live/app/theme.css`, `outils/essai-marche.js`

## Risques
Si le site change le format de ses annonces, une ligne ou un palier peut manquer dans la fiche. La recherche elle-même ne change pas. Une recherche faite avant la mise à jour n'a pas de fiche : il faut la relancer.

## Pas testé en jeu
Le survol sur de vrais résultats dans l'overlay. Testé dans un navigateur, avec une vraie annonce (une épée) notée dans le journal de l'overlay. Les objets corrompus, non identifiés, désacralisés ou qui donnent une compétence n'ont pas été vus avec une vraie annonce.

## Pour annuler
Bouton **Revert** de la pull request, en remettant cette note et en ajoutant celle de l'annulation, puis publier un nouveau numéro si la version est déjà sortie.

# Marché : budget converti, recherche élargie, mods principaux, Currency Exchange

- **Auteur :** keryanpennaneach
- **Date :** 02/01/2027
- **Issue :** #34

## Ce qui change pour le joueur
- **Budget converti.** Un budget ou un prix tapé en chaos (ou divine, regal…) montre toutes les annonces dont le prix, converti au taux de poe.ninja, tient dedans, même vendues en exalted. Chaque annonce affiche son prix converti dans la currency du budget.
- **Recherche élargie.** Moins de 10 résultats : l'overlay baisse les minimums de 20 %, puis demande une stat de moins, puis la moitié, et ajoute la vente en personne. Les annonces exactes restent en tête, les autres sont sous « Recherche élargie », avec ce qui a changé. Le prix, le niveau et le type ne bougent jamais.
- **« À améliorer »** : si moins de 3 annonces sont meilleures que la pièce portée, une deuxième recherche part, sur la défense la plus haute pour une armure, avec des minimums plus bas ailleurs.
- **Bottes** : le formulaire demande la même vitesse que les tiennes. Avant, il demandait 1 % de plus : 30 % devenait 31 %, et aucune botte à 30 % ne sortait.
- **Prix du marché** : les mods qui font le prix sont obligatoires (« +# to Level of… », vitesse des bottes, Spirit, rareté, dégâts des sorts sur une arme de sort ; sinon les deux meilleures lignes de dégâts d'un bijou, de gants ou d'un carquois). Les autres restent en « au moins N ». La bulle affiche les mods obligatoires.
- **Currency Exchange** : touche 3 sur une currency : prix du Currency Exchange (poe.ninja) face aux annonces des joueurs, et où acheter.
- Corrigé : le prix du marché était passé au conseil de la bulle sous forme de texte, pas de nombre.

## Fichiers touchés
Nouveaux : `live/recherche.js`, `outils/essai-marche.js`. Modifiés : `live/core.js`, `live/tradecheck.js`, `live/meilleur.js`, `live/app/renderer.js`, `live/app/icons.js`.

## Risques
- Une recherche avec peu de résultats coûte jusqu'à 3 recherches de plus sur la limite du site (300 par 6 heures). `limite.js` les compte et attend si besoin.
- Le site convertit avec ses propres taux. On lui demande 25 % de marge, puis on trie au taux de poe.ninja : si son taux est encore plus éloigné, une annonce peut manquer.
- Sans taux poe.ninja, l'overlay ne convertit plus et l'écrit : avec un budget en exalted, le site de trade compare les prix lui-même ; dans une autre currency, seules les annonces de cette currency sortent.
- Sous 0,1 exalted l'unité, les deux prix s'affichent mais sans conseil : le site ne dit pas si un prix vaut pour la pile ou pour l'unité.
- Les jewels n'ont pas de mod principal reconnu : toutes leurs lignes sont demandées, puis une de moins.
- Le prix entre joueurs vient des annonces « en personne » de vendeurs connectés. Les offres à moins de 70 % du Currency Exchange ne sont pas demandées : presque toutes des leurres (1 exalted le divine). Un vrai prix aussi bas serait donc manqué. La page d'échange du site demande un compte connecté : l'overlay ne s'en sert pas.

## Pas testé en jeu
Essayé sur le vrai site, sans le jeu : 3 chaos de budget pour des Sandsworn Sandals (30 % de vitesse, 33 % de froid, 180 ES) donne 87 annonces, dont plusieurs à 10 exalted ; une amulette +3 melee donne 5 divine au moins ; un Divine Orb donne 342 exalted au Currency Exchange et 300 entre joueurs. Reste à essayer en jeu : la touche 3 sur une vraie currency, le bouton Hideout d'une annonce élargie, « À améliorer » sur des bottes.

## Pour annuler
Bouton **Revert** de la pull request, en remettant cette note et en ajoutant celle de l'annulation, puis publier un nouveau numéro si la version est déjà sortie.

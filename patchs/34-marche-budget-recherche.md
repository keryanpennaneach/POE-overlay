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
- **Currency Exchange** : touche 3 sur une currency : prix du Currency Exchange (poe.ninja) face aux offres des joueurs, et où acheter.
- Corrigé : le prix du marché était passé au conseil de la bulle sous forme de texte, pas de nombre.

## Fichiers touchés
Nouveaux : `live/recherche.js`, `outils/essai-marche.js`. Modifiés : `live/core.js`, `live/tradecheck.js`, `live/meilleur.js`, `live/app/renderer.js`, `live/app/icons.js`.

## Risques
- Une recherche avec peu de résultats coûte jusqu'à 3 recherches de plus sur la limite du site (300 par 6 heures). `limite.js` les compte et attend si besoin.
- Le site convertit avec ses propres taux. On lui demande 25 % de marge, puis on trie au taux de poe.ninja : si son taux est encore plus éloigné, une annonce peut manquer.
- Sans taux poe.ninja, l'overlay ne convertit plus et l'écrit : avec un budget en exalted, le site de trade compare les prix lui-même ; dans une autre currency, seules les annonces de cette currency sortent.
- Les jewels n'ont pas de mod principal reconnu : toutes leurs lignes sont demandées, puis une de moins.
- Nouvelles adresses du site de trade utilisées : `/exchange` et `/data/static`. Aucun nouveau site. Leur réponse est gardée 3 jours dans `trade-ids.json`, avec les réglages de l'overlay.

## Pas testé en jeu
Essayé dans l'overlay avec un faux site de trade : budget, élargissement, mods obligatoires et comparaison s'affichent. Reste à essayer en jeu : touche 3 sur une vraie currency, le bouton Hideout d'une annonce élargie, « À améliorer » sur des bottes.

## Pour annuler
Bouton **Revert** de la pull request, en remettant cette note et en ajoutant celle de l'annulation, puis publier un nouveau numéro si la version est déjà sortie.

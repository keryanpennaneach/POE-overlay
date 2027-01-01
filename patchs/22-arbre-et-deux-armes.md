# Équipement : l'arbre compte, deux sets d'armes, deux armes à une main

- **Auteur :** keryanpennaneach
- **Date :** 01/01/2027
- **Issue :** #22

## Ce qui change pour le joueur
- **L'arbre est lu.** Le texte de chaque nœud pris (passif, keystone, ascendance) est lu. « Immune to Chaos Damage » compte comme 100 % de résistance chaos, et cette résistance vaut alors 0 dans la note, la comparaison, « À améliorer », le marché et le craft. Si la vie max est fixée à 1, la vie sur le stuff ne vaut plus rien. Une immunité à une altération (poison, saignement) reste à part. Nœud retiré : la stat redevient utile.
- La carte Résistances affiche « immunisé » et dit quel nœud en est la cause.
- **Les résistances ne bougent plus quand on change de zone.** La pénalité suit l'acte le plus avancé déjà visité, pas la zone du moment.
- **Set d'armes 2** : bouton Set 1 / Set 2 dans Équipement > Mon stuff. Chaque set a ses notes, sa comparaison et sa recherche.
- **Deux armes à une main** : la main secondaire accepte une arme, et le choix dans « À améliorer » relance le calcul. La touche 4 équipe dans l'autre main. Une arme à deux mains vide l'autre main.
- **Comparaison** : si deux objets du même type sont portés, le résultat face à chacun est affiché, avec « Équiper là ».

## Fichiers touchés
Nouveaux : `live/app/noeuds.js` (lecture de l'arbre), `live/app/mains.js` (mains et sets). Modifiés : `core.js`, `pobserver.lua`, `preload.js`, `pobcode.js`, `logchars.js`, `tradecheck.js`, et dans `app/` `renderer.js`, `index.html`, `theme.css`, `profil.js`, `echange.js`, `note.js`, `noteui.js`, `items.js`, `craft.js`, `craftpaths.js`. Aussi `outils/essai.js` et `LISEZ-MOI.txt`.

## Risques
- Un nœud écrit autrement que prévu ne serait pas reconnu : la stat resterait comptée comme avant. Les textes de tous les nœuds de la 1.0 ont été passés en revue.
- Le journal du jeu ne dit pas à quel set une compétence est affectée. Une compétence qui marche avec les deux sets est comptée dans le set 1. Les points de passifs propres à un set ne sont pas connus non plus.
- Le jeu ne dit pas de quel set vient un objet scanné : il faut choisir Set 1 ou Set 2 avant. Un oubli range l'arme dans le mauvais set.
- Une campagne jouée après être entré une fois dans une map (celle d'un ami par exemple) garde la pénalité de résistance des maps.
- Giant's Blood n'est connu qu'après le premier calcul : équiper une arme à deux mains juste au lancement peut vider l'autre main. Il suffit de la rescanner.
- Si aucun sort ne tape avec l'arme portée, le gain d'une nouvelle arme s'affiche à 0 %, faute de point de départ.
- Le filtre de loot n'a pas changé : il ne trie pas sur la vie ni sur les résistances.

## Pas testé en jeu
Essayé avec le moteur de calcul et un faux journal (Chaos Inoculation pris puis retiré, deux masses, arc et carquois dans le set 2). Pas encore essayé en jeu : touche 4 pour la deuxième arme, set 2 avec un vrai perso, journal réel d'un perso qui a Chaos Inoculation.

## Pour annuler
Bouton **Revert** de la pull request, en remettant cette note et en ajoutant celle de l'annulation, puis publier un nouveau numéro si la version est déjà sortie.

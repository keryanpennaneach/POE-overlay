# Campagne : chaque étape arrive après la quête qui la débloque

- **Auteur :** keryanpennaneach
- **Date :** 01/01/2027
- **Issue :** #15

## Ce qui change pour le joueur
- Acte 2 : le Trial of the Sekhemas vient maintenant après The Halani Gates. Il n'apparaît sur la Desert Map qu'une fois Jamanra battu, puis Zarka et Asala consultés.
- Les déblocages qui manquaient sont écrits dans la carte de zone, la feuille de route et l'onglet Campagne :
  - acte 1 : parler à Una au Tree of Souls, lui donner Count Lachlann's Ring après le Cemetery ;
  - acte 2 : Risu et Asala avant le Traitor's Passage, Asala avant le Dreadnought ;
  - acte 3 : l'Inscribed Ultimatum de Xyclucian avant le Trial of Chaos, le Large Soul Core pour l'autel de Jungle Ruins ;
  - acte 4 : les Verisium Ingots à Dannig pour libérer Freya, les 3 Tests of Mettle avant les Halls of the Dead, les 3 pièces de l'arme avant Arastas, Rhodri avant Ngakanu ;
  - acte 5 : Valora's Diary pour trouver le Den of Pleasure, Elwynian pour la Blighted Crypt ;
  - acte 6 : le Hooded One et les cocons des rêves.
- Les coches déjà faites sont gardées, y compris celle du Trial, qui a changé de place.

## Fichiers touchés
`live/app/campaign.js`, `live/app/court.js`, `live/app/quest.js`, `live/app/renderer.js` (numéro de coche des étapes déplacées, lignes prouvées par une récompense).

## Risques
Une étape déjà finie peut se rouvrir si une action y a été ajoutée : il suffit de la cocher. Si une étape se coche à la place d'une autre à l'acte 2, le problème vient de `runId` dans `renderer.js`.

## Pas testé en jeu
L'ordre vient de guides 1.0 recoupés (poeguru, rankedboost, pathofexile.gg, ConquestCapped, overgear). Points à confirmer en jeu :
- acte 2 : qui ouvre le Trial. La plupart des guides citent Zarka après Jamanra, d'autres Asala, et ConquestCapped dit que battre Balbala suffit. L'overlay dit de parler aux deux ;
- acte 5 : Valora's Diary avant le Den of Pleasure (KeenGamer ne parle que de l'entrée).

Les guides ne sont pas d'accord non plus sur le moment où le Hooded One est soigné à l'acte 1 : juste après le Tree of Souls, ou après Lachlann (choix retenu).

## Pour annuler
Bouton **Revert** de la pull request, en remettant cette note et en ajoutant celle de l'annulation, puis publier un nouveau numéro si la version est déjà sortie.

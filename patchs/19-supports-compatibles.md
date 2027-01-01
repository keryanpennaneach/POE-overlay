# Gemmes : compétences et supports du guide séparés, supports incompatibles écartés

- **Auteur :** keryanpennaneach
- **Date :** 01/01/2027
- **Issue :** #19

## Ce qui change pour le joueur
- Une compétence que le guide met dans une autre gemme (Molten Forge dans Summon Squire, un sort dans Cast on Critical) est affichée comme une compétence « dans Summon Squire », et plus comme un support.
- Les supports qui vont avec elle sont affichés « pour Molten Forge », et plus « sur Summon Squire ».
- Un support qui sert à deux compétences de la même gemme n'est à tailler qu'une fois.
- Un support ou une compétence du guide qui ne va pas à l'endroit indiqué n'est plus proposé. La note des gemmes dit lequel a été laissé de côté.
- « Meilleurs supports » n'essaie que des supports compatibles avec le sort.
- Vaut pour tous les builds importés. Rien à réimporter.

## Fichiers touchés
`live/app/buildsheet.js`, `live/app/renderer.js`, `live/app/index.html`, et deux nouveaux : `live/app/gemfit.js` (les règles) et `live/app/gemsup.js` (données tirées de Path of Building, refaites par `outils/gen-gemsup.js`).

## Risques
- Si les données de Path of Building se trompent sur une gemme, un bon support serait écarté : on le verrait dans la note des gemmes, « Laissé de côté, car incompatible ». Aucun cas sur 7 vrais fichiers de guide. Pour Summon Squire et Molten Forge, aucun support de la liste de poe2db n'est refusé.
- Path of Building accepte quelques supports de plus que poe2db (3 sur Summon Squire, 21 sur Molten Forge) : un support de trop reste possible.
- Une coche manuelle posée sur « Rapid Attacks I sur Summon Squire » est perdue, car ce support est maintenant rangé sous Molten Forge.
- Nos règles imitent celles de Path of Building sans lancer son moteur : un effet qu'il traite à part pourrait manquer.
- À une nouvelle ligue, `gemsup.js` est à refaire, comme `buildids.js`. Une gemme absente de ces données n'est jamais écartée.

## Pas testé en jeu
- Que Rapid Attacks I se pose bien dans Summon Squire une fois Molten Forge dedans. C'est ce que disent le guide et les règles de Path of Building, pas un essai.

## Pour annuler
Bouton **Revert** de la pull request, en remettant cette note et en ajoutant celle de l'annulation, puis publier un nouveau numéro si la version est déjà sortie.

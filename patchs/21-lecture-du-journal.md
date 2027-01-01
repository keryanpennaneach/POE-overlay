# Lancement : l'overlay ne se fige plus pendant la lecture du journal du jeu

- **Auteur :** lev0thys
- **Date :** 01/01/2027
- **Issue :** #21

## Ce qui change pour le joueur
Au lancement, le journal du jeu (`Client.txt`, 40 Mo au plus) est lu par petits morceaux : la souris et le clavier restent fluides. Recharger la fenêtre ne le relit plus.

Mesuré sous Linux avec un journal inventé de 45 Mo :

| | Avant | Après |
| --- | --- | --- |
| Plus long blocage au lancement | 1,4 s | moins de 0,1 s |
| Les trois fenêtres sont chargées | 3,0 s | 1,1 s |
| Blocage au rechargement de la fenêtre | 1,9 s | aucun |

Corrigé au passage : si tu quittais le jeu dans une map, le temps entre la fin de la partie et le lancement suivant de l'overlay était compté comme du temps de map, ce qui faussait le gain par heure.

## Fichiers touchés
- `live/core.js` : `parse`, `track`, `readLog`, et la nouvelle `readAll`
- `live/logchars.js` : `load` devient `scan` puis `scanned`

## Risques
- L'affichage attend la fin de la première lecture. Si elle échouait, l'overlay s'affiche quand même et dit que le journal est introuvable.
- La zone, les persos et les maps trouvés sont les mêmes qu'avant sur 11 journaux inventés, de 0,05 à 45 Mo (seule différence : la correction du temps de map, car les lignes vides ou sans date sont maintenant ignorées). Un vrai journal peut contenir des lignes que je n'ai pas imaginées.

## Pas testé en jeu
Aucun vrai `Client.txt` n'a été lu. À essayer : lancer l'overlay, vérifier le perso, le niveau et la zone, puis changer de zone.

## Pour annuler
Bouton **Revert** de la pull request, en remettant cette note et en ajoutant celle de l'annulation, puis publier un nouveau numéro si la version est déjà sortie.

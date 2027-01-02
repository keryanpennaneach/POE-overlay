# Builds : bibliothèque commune des guides importés

- **Auteur :** keryanpennaneach
- **Date :** 02/01/2027
- **Issue :** #49

## Ce qui change pour le joueur
- Dans « Changer de build », une « Bibliothèque de builds » liste les guides importés par tous les joueurs, à trier par classe et ascendance. Elle s'ouvre aussi depuis la carte « Nouveau perso ».
- « Choisir » ouvre la page du guide. Il reste à cliquer sur « Download Build File » : la fiche, le filtre et le Build Planner se font ensuite comme pour un lien collé à la main.
- Quand on importe un guide Mobalytics, son lien, sa classe et son ascendance rejoignent la bibliothèque tout seuls. C'est écrit dans la fenêtre et une case permet de le couper. Ni perso, ni compte du jeu, ni fichier ne partent ; le lien peut contenir le pseudo Mobalytics de l'auteur du guide.
- Un build sans lien Mobalytics ou sans classe reconnue n'est pas partagé. Les guides importés avant cette version non plus, sauf si on les réimporte.
- Sans Internet, la dernière liste reste visible et l'envoi attend le prochain lancement.

## Fichiers touchés
`live/biblio.js` et `live/app/biblioui.js` (nouveaux), `live/core.js`, `live/preload.js`, `live/app/buildui.js`, `live/app/index.html`, `live/app/theme.css`, `outils/essai.js`, `LISEZ-MOI.txt`.

Deux adresses nouvelles, avec l'accord de keryanpennaneach : la liste `raw.githubusercontent.com/keryanpennaneach/poe-builds`, et le service `poe-builds.overlay-poe2.workers.dev` (Cloudflare, compte de keryanpennaneach) qui contrôle l'envoi et l'ajoute au dépôt [poe-builds](https://github.com/keryanpennaneach/poe-builds).

## Risques
- La liste est publique et le service ouvert : quelqu'un peut y mettre de faux liens Mobalytics. Le service n'accepte que des liens de builds Mobalytics et s'arrête à 60 ajouts par jour. L'overlay ignore toute ligne qui n'a pas la forme attendue. Pour retirer un build, on efface sa ligne dans `builds.json`.
- La clé GitHub du service, gardée dans Cloudflare, expire le 02/01/2028. Ensuite les envois échouent sans gêner l'overlay (`debug.txt` : « envoi reporté »), et la liste reste lisible.
- Si Mobalytics change ses adresses, les nouveaux guides ne seront plus partagés.

## Pas testé en jeu
- L'import complet d'un vrai guide choisi dans la bibliothèque, sous Windows. Le service réel a été essayé à part, avec un vrai lien ; l'envoi par l'overlay a été essayé avec un réseau simulé.

## Pour annuler
Bouton **Revert** de la pull request, en remettant cette note et en ajoutant celle de l'annulation, puis publier un nouveau numéro si la version est déjà sortie.

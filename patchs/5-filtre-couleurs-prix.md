# Filtre : paliers du build, couleurs, légende et prix poe.ninja

- **Auteur :** keryanpennaneach
- **Date :** 01/01/2027
- **Issue :** #5

## Ce qui change pour le joueur
- Nouvelle page **Filtre** dans l'appli : valeur minimum, couleurs, légende, paliers du build.
- Le filtre suit les niveaux du guide : une arme s'allume 3 niveaux de zone avant son palier et s'éteint 2 niveaux après. Avant, toutes les armes de la campagne étaient allumées dès le début.
- Valeur minimum au choix : 1 Exalted (par défaut), 1 Chaos, 1 Divine ou un montant libre. En dessous, dans les maps : en petit (par défaut), caché, ou comme le filtre de départ. Pendant la campagne, rien n'est caché à cause du prix.
- Couleurs, faisceau et son réglables par catégorie, avec retour à l'origine. La légende suit.
- Les prix sont ceux de poe.ninja, déjà chargés par l'overlay toutes les 30 min : aucune requête en plus. Un objet sans prix fiable garde l'affichage du filtre de départ.
- Un rappel apparaît quand il faut recharger le filtre dans le jeu. L'overlay n'appuie sur rien. Après la flèche ronde, il faut cliquer sur « C'est fait » : le jeu ne dit pas qu'il a relu le même filtre.
- Sans fichier de guide, un bouton permet de créer un filtre d'après l'arme et la classe.

## Fichiers touchés
- `live/filtre.js` (nouveau) : prix, catégories, couleurs, contrôle de la syntaxe, légende.
- `live/app/filtreui.js` (nouveau) : la page et le rappel.
- `live/poser.js`, `live/app/pose.js` : paliers et écriture du filtre.
- `live/core.js`, `live/preload.js`, `live/app/buildui.js`, `live/app/renderer.js`, `live/app/index.html`, `live/app/theme.css`, `live/app/icons.js` : branchement et affichage.

## Fichier écrit en plus
`filtre-prix.json`, dans le dossier de réglages de l'overlay (`%APPDATA%`) : les derniers prix publics, pour avoir un filtre juste dès le lancement. Rien de privé.

## Risques
- Une seule ligne fausse empêche le jeu de charger un filtre. L'overlay contrôle chaque ligne avant d'écrire : en cas de doute il retire la partie prix, ou n'écrit rien. Si le jeu refuse quand même, la page Filtre le dit.
- Le jeu ne donne au filtre que le niveau de la zone, pas celui du perso.
- Plusieurs uniques peuvent partager une base : ils sont marqués « Unique à identifier ». Un rare n'a pas de prix avant d'être identifié.
- Les filtres que l'overlay a déjà écrits sont refaits au premier lancement. Un filtre modifié à la main n'est jamais remplacé.

## Pas testé en jeu
Rien de ce filtre n'a été chargé dans le vrai jeu : ni la syntaxe, ni les couleurs à l'écran, ni la détection « filtre chargé » d'après le fichier de réglages. Testé avec un faux jeu, de vrais prix poe.ninja et plusieurs builds (Duelist Knight, Huntress à minions, Ice Shot Deadeye, Eviscerate).

## Pour annuler
Bouton **Revert** de la pull request, en remettant cette note et en ajoutant celle de l'annulation, puis publier un nouveau numéro si la version est déjà sortie. Les réglages ajoutés dans `config.json` et le fichier `filtre-prix.json` sont alors ignorés.

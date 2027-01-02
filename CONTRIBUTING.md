# Travailler à plusieurs sur l'overlay

Ce guide vaut pour les trois membres de l'équipe et pour leur Claude.

**À savoir avant tout :** `LANCER.bat` installe chez tout le monde la version publiée sur `main`, et une nouvelle installation télécharge `main` tel quel. `main` doit donc toujours marcher.

## Les règles

1. **On réserve avant de commencer.** Une tâche = une issue, assignée à une seule personne. Pas d'issue à ton nom, pas de code.
2. **On ne pousse jamais sur `main`.** Une tâche = une branche = une pull request, avec un seul sujet.
3. **Claude vérifie tout, personne n'approuve à la main.** Une pull request est fusionnée quand les vérifications automatiques et la relecture par un autre Claude passent.
4. **Une pull request normale ne touche pas à la version** : ni `live/VERSION.txt`, ni `mise-a-jour/`. La publication se fait à part (voir plus bas). Sinon, deux pull requests ouvertes en même temps entrent toujours en conflit sur le zip.
5. **Chaque changement laisse une note de patch** dans `patchs/`, pour savoir qui a changé quoi.
6. **Rien de privé dans le dépôt**, car il est public : pas de mot de passe, de cookie, de clé, d'adresse e-mail, de `Client.txt` ni de chemin avec ton nom Windows.

## Où on se parle

Chaque chose a une seule place. On peut discuter ailleurs (Discord, en vocal), mais ce qui compte finit ici, sinon le troisième et les Claude ne le savent pas.

| Quoi | Où |
| --- | --- |
| Un bug | Issue « Problème » |
| Un retour après avoir joué, une idée | Issue « Retour de jeu ou idée », sans personne assignée |
| Qui fait quoi | Les [issues assignées](https://github.com/keryanpennaneach/POE-overlay/issues?q=is%3Aissue+is%3Aopen+assignee%3A*) : pas d'autre liste à tenir |
| Un avis sur un changement | La pull request, ou une issue si elle est déjà fusionnée |
| Un choix qui engage tout le monde | Une issue, puis une ligne dans [`DECISIONS.md`](DECISIONS.md) |

- **Une idée n'est pas une tâche.** Chacun met 👍 ou 👎 sur l'issue. Celui qui veut la faire se l'assigne.
- **Un changement ordinaire ne se vote pas** : on le fait. Deux avis sur trois ne servent que pour un choix qui engage tout le monde, comme supprimer une fonction. Sans accord, on garde ce qui existe.
- **Un sujet par issue**, et on ferme celles qu'on ne fera pas, avec une phrase pour dire pourquoi.

## Faire un changement

**On ne relit que ce qui a changé.** Si `main` n'a pas bougé depuis ta dernière lecture, inutile de relire les règles, les notes ou le code que tu connais.

| Moment | Ce qu'on regarde |
| --- | --- |
| Nouveau sujet | Les nouveautés de `main`, puis les titres des issues et pull requests ouvertes |
| Suite du même sujet | Rien : même issue, même branche |
| Avant d'ouvrir la pull request, puis avant de fusionner | Si `main` a changé un fichier que tu changes aussi |

### 1. Vérifier et réserver
- Regarde si `main` a bougé depuis le dernier commit que tu as lu :
```
git fetch origin main
git diff --name-only --diff-filter=A <dernier commit lu> origin/main -- patchs
git diff --stat <dernier commit lu> origin/main -- CONTRIBUTING.md CLAUDE.md REVIEW.md DECISIONS.md
```
- S'il a bougé, lis seulement les nouvelles notes de [`patchs/`](patchs), et les règles si elles ont changé. N'ouvre le détail d'un changement que s'il touche tes fichiers ou s'il est risqué.
- Dans tous les cas, regarde les titres des [issues ouvertes](https://github.com/keryanpennaneach/POE-overlay/issues) et les [pull requests ouvertes](https://github.com/keryanpennaneach/POE-overlay/pulls) : le travail en cours ne se voit pas sur `main`.
- Le sujet y est déjà : parle avec la personne assignée, n'ouvre pas de doublon.
- Il n'y est pas : crée une issue (modèle « Tâche »), indique les fichiers que tu penses toucher et assigne-toi.
- Deux personnes ont réservé la même chose : la première issue créée gagne, l'autre est fermée avec l'étiquette `duplicate`.
- Une tâche prise dans les mêmes fichiers (surtout `live/core.js`, `live/app/renderer.js`, `live/app/index.html` et `live/app/theme.css`) : mettez-vous d'accord sur qui passe en premier.
- Tu abandonnes : retire ton nom de l'issue pour la libérer.

### 2. Créer la branche
```
git fetch origin main
git switch -c craft-budget-max origin/main
```
Donne-lui un nom court qui dit le sujet. Les branches `claude/...` créées par Claude conviennent aussi.

### 3. Commits et push
- Vise petit, si possible moins de 120 lignes : sur les premières pull requests, c'était environ 7 minutes jusqu'à la fusion, contre 17 au-dessus. Découpe un gros sujet en étapes qui marchent chacune seule, et termine une tâche avant d'en réserver une autre.
- Un commit = un changement qui se comprend seul. Message en français : `Zone : ce qui change`, par exemple `Craft : budget max dans la currency choisie`.
- Pousse souvent, pour que les autres voient où tu en es : `git push -u origin craft-budget-max`.
- Jamais de `push --force` sur la branche de quelqu'un d'autre.

### 4. Écrire la note de patch
Copie `patchs/MODELE.md` vers `patchs/<numéro de l'issue>-<sujet>.md`, par exemple `patchs/12-budget-craft.md`, et remplis-la dans la même pull request. Un fichier par changement : les notes n'entrent donc jamais en conflit. Ne modifie pas la note de quelqu'un d'autre.

Le titre, l'auteur et la ligne « Type » sont affichés aux joueurs dans la page « Nouveautés » de l'overlay : écris un titre qui se comprend sans connaître le code.

### 5. Ouvrir la pull request
- Ouvre-la en brouillon dès que le travail prend forme, avec `Closes #12` (le numéro de l'issue) dans la description. L'issue se fermera toute seule à la fusion.
- Juste avant, regarde si `main` a changé des fichiers que tu changes aussi :
```
git fetch origin main
comm -12 <(git diff --name-only HEAD...origin/main | sort) <(git diff --name-only origin/main...HEAD | sort)
```
- **Rien ne s'affiche** : ne fusionne pas `main` dans ta branche. À chaque push, GitHub teste ta pull request avec le `main` du moment. S'il avance ensuite, les essais refaits sur `main` après la fusion prennent le relais.
- **Un fichier s'affiche, ou GitHub signale un conflit** : lis les notes concernées, fusionne `main` dans ta branche et reteste.
- **Une publication** reprend toujours le dernier `main`, sinon son zip serait incomplet.
- En cas de conflit, garde le travail des deux. Si tu hésites, demande à l'auteur de l'autre partie.
- Écris dans la description comment l'essayer en deux ou trois étapes, avec une capture si l'écran change.

### 6. Vérifier et fusionner
Personne n'a besoin d'approuver. Claude fusionne lui-même quand ces trois points sont remplis :

1. **Les vérifications automatiques passent** sur le dernier commit.
2. **Un Claude qui n'a pas écrit le changement l'a relu** en suivant [`REVIEW.md`](REVIEW.md), sans point bloquant restant. Le résultat est en commentaire de la pull request.
3. **Ce qui n'est pas testé en jeu est écrit** dans la note de patch.

Lance la relecture dès l'ouverture, en même temps que les vérifications, sans attendre leur résultat. Elle est courte ou complète selon le risque : `REVIEW.md` dit laquelle.

Juste avant de fusionner, refais le contrôle des fichiers en commun. S'il n'y en a pas, fusionne directement, sauf pour une publication, qui reprend toujours `main`. S'il y en a, fusionne `main` dans ta branche et fais relire seulement cette reprise.

**Les vérifications repassent sur `main` après chaque fusion.** Si elles échouent, celui qui vient de fusionner les relance une fois. Si elles passent, l'essai est instable : il ouvre une issue « Problème » et le travail continue. Si elles échouent encore, on ne fusionne plus que la réparation, et on ne publie pas avant.

Fusionne avec **Squash and merge**, puis supprime la branche.

**Ce que les vérifications automatiques testent vraiment**

| Testé à chaque pull request | Pas testé |
| --- | --- |
| Le code se lit sans erreur de syntaxe | Le vrai jeu, son journal réel, la fenêtre par-dessus le jeu |
| L'overlay se lance sous Windows et Linux, avec un faux journal de jeu | Le pavé numérique et la touche Alt |
| Chaque page et chaque onglet s'ouvre sans erreur et n'est pas vide, avec un perso de niveau 2, un build et une paire de bottes | Si un conseil, un prix ou un calcul est juste |
| La zone et le niveau sont reconnus, un objet copié est équipé puis comparé | poe.ninja, le site de trade, Mobalytics |
| L'installation, puis la mise à jour par `outils/lancer.ps1`, sous Windows | Path of Building, un perso avancé, les autres builds |
| La note de patch, la version, et l'absence de données privées évidentes | Si l'écran est lisible et agréable |

**Quand seul le jeu peut le dire**, Claude fusionne quand même si tout le reste passe, et l'écrit dans « Pas testé en jeu ». Le changement attend alors un essai avant la prochaine publication.

**Claude demande d'abord** :
- à la personne qui le fait travailler, pour contacter un nouveau site ou toucher aux fichiers du jeu ;
- à l'auteur, pour annuler son travail ;
- à l'équipe, dans une issue (deux avis sur trois), pour supprimer une fonction.

## Quand quelque chose casse
1. **Cherche le changement suspect** dans les notes, puis dans l'historique : `git log --oneline -- live/app/craft.js`.
2. **Dis si c'est prouvé ou seulement probable.** C'est prouvé si le problème est absent juste avant ce changement et présent juste après, ou si la ligne fautive en vient.
3. **Regarde si une issue en parle déjà.** Sinon, ouvre « Problème : ... » (modèle « Problème ») avec les étapes, le lien du patch suspect et le login de son auteur. On décrit les faits, on ne cherche pas un coupable.
4. **L'auteur du patch répare**, sauf si vous vous mettez d'accord autrement. Personne n'annule le travail d'un autre sans son accord.
5. La note de la réparation indique le patch réparé, à la ligne « Répare ».

## Essayer une branche sur Windows
1. Sur GitHub, choisis la branche, puis **Code** > **Download ZIP**, et extrais-la dans un dossier à part.
2. Ferme l'overlay s'il est ouvert, puis double-clique sur `LANCER.bat`.

La branche doit avoir la même version que `main`. Sinon `LANCER.bat` remplace ses fichiers par la version publiée : il faut alors y fusionner `main` d'abord.

## Publier une version
Fusionner ne suffit pas : ceux qui ont déjà l'overlay ne reçoivent rien tant qu'une version n'est pas publiée.

1. Vérifie qu'aucune autre publication n'est ouverte, puis réserve-la avec une issue « Publier la version 1.13 ».
2. La personne qui demande la publication essaie en jeu un `main` à jour avec la liste ci-dessous. Claude lui donne la liste, puis crée la branche `version-1.13`.
3. Lance `python outils/publier.py 1.13`. Le script écrit la version et la page « Nouveautés » (`live/app/nouveautes.js`, depuis les notes de patch), refait le zip et sa somme de contrôle.
4. Ouvre une pull request « Version 1.13 : résumé » qui ne contient que ça. Sa description résume les notes de patch ajoutées depuis la version précédente, avec leurs auteurs. Pour les lister (avant d'enregistrer la nouvelle version) :
   ```
   git log -1 --format=%H -- mise-a-jour/version.json
   git diff --name-only --diff-filter=A <commit affiché> HEAD -- patchs
   ```
   Une publication n'a pas besoin de sa propre note.
5. Si une autre pull request est fusionnée entre-temps, fusionne `main` dans la branche et relance le script.

6. Après la fusion, lance `LANCER.bat` sur une installation de la version précédente : elle doit se mettre à jour et s'ouvrir.

**À essayer en jeu avant de publier** (coche dans la pull request, et dis ce que tu n'as pas pu faire) :
- [ ] L'overlay s'ouvre, reconnaît le perso et la zone
- [ ] Pavé numérique : 0 (appli), 1 (équiper), 2 (comparer), 3 (prix)
- [ ] Alt maintenu sur un objet : la bulle s'affiche
- [ ] Les pages Craft et marché s'ouvrent
- [ ] Ce que les notes de patch marquent « pas testé en jeu »

Ne modifie jamais `mise-a-jour/` à la main.

**Une version publiée est cassée ?** Avec l'accord de son auteur, annule le changement fautif par une pull request (bouton **Revert** : remets la note d'origine qu'il efface, et ajoute la tienne), puis publie un nouveau numéro. Ne reprends jamais un numéro déjà utilisé : le lanceur compare seulement les versions et ne verrait pas la correction.

## Où se trouve quoi

| Chemin | Contenu |
| --- | --- |
| `live/` | Le code de l'overlay : `core.js` (programme), `preload.js`, `app/` (l'interface) |
| `live/filtre/` | Base du filtre de loot |
| `outils/lancer.ps1` | Installation et mise à jour, lancé par `LANCER.bat` |
| `outils/essai.js` | Essai automatique : lance l'overlay avec un faux journal de jeu |
| `REVIEW.md` | Ce que vérifie la relecture avant fusion |
| `outils/publier.py` | Vérification et publication (Python 3, et Node pour vérifier la syntaxe) |
| `DECISIONS.md` | Les choix qui engagent tout le monde, et pourquoi |
| `patchs/` | Une note par changement : auteur, effets, risques, comment annuler |
| `mise-a-jour/` | La version publiée, créée par le script |
| `installation/` | Le programme Electron et Path of Building, 145 Mo : n'y touche que si c'est l'objet de la tâche |
| `LISEZ-MOI.txt` | Mode d'emploi des joueurs, à mettre à jour si l'usage change |

`LANCER.bat`, `outils/lancer.ps1` et `LISEZ-MOI.txt` ont des fins de ligne Windows (CRLF), et les deux derniers un BOM UTF-8. Garde-les, sinon les accents ou le lancement peuvent casser.

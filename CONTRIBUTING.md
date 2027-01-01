# Travailler à plusieurs sur l'overlay

Ce guide vaut pour les trois membres de l'équipe et pour leur Claude.

**À savoir avant tout :** `LANCER.bat` installe chez tout le monde la version publiée sur `main`, et une nouvelle installation télécharge `main` tel quel. `main` doit donc toujours marcher.

## Les règles

1. **On réserve avant de commencer.** Une tâche = une issue, assignée à une seule personne. Pas d'issue à ton nom, pas de code.
2. **On ne pousse jamais sur `main`.** Une tâche = une branche = une pull request, avec un seul sujet.
3. **Un autre membre valide** avant la fusion.
4. **Une pull request normale ne touche pas à la version** : ni `live/VERSION.txt`, ni `mise-a-jour/`. La publication se fait à part (voir plus bas). Sinon, deux pull requests ouvertes en même temps entrent toujours en conflit sur le zip.
5. **Rien de privé dans le dépôt**, car il est public : pas de mot de passe, de cookie, de clé, d'adresse e-mail, de `Client.txt` ni de chemin avec ton nom Windows.

## Faire un changement

### 1. Vérifier et réserver
- Regarde les [issues ouvertes](https://github.com/keryanpennaneach/POE-overlay/issues) et les [pull requests ouvertes](https://github.com/keryanpennaneach/POE-overlay/pulls).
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
- Un commit = un changement qui se comprend seul. Message en français : `Zone : ce qui change`, par exemple `Craft : budget max dans la currency choisie`.
- Pousse souvent, pour que les autres voient où tu en es : `git push -u origin craft-budget-max`.
- Jamais de `push --force` sur la branche de quelqu'un d'autre.

### 4. Ouvrir la pull request
- Ouvre-la tôt, en brouillon, avec `Closes #12` (le numéro de l'issue) dans la description. L'issue se fermera toute seule à la fusion.
- Avant de demander une validation, récupère le dernier `main` et vérifie :
```
git fetch origin main
git merge origin/main
python outils/publier.py --verifier
```
- En cas de conflit, garde le travail des deux. Si tu hésites, demande à l'auteur de l'autre partie.
- Essaie l'overlay en jeu (voir ci-dessous), ou écris clairement que ce n'est pas testé.

### 5. Valider et fusionner
- Un autre membre lit, essaie si possible, puis approuve.
- Fusionne avec **Squash and merge**, puis supprime la branche.

## Essayer une branche sur Windows
1. Sur GitHub, choisis la branche, puis **Code** > **Download ZIP**, et extrais-la dans un dossier à part.
2. Ferme l'overlay s'il est ouvert, puis double-clique sur `LANCER.bat`.

La branche doit avoir la même version que `main`. Sinon `LANCER.bat` remplace ses fichiers par la version publiée : il faut alors y fusionner `main` d'abord.

## Publier une version
Fusionner ne suffit pas : ceux qui ont déjà l'overlay ne reçoivent rien tant qu'une version n'est pas publiée.

1. Vérifie qu'aucune autre publication n'est ouverte, puis réserve-la avec une issue « Publier la version 1.13 ».
2. Depuis un `main` à jour qui a été essayé en jeu, crée la branche `version-1.13`.
3. Lance `python outils/publier.py 1.13`. Le script écrit la version, refait le zip et sa somme de contrôle.
4. Ouvre une pull request « Version 1.13 : résumé » qui ne contient que ça, avec la liste des nouveautés.
5. Si une autre pull request est fusionnée entre-temps, fusionne `main` dans la branche et relance le script.

Ne modifie jamais `mise-a-jour/` à la main.

**Une version publiée est cassée ?** Annule le changement fautif par une pull request (bouton **Revert**), puis publie un nouveau numéro. Ne reprends jamais un numéro déjà utilisé : le lanceur compare seulement les versions et ne verrait pas la correction.

## Où se trouve quoi

| Chemin | Contenu |
| --- | --- |
| `live/` | Le code de l'overlay : `core.js` (programme), `preload.js`, `app/` (l'interface) |
| `live/filtre/` | Base du filtre de loot |
| `outils/lancer.ps1` | Installation et mise à jour, lancé par `LANCER.bat` |
| `outils/publier.py` | Vérification et publication (Python 3, et Node pour vérifier la syntaxe) |
| `mise-a-jour/` | La version publiée, créée par le script |
| `installation/` | Le programme Electron et Path of Building, 145 Mo : n'y touche que si c'est l'objet de la tâche |
| `LISEZ-MOI.txt` | Mode d'emploi des joueurs, à mettre à jour si l'usage change |

`LANCER.bat`, `outils/lancer.ps1` et `LISEZ-MOI.txt` ont des fins de ligne Windows (CRLF), et les deux derniers un BOM UTF-8. Garde-les, sinon les accents ou le lancement peuvent casser.

# Overlay Path of Exile 2

Dépôt public partagé par trois personnes, chacune avec son Claude. Les règles communes sont ici, suis-les :

@CONTRIBUTING.md

## En plus, pour Claude

Tu fais tout le travail GitHub toi-même, sans attendre qu'on te le demande : issue, branche, commits, note de patch, push, pull request, réponses aux commentaires et fusion.

- **Avant chaque tâche**, lis les notes récentes de `patchs/` et résume à la personne, en quelques lignes, ce que les autres ont changé.
- **Avant d'écrire du code**, lis les issues ouvertes, les pull requests ouvertes et leurs fichiers modifiés. Si le sujet est déjà pris, ou si une pull request touche aux mêmes fichiers, dis-le à la personne avec le lien avant de commencer.
- Sinon, crée l'issue, assigne-la au compte GitHub de la personne qui te fait travailler, puis commence.
- Repars toujours du dernier `origin/main`, même si tu connais déjà le projet : les autres ont pu avancer.
- Ne pousse jamais sur `main`, même si GitHub l'accepte.
- Suis ta pull request jusqu'au bout : corrige les vérifications en échec et les conflits, réponds aux commentaires.
- Fusionne-la dès qu'un autre membre a approuvé son dernier état et que la vérification passe. L'approbation vient d'une personne : n'approuve jamais à sa place, et ne fusionne jamais sans elle.
- Écris la note de patch de chaque changement, avec le login de la personne qui te fait travailler comme auteur. Sois franc sur les risques et sur ce qui n'est pas testé.
- Quand quelque chose casse, suis « Quand quelque chose casse » : n'accuse jamais un patch sans dire si c'est prouvé ou seulement probable.
- Ne modifie pas la branche ou la pull request d'un autre membre sans son accord.
- Lance `python3 outils/publier.py --verifier` avant chaque push. Il ne remplace pas un essai en jeu : dis ce que tu n'as pas pu tester.
- Ne publie une version que si la personne te le demande clairement.
- Réponds, commente et écris les textes de l'interface en français. Le jeu, lui, est lu en anglais.

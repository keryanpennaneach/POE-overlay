# Relire une pull request

Personne ne valide à la main : cette relecture et les vérifications automatiques sont les seules barrières avant `main`. Elle est faite par un Claude qui n'a pas écrit le changement et ne connaît pas la conversation d'où il vient. Il lit, il ne modifie rien.

## Ce qu'il reçoit
Le numéro de la pull request, son issue, et ce fichier. Pas d'explication de l'auteur en plus : si le changement ne se comprend pas sans, c'est un problème à signaler.

## Courte ou complète
**Complète** dès qu'un de ces points est vrai :
- le changement touche un calcul, une note ou un conseil, le lancement ou la fermeture, les touches, la sauvegarde du stuff ou des réglages, les fichiers du jeu, ou un site contacté (poe.ninja, site de trade officiel, Mobalytics) ;
- il touche `live/core.js`, `live/preload.js`, `outils/`, `.github/` ou les règles de l'équipe (`CLAUDE.md`, `CONTRIBUTING.md`, `REVIEW.md`, `DECISIONS.md`) ;
- il change plus de 120 lignes, sans compter les données générées ni la note de patch.

**Courte** sinon : un texte, une couleur, une mise en page, une petite correction d'affichage. Le relecteur lit les lignes modifiées et ce qui les utilise, vérifie les cinq points ci-dessous sur ces lignes, et ne relance pas les essais que GitHub fait déjà.

En cas de doute, elle est complète. Le relecteur peut passer de courte à complète, jamais l'inverse.

## Ce qu'il vérifie
1. **Le but** : le changement fait ce que demande l'issue, et rien d'autre.
2. **Les bugs** : il lit le code autour, pas seulement les lignes modifiées. Cas à penser : aucun build, perso neuf, sans Internet, objet inconnu, ancien `config.json`, mode appli et mode jeu.
3. **Le travail des autres** : rien n'est perdu ni refait en double, et rien ne contredit `DECISIONS.md` ou un changement récent de `main`.
4. **La sécurité** : aucun nouveau site contacté, aucune lecture ou écriture de fichier en plus, aucune commande lancée, sauf si l'issue le demande. Les limites du site de trade restent respectées. Rien de privé.
5. **La note de patch** : vraie et complète, surtout les risques et ce qui n'est pas testé en jeu.

## Ce qu'il répond
Pour chaque problème : le fichier, la ligne, ce qui se passe en jeu, et comment il l'a vérifié.

- **Bloquant** : bug, perte de travail, sécurité, règle non suivie, note fausse. À corriger avant de fusionner.
- **Remarque** : tout le reste. Ne bloque jamais. Pas de remarque de style.

Ne rien trouver est une bonne réponse : il n'invente pas de problème.

## Après
L'auteur corrige tous les points bloquants en une fois, puis fait relire les corrections, et elles seules. Il publie le résultat en commentaire de la pull request : le commit relu, courte ou complète, le verdict, les points trouvés et ce qui a été corrigé. Au bout de trois tours sans accord, il s'arrête et explique le désaccord à la personne.

# Note : une place libre a de la valeur

- **Auteur :** keryanpennaneach
- **Date :** 01/01/2027
- **Issue :** #10

## Ce qui change pour le joueur
- La note sur 100 a deux parts : ce que l'objet donne maintenant, et son potentiel (ce que ses places libres valent si on le craft). Les deux sont écrites dans la bulle Alt et dans le détail de la note, et séparées dans la barre et le cercle.
- Une place libre vaut plus sur une bonne base, sur un objet de haut niveau et à côté de bonnes lignes. Elle ne vaut rien sur un objet corrompu, sanctifié ou copié au miroir.
- Exemple, arc au niveau d'objet 82 : base parfaite bleue avec un T1 parfait = 85 (35 maintenant, 50 de potentiel). Le même corrompu = 35. Le même T1 sur la pire base = 20.
- « À améliorer » trie les pièces sur la part « maintenant ».
- Les objets blancs ont maintenant une note.
- Bulle Alt : un objet à fort potentiel sort « À crafter » quand le craft est assez sûr, sinon « À garder » ou « À vendre ». Pour décider s'il faut porter un objet sans calcul de dégâts, seule la part « maintenant » compte.

## Fichiers touchés
`live/app/note.js`, `live/app/noteui.js`, `live/app/conseil.js`, `live/app/renderer.js`, `live/app/theme.css`

## Risques
- Les poids et le rabais du potentiel sont notre jugement, pas des chiffres du jeu. Si une note paraît absurde, ouvrir « Pourquoi N/100 ? » pour voir la ligne en cause.
- Les notes des objets avec des places libres montent, parfois beaucoup : 35 à 85 pour l'exemple, 42 à 62 pour un rare à deux lignes moyennes. Elles ne se comparent pas à celles de la version précédente.
- Un objet copié sans le détail des lignes (touches 1, 2 et 3) peut avoir une « ligne non reconnue » : elle compte zéro, sa note est donc un peu plus basse que dans la bulle Alt.

## Pas testé en jeu
La bulle Alt, la comparaison et la page Équipement avec ces nouvelles notes. Vérifié seulement hors du jeu, avec de vrais objets copiés et des objets fabriqués.

## Pour annuler
Bouton **Revert** de la pull request, en remettant cette note et en ajoutant celle de l'annulation, puis publier un nouveau numéro si la version est déjà sortie.

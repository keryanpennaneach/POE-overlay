# Craft : bouton Actualiser, chemins avec omens, corruption en dernier

- **Auteur :** keryanpennaneach
- **Date :** 02/01/2027
- **Issue :** #44

## Ce qui change pour le joueur
Dans la page Craft :
- Changer les stats visées ne recalcule plus tout de suite. Un bouton « Actualiser » apparaît, avec « Annuler mes changements » à côté.
- Deux chemins s'ajoutent quand ils ont un sens : « Suffixes d'abord » (ou « Préfixes d'abord »), qui commence par une essence du côté le plus important, et sa version avec des omens qui choisissent le côté. « Commencer par » permet de choisir le côté soi-même.
- Chaque chemin affiche son coût, ses chances, et combien de fois il fait perdre une bonne ligne. Si aucun omen ne rentre dans le budget, c'est écrit avec le prix du premier.
- La corruption est une dernière étape à part, facultative, avec un avertissement et la liste de ce qui peut arriver. Elle n'est jamais conseillée ni comptée dans le coût.
- Avec un gros budget et des stats choisies à la main, la page propose un chemin au lieu de s'arrêter sur « Presque aucune chance ».

## Fichiers touchés
`live/app/craft.js`, `live/app/craftpaths.js`, `live/app/theme.css` (fin du fichier)

## Risques
- Le chemin conseillé peut changer : il tient maintenant un peu compte du côté le plus important, sur la page Craft seulement.
- La bulle Alt peut montrer deux chemins proches qui ne diffèrent que par un omen.
- Le côté le plus important vient des notes de l'overlay, pas du jeu.
- Le jeu ne publie pas les chances : toutes les lignes possibles ont la même dans le calcul.
- La liste des résultats de la Vaal Orb vient de sites de joueurs écrits avant la 1.0.

## Pas testé en jeu
Tout : essayé seulement avec des objets inventés et des prix inventés.

## Pour annuler
Bouton **Revert** de la pull request, en remettant cette note et en ajoutant celle de l'annulation, puis publier un nouveau numéro si la version est déjà sortie.

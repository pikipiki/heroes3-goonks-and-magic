# États visuels des filtres de scénario

Le contrat monte le vrai filtre du catalogue sur deux cartes fictives. Il compare le filtre fermé, la sélection de taille, la recherche vide et la remise à zéro avec retour du focus. La comparaison part de la dernière publication Pages. Le témoin vise le filtre réel et son contrôle MUI dans ce montage ciblé. Il reste à rattacher les scénarios d’intégration hébergée du catalogue.

La première comparaison s’arrêtait avant les captures. La page emploie la classe goonk-mobile du shell qui rend le panneau visible et le balisage de la sélection de carte.

Le montage voit bien l’option XL, mais le panneau sous-jacent intercepte le pointeur à 320 pixels. Le contrat de navigation clavier sélectionne cette option et mesure la recherche et la remise à zéro. Le cas du pointeur reste à vérifier dans le catalogue assemblé.

Le montage précédent ouvrait le dialogue natif sans son adaptateur de modalité MUI. Le test ouvre maintenant le sélecteur par sa fabrique de lobby réelle, qui garde l’API native et laisse MUI gérer la pile, le pointeur et le focus.

Les 64 parcours sont réussis et 63 paires sont identiques. La paire WebKit anglaise à 716 pixels diffère par le défilement après retour du focus. Le rejeu cible uniquement cette paire, vérifie le focus et remonte par une action de défilement observable avant la capture.

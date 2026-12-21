# Démontage natif de la zone d’actions

La CI 50882441078 à 8d0229db a confirmé le démontage, trois cycles de fermeture et réouverture dans Chromium et WebKit et 96 comparaisons d’équipement sans différence par rapport à la dernière publication Pages réussie. Le rapport retire une suppression du dock et deux diagnostics du test DOM.

Ce suivi applique le résultat exact au manifeste puis mesure le fichier modifié avec les tests DOM. Le contrat DOM ajoute le cas du déclencheur retiré par son propriétaire et la conservation d’un rôle natif autre que menuitem. Les sources du dock et du scénario Playwright restent identiques à la preuve visuelle. La branche ne publie pas le jeu.

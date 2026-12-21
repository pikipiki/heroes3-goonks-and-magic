# Démontage natif de la zone d’actions

Le déclencheur « Plus » était masqué en repassant sous le seuil. Le dock restitue désormais les boutons déplacés, retire leur rôle de menu et détruit le menu MUI avant de retirer son déclencheur. Le contrat DOM conserve l’identité des boutons et vérifie la déconnexion du déclencheur, puis la création d’un nouveau déclencheur à la réouverture. Le manifeste ESLint retire une suppression ciblée.

Ce lot ne convertit aucun fichier en TypeScript. Le premier essai s’est arrêté sur les suppressions ESLint d’autres fichiers, puisque seules deux sources étaient lintées. Le lint ciblé filtre désormais la référence aux fichiers analysés et exige toujours zéro suppression pour le dock. Le workflow ajoute trois cycles Playwright et une matrice équipement comparée au dernier déploiement Pages réussi. La branche ne déclenche aucun déploiement.

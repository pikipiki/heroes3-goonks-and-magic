# Démontage natif de la zone d’actions

Le déclencheur « Plus » était masqué en repassant sous le seuil. Le dock restitue désormais les boutons déplacés, retire leur rôle de menu et détruit le menu MUI avant de retirer son déclencheur. Le contrat DOM conserve l’identité des boutons et vérifie la déconnexion du déclencheur, puis la création d’un nouveau déclencheur à la réouverture. Le manifeste ESLint retire une suppression ciblée.

Ce lot ne convertit aucun fichier en TypeScript. Le contrat DOM et le lint sont à vérifier dans ce run. Les comparaisons réelles devront utiliser le dernier déploiement Pages réussi avant tout rapprochement avec G4. La branche ne déclenche aucun déploiement.

# Contrat de la commande de lint

La commande exacte est invoquée dans un dépôt Git temporaire avec ESLint réel et les règles du projet. Les scénarios couvrent la référence absente, l’adoption de règles, les augmentations de dette, les diagnostics sur les changements et le comportement du sous-processus. Le scénario d’erreur de syntaxe exige le statut 2 observé quand la panne de parsing rend les suppressions précédentes inutilisées. Aucun fichier du jeu et aucun seuil ne sont modifiés.

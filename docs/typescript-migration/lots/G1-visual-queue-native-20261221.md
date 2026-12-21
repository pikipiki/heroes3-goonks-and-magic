# Qualification native de la file visuelle

Le scénario exerce la file sans capture dans un cache jetable. Il vérifie la planification à sec, les rapports et la reprise avec un job de commande borné. Les profils de planification utilisent le dépôt réel et la référence HEAD de ce candidat. Le complément mesure un rapport en échec, un fichier neutre et une vraie paire Chromium sur le menu d’accueil. Les données de file synthétiques ne constituent ni une baseline ni une preuve visuelle.

La paire Chromium utilise une référence reconstruite en CI dans un checkout Git détaché au SHA exact. La construction de la référence appelle directement le script Node du projet avec les dépendances épinglées du même SHA. Cet appel évite la réinstallation implicite observée lors de pnpm run dans l’arbre de référence.

Le rapport V8 natif reste une mesure diagnostique jusqu’à examen des coordonnées et intégration dans le candidat cumulatif. Aucun déploiement n’est déclenché.

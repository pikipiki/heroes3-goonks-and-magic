# Navigation vers le stockage

La matrice de jeu possède déjà les captures du panneau de stockage en partie et du stockage bloqué en combat. Le parcours du stockage autonome 50907526967 conserve les états aide, confirmation, progression et indisponibilité.

La comparaison ciblée ajoute le menu ouvert en cours de partie, l’aide du stockage dans ce menu, le retour de l’aide vers les compteurs du jeu, puis l’arrivée initiale au stockage autonome après le bouton Quitter le jeu et gérer le stockage. Le trajet emploie le shell de jeu réel et le document autonome de production dans un navigateur isolé. Le stockage simulé renvoie les volumes contrôlés et refuse toute suppression. Le scénario vérifie le changement de document au seul point de sortie et ne rejoue pas le parcours autonome de suppression ou d’aide.

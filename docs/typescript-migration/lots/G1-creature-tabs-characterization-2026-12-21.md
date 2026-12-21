# Qualification des onglets de créature

Lot de caractérisation dans le candidat 310. Un fichier de test court réutilise la présentation de créature existante et le projet DOM. Le premier essai avait ajouté le cas à un fixture historique déjà trop long et qui conserve des sélecteurs hérités. Ce fixture est restauré à l’identique. Il vérifie qu’appuyer sur l’onglet déjà actif ou sur le texte conserve le contenu et l’onglet sélectionné. Les requêtes utilisent les rôles accessibles et l’interaction réelle de Testing Library. La doublure du décodeur d’images est installée avant le chargement du module natif, qui initialise les portraits au moment de l’import.

Prochaine action : vérifier le lint du nouveau test et exécuter le corpus existant avec le nouveau test, puis rapprocher les quatre métriques de la carte cumulative. Ce candidat ne modifie aucun composant.

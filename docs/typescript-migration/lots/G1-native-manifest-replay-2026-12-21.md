# Qualification du replay du manifeste

Candidat isolé dérivé de 309. Le job authentifie l’artefact public de la CI cumulative et réutilise ses captures V8. Il vérifie l’égalité du manifeste, des omissions, du rapport et de la preuve enfant reconstruits. Les exécutions précédentes de lint et Git ne sont pas rejouées.

Un fixture générique complète le cas de classification de sources. Le rapport du job mesure les vrais passages de l’adaptateur CLI dans les deux parcours avec le convertisseur AST épinglé. Le code de l’adaptateur reste inchangé.

Prochaine action : relever les coordonnées gagnées et rapprocher la mesure de la carte cumulative. Ce lot n’ajoute aucune sélection avant qualification.

# Replay natif du réducteur enfant

Candidat isolé dérivé de 309. Le job authentifie l’artefact public de la CI cumulative et réutilise ses captures V8. Il vérifie l’égalité du manifeste, des omissions, du rapport et de la preuve enfant reconstruits. Les exécutions précédentes de lint et Git ne sont pas rejouées.

Le dernier cas de carte unitaire vide s’ajoute aux tests existants. Le job exige la couverture complète du réducteur enfant et rejoue les vrais rapports archivés. Le convertisseur AST mesure le réducteur enfant sans modifier ses sources ni fabriquer des compteurs. Le rapport reste diagnostique tant que toutes les coordonnées du périmètre cumulé ne sont pas couvertes.

Prochaine action : relever les coordonnées gagnées et poursuivre uniquement les branches encore incomplètes.

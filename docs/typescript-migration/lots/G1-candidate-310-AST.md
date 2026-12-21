# Candidat cumulatif 310

Le [candidat 309](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50861260721) est la dernière sélection cumulative qualifiée. Ce commit propose de sélectionner `recompose-cli-coverage.mjs`.

Le fixture existant exécute l’entrée CLI, rejette chaque arité invalide, vérifie les diagnostics de rapports non instrumentés ou à zéro, et fait passer dans la recomposition une preuve enfant liée à une copie de source et à une dépendance observée. Le code du recompositeur reste identique à la base. Un seul corpus de tests produit les cartes natives de la préparation et de la recomposition, chacune vérifiée et rapprochée séparément de la carte cumulative.

Prochaine action : vérifier la carte finale du SHA avec le rapport de périmètre et poursuivre les tests de l’adaptateur CLI et du réducteur enfant. La couverture globale et les preuves runtime requises avant P02 restent ouvertes.

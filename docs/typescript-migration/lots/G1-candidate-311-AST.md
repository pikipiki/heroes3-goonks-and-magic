# Candidat cumulatif 311

La [CI cumulative 310](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50864103243) précède ce lot qui propose de sélectionner `merge-actual-cli.mjs`. Le code de l’adaptateur reste identique à la base.

Le fixture ajoute les classements de processus et de sources déjà éprouvés. Le même job exécute les fixtures et rejoue les captures V8 réellement archivées dans le run public 309. Il exige l’égalité du manifeste, des omissions, du rapport de couverture et de la preuve enfant reconstruits. Les exécutions archivées de lint et Git ne sont pas relancées. La carte AST de l’adaptateur doit correspondre exactement à celle du candidat. Le job cumulatif vérifie séparément les quatre métriques et la conservation des autres mesures.

Prochaine action : relever la carte finale au SHA de ce commit, puis continuer le réducteur enfant et les autres chemins G1. Run visuel Storybook indépendant [50864349158](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50864349158) vert sur son périmètre. G2 et G4 restent ouverts.

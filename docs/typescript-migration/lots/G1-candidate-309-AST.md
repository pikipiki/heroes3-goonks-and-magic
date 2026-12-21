# Candidat cumulatif 309

Le [candidat 308](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50852497874) reste la dernière sélection cumulative qualifiée. Ce commit propose de sélectionner `prepare-cli-subset.mjs`.

Les deux cas de compteurs négatifs et le cas des quatre ensembles CLI s’ajoutent au fixture déjà enregistré. Le garde supprimé vérifiait une propriété imposée par la construction de la pile AST. La mesure de parité isolée a exécuté 33 tests et atteint 86/86 lignes, 125/125 instructions, 24/24 fonctions et 96/96 bras sur la source exacte proposée. Le rapprochement indépendant a lié chaque coordonnée retirée au garde supprimé.

La CI publique reconstruit les cartes natives à partir du candidat et vérifie l’égalité exacte avec sa carte AST cumulative, les quatre métriques complètes et la conservation des autres mesures. Aucun artefact privé n’est nécessaire à cette exécution. Le code du jeu et le moteur C++ restent inchangés.

Prochaine action après le run du commit : lire la carte finale, vérifier le résultat G0 et les identités de révision, puis poursuivre le prochain lot du harness. Les portes G0 à G5 restent préalables à P02.

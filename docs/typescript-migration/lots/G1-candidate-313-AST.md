# Candidat cumulatif 313

La [CI cumulative 311](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50866409461) précède ce lot qui propose de sélectionner `child-merge.mjs` et `web/creature-detail-tabs.mjs`. Le code du réducteur reste identique à la base.

Le fixture ajoute la conservation et le signalement d’un fichier unitaire sans carte instrumentée. Le job partage les tests et le replay des captures publiques de 309 pour les quatre adaptateurs. Chaque carte AST est comparée à sa carte cumulative exacte et les métriques sont contrôlées séparément. Le test accessible d’onglet s’exécute dans le projet DOM du run cumulatif, avant la vérification des seuils.

Prochaine action : relever la carte finale du SHA de ce commit et identifier les autres chemins G1. G2 et G4 restent ouverts avant P02.

# Relais : intégration pnpm et G1 (21 décembre 2026)

- Base commune `e04a46e8b5d590566922052f26256538948a45c0`.
- pnpm `4d6057942eeb981a5ef4557522b008aea5e9792f`, run [50644025422](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50644025422) tentative 3 : six jobs réussis, aucune publication. Les trois lockfiles npm actifs sont remplacés; snapshot historique conservé pour vérification.
- G1 `d7a1050dfcb0ceff0f6bb06c86be72777f74bdff`, run [50686644328](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50686644328) : 295/330 sélectionnés sur ce SHA. Ne pas transférer cette preuve automatiquement à la nouvelle révision.
- Delta pnpm importé par empreintes Git, conflit limité à cette page de relais et au point d’entrée. Processus de qualification adaptés à pnpm 12.3.4, chemins pnpm lock/workspace classés en capture complète, références historiques npm préservées, partage des dépendances pnpm autorisé seulement si lockfile et workspace identiques. Tests de contrat synthétiques adaptés. Pas de changement de produit, assets, moteur, C++ ni publication.
- Qualification ciblée dédiée à la branche isolée `quality/pnpm-g1-integrated-20261221` et à ses quatre outils visuels touchés; plafond strict 100 % conservé sur les quatre mesures. Vérifier le résultat avant de déclarer ce delta qualifié. Les tests de preuve des lockfiles restent bloquants.
- Ensuite : inventaire G0 et couverture G1 sur le SHA intégré (nouveaux outils à classer), réconciliation des autres candidats, G2/G4/G5 restent ouverts. Aucune conversion P02 avant les portes.

Premier run intégré [50693876539](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50693876539) : pnpm et preuve des lockfiles verts, lint révèle 16 violations dans deux fichiers génériques historiques (longueur, identifiants). Les tests sont répartis sans perte d’assertions et les identifiants clarifiés; aucun contournement de lint. Requalification ciblée requise.

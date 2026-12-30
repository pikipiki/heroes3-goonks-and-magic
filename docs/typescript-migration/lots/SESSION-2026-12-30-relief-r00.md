# R00 Préparer le rendu 3D facultatif

## État et responsabilité

Lot en cours, tenu par Claude Code sur `claude/project-thread-1qx2bw`, base
`379183283`. Franky l’a demandé le 30 décembre, pendant que Codex poursuit la
migration. Les fichiers de Codex et ses branches ne sont pas touchés.

## Changements

- [ADR 0004](../../adr/0004-optional-relief-rendering.md) et
  [plan 3D](../relief-3d.md) avec les ajouts du 29 décembre, non validés par Franky.
- Types communs dans `src/browser/relief/contracts/`.
- `src/scripts/relief-files.mts` et une ligne de `scripts/build-site.mjs` :
  les fichiers `web/relief/` sortent de l’installation hors ligne.
- Résultats de référence tirés des démos dans `tests/quality/relief/demo-maths.json`.

## Validation

Voir la pull request du lot. Aucun écran du jeu ne change : aucun module 3D
n’est encore chargé par le jeu.

## Reste à faire

- R00 est terminé : le module d’essai `week-hour`, écrit par DeepSeek, passe
  tous les contrôles.
- Décision de Franky du 30 décembre au soir : Claude Code écrit toute la suite
  de la 3D, sans DeepSeek ni Codex. L’envoi des huit derniers calculs de R01
  avait déjà commencé. Les neuf modules passent 127 tests et sont couverts à
  100 %. `quality-choice` a été réécrit pour rester lisible. R01 est terminé.
- R02 : programmes WebGL, images, halo, rayons, image finale, boucle, perte
  de la carte graphique et retour à la 2D sont écrits et testés avec une fausse
  carte graphique. Restent le relief des images, l’agrandissement et l’essai
  dans un vrai navigateur, faits avec la ville (R04).
- R03 est commencé : `src/browser/relief-preferences.mts`. Le réglage ne sera
  montré qu’avec le premier écran 3D utilisable.
- Tests, références et scripts d’inventaire des calculs :
  `tools/migration-harness/relief-missions/` du checkout principal, hors Git.
- Commit : le hook partagé est périmé, utiliser
  `git -c core.hooksPath=.githooks commit`.

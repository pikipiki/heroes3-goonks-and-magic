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

Voir la pull request du lot. Sans le réglage, aucun fichier 3D n’est demandé.
Tests ciblés : 320 réussis, modules de la 3D couverts à 100 %.

## Reste à faire

- R00 est terminé : le module d’essai `week-hour`, écrit par DeepSeek, passe
  tous les contrôles.
- Décision de Franky du 30 décembre au soir : Claude Code écrit toute la suite
  de la 3D, sans DeepSeek ni Codex. L’envoi des huit derniers calculs de R01
  avait déjà commencé. Les neuf modules passent 127 tests et sont couverts à
  100 %. `quality-choice` a été réécrit pour rester lisible. R01 est terminé.
- R02 est terminé : programmes WebGL, images, relief des images,
  agrandissement, halo, rayons, image finale, boucle, perte de la carte
  graphique et retour à la 2D.
- R04 est écrit : `src/browser/relief/town/` dessine la ville Château. L’écran
  `town-portrait.mts` l’ouvre par `town-relief.mts`, seulement si le réglage
  est allumé et la ville est un Château. Noms, boutons et ordres restent ceux
  de la 2D. Les images de `web/relief/castle/` viennent de
  `scripts/relief/prepare-castle.py` et du portrait déjà versionné.
- R03 est écrit : `ReliefSettingsContainer` dans la configuration du jeu, avec
  désactivé par défaut, 3D légère et 3D élevée. L’iPhone demande son accord
  pour l’inclinaison au moment du choix.
- Vérifié dans Chrome sur Mac, en portrait et en paysage : ville dessinée,
  19 boutons, ordre d’ouverture du Capitole identique en 2D et en 3D.
- Pas encore vérifié : vitesse et rendu sur téléphone, Safari, contrôle
  complet de GitHub. Les griffons et l’ange animés restent à faire.
- L’écran de configuration gagne une section, même avec la 3D éteinte. Le
  commit déclare donc `Visual-change: gameplay, storybook`.
- Prochaine action : contrôle complet, publication avec la 3D éteinte, puis
  essai de Franky sur ses deux téléphones avant R05 et R06.
- Tests, références et scripts d’inventaire des calculs :
  `tools/migration-harness/relief-missions/` du checkout principal, hors Git.
- Commit : le hook partagé est périmé, utiliser
  `git -c core.hooksPath=.githooks commit`.

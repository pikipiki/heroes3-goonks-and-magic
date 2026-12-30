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

- Module d’essai `week-hour` : tests écrits, mission DeepSeek à envoyer. R00 se
  termine quand ce module a passé tout le circuit.
- L’envoi attend que Codex corrige l’attente de son pilote local, qui s’arrête
  si une réservation d’un autre lot est ouverte. Un seul envoi court à la fois,
  jamais si une exécution du groupe `real-v2-deepseek-wave` attend déjà, et
  toutes les réservations réglées avant de rendre la main.
- Les missions et les tests en attente sont dans
  `tools/migration-harness/relief-missions/` du checkout principal, hors Git.
- Les 9 missions de R01 sont prêtes (les 8 modules du plan et `item-box`, le
  cadre d’un objet à l’écran, commun à `picking` et `visibility`). Leurs tests
  passent sur une référence tirée des démos. `build-missions.mts` régénère les
  envois à partir des contrats de la branche.
- Commit : le hook partagé est périmé, utiliser
  `git -c core.hooksPath=.githooks commit`.
- R01 ensuite, puis R02, R03 et R04.

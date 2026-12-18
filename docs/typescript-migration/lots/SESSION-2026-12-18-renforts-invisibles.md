# Renforts WoG invisibles en bataille

## État et responsabilité

- 18 décembre 2026, Codex sur Mac. Base `86d4a9bb` sur `main`. D’autres lots WoG sont en cours dans le checkout. Conserver leurs changements et leur priorité de publication.
- Le correctif suit `b5de3cc3` et le [relais des spécialisations de héros](SESSION-2026-12-18-trois-ports-wog.md), sans changer la progression du chantier TypeScript.
- Compteur non exposé. Point de relais préventif après la reproduction et le premier correctif.
- Le joueur constate une unité volante de son côté au fil de sa progression, uniquement en bataille, avec presque toutes les options WoG activées.

## Reproduction et modification

- Le Fantôme WoG ordinaire est visible à l’ouverture quand il est dans l’armée adverse. Chromium a mesuré 2 696 pixels visibles pour chacun des sept groupes du scénario à 390 × 740.
- La Demilich, l’Oiseau vermillon et l’Ange squelette invoqués par les artefacts 227, 232 et 279 sont présents dans l’état du combat, mais ont chacun zéro pixel visible avant correction. Le moteur signale `Wait for animations finished but we still have awaiting events!`. Rapport local `/private/tmp/goonk-ghost-summons/result.json`.
- Le premier candidat déclenchait les étapes en attente au début du tour. Chromium a encore mesuré zéro pixel après huit secondes et signalé l’abandon d’étapes. Ce candidat est remplacé.
- `EraArtifactOpeningSummons.h` marque l’apparition immédiate dans le paquet d’ajout de l’unité. `CPlayerInterface` et `BattleInterface` transmettent ce choix à l’adaptateur de rendu. Le scénario `visibility` contrôle les pixels produits par le moteur pour chacun des trois renforts dans `work/browser-tests/wog-opening-summons-native-e2e.mjs`.

## Validations et publication

- Reproduction sur le moteur empaqueté de `a46b70ba` réussie. Le scénario `visibility` échoue sur ce paquet comme attendu. Le premier candidat a compilé après utilisation du Python Homebrew, et le paquet local a passé `verify-site.mjs`, mais le scénario d’apparition a échoué.
- Le deuxième candidat a passé la compilation WebAssembly native et le scénario Chromium sur le paquet public local. L’Oiseau vermillon présente 5 072 pixels visibles, la Demilich 3 408 et l’Ange squelette 4 409. Rapport `/private/tmp/goonk-ghost-final/result.json`, moteur `ff8fa73763c0214307ac663b3b3f4e76e2d3c335f6b1e7f8a349c0b4c1732a92`.
- L’archive sélectionnée reprend le moteur testé. SHA-256 `160751be453bc58d68edcc07a075b8626444ebdb91231f3d48c309f44caceeb5`. Le nouveau build après mise au format a rencontré les erreurs de compilation du lot Advanced Classes en cours dans le checkout, voir `/private/tmp/goonk-ghost-build-final.log`.
- Le lint de qualité, le contrôle C++ avec les trois tests autonomes ASan/UBSan et le contrôle des commentaires sont passés. La vérification clang-format de l’adaptateur ERA est passée.
- Prochaine action, pousser le commit vérifié vers `origin/main` et suivre le workflow Pages de ce SHA. Le statut de publication se vérifie dans GitHub Actions.

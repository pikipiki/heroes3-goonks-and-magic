# Lot TypeScript C : repères de combat, fiches et machines, 22 décembre 2026

Branche `quality/agent-ts-ab-20261222`, non publiée. Elle réunit aussi les lots [A](TS-a-modules-2026-12-22.md) et [B](TS-b-modules-2026-12-22.md). Exception accordée par Franky pour la nuit du 22 au 23 décembre ; G0 à G5 restent ouvertes et P02 reste bloquée. Marche à suivre : [guide de conversion](../guide-conversion-module.md). Décisions reprises des commentaires : [ADR 0003](../../adr/0003-battle-and-army-module-decisions.md).

## Modules convertis

La source est `src/browser/<module>.mts`, le module servi reste `web/<module>.mjs`.

| Module | Cas comparés | Tests existants | À relire |
| --- | --- | --- | --- |
| `battle-guidance` | guidance, identity, active, shots, melee, spells, selected | `battle-guidance` (Node et Vitest) | Dessins séparés dans deux nouveaux modules servis, `battle-target-marks` et `battle-selection-marks`, pour respecter 80 lignes par fonction et 300 par fichier. Les exports restent les mêmes. |
| `battle-floor` | occlusion, floor, explicit | `battle-floor`, `battle-rendering` | Les deux variables globales du moteur sont déclarées dans `battle-sprite-bounds.d.mts`. |
| `battle-inspection` | allowed, units, markup, plain | `battle-inspection`, `battle-presentation` | |
| `war-machine-stats` | stats, machines | `war-machine-cards` | |
| `henchman-sheet` | sheet, plain | `henchman-sheet`, `spell-scroll-henchman` | Commit à part, voir plus bas. |

`battle-guidance` calculait deux valeurs jamais lues, la langue et `isSpell`. Elles ne sont pas reprises, et le module n’importe donc plus `locale-state`. `mobile.mjs` charge toujours ce module par `i18n`.

Types écrits à la main, sans module servi : `locale-state.d.mts` et `ui/components.d.mts`, limités aux fonctions utilisées ici. Aucun outil ne les compare à leur `.mjs`.

## Modules laissés

| Module | Raison |
| --- | --- |
| `action-feedback` | Touche au DOM : écoute les clics, change `disabled` et `aria-busy`, et utilise `setTimeout`. |
| `touch-geometry` | Touche au DOM : mesure des éléments et écoute la fenêtre. |
| `spell-icons` | Crée des images avec `new Image()`. Ses données viennent de `scripts/pack-spell-icons.mjs`. |
| `advanced-classes-locales` | Surtout des données : environ 47 lignes sur 63. |
| `advanced-classes-details` | Surtout des données : environ 197 lignes sur 295. Séparer les textes créerait une nouvelle adresse servie. |

## Preuves

Base de comparaison : `origin/main` à `1a642c8d`.

| Contrôle | Résultat |
| --- | --- |
| Types stricts, module émis identique à sa source | verts ; six appels volontairement faux refusés sur six |
| `evidence/ts-c/compare.mjs`, 30 000 tours en français et en anglais | 540 000 comparaisons, aucune différence. Elle avait trouvé une erreur pendant la conversion : `bannerStyle: null` affichait le premier style de bannière ; corrigé avant tout commit. |
| Contre-épreuve : 151 opérateurs modifiés un par un | 148 détectés au premier passage. Les trois autres touchaient la limite exacte de l’écran ; des positions sur cette limite ont été ajoutées, et les 8 défauts de ce type sont détectés. |
| Vitest complet avec couverture, serveur Linux, lots A, B et C réunis | 397 fichiers, 1 905 tests verts ; les 44 modules émis à 100 % en lignes, instructions, fonctions et branches |
| Tests Node des trois lots, même serveur | 181 verts |
| 13 écrans, 6 formats, français et anglais, Chromium et WebKit | 312 captures avant et après, identiques à l’octet |
| Parcours `combat-view-regression` et `battle-director` | verts trois fois de suite, Chromium et WebKit |

Non vérifié : moteur natif, vraie partie, onglet des machines dans l’écran du héros (aucun cas dans la matrice d’écrans ; `war-machine-cards` le teste en DOM simulé), comparaisons officielles de GitHub.

## `henchman-sheet` et la preuve native

`scripts/era-bridge/gameplay/henchmen-banner-native-validation.json` cite l’empreinte de l’ancien `web/henchman-sheet.mjs`. Aucun test ne compare cette empreinte au fichier actuel : les tests de liaison restent verts sans l’avoir contrôlée. Le scénario natif n’a pas été rejoué ; l’accord repose sur l’équivalence ci-dessus. Le module est dans un commit séparé pour pouvoir l’écarter.

## À faire à P02

`check:types` devra entrer dans `pages.yml`. Aujourd’hui, seuls les workflows des branches d’essai le lancent.

## Reprendre

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm --dir tests/quality install --frozen-lockfile --ignore-scripts
pnpm run build:ui
pnpm --dir tests/quality run check:types
node docs/typescript-migration/evidence/ts-c/compare.mjs 1a642c8d . 30000
```

`compare.mjs` prend la révision de référence, le dossier du candidat et le nombre de tours. Il sort en erreur à la première différence.

# G0 Registre qualifié du périmètre

Ce registre qualifie l’ensemble des 1 500 entrées suivies de [inventory-baseline.csv](inventory-baseline.csv) (base `af811174e73b743e8b777da37162331223c3673f`), ajoute les fichiers actifs hors `.mjs`/`.jsx` (`.js`, workers, HTML, ponts moteur, outils P01 ajoutés depuis `af811174`), consigne les exclusions motivées et rattache l’inventaire du backend Node voisin `heroes-goonk-relay`.

## Ajouts du 19 décembre 2026

À `69f5ec1c`, Git suit 2 047 MJS et 13 JSX. Les 1 500 chemins initiaux sont toujours présents. Parmi les 560 ajouts, 412 sont sous `tests/`, 123 sous `work/browser-tests/`, 13 sous `scripts/`, 11 sous `web/` et un à la racine. Ces répertoires ne suffisent pas à décider de leur statut. Examiner aussi les changements de rôle des anciens fichiers. Les six JS, dont les trois ponts natifs, sont classés séparément ci-dessous. Le CJS de la fixture de calcul reste à côté du JS de test.

La sélection Vitest contient 256 modules, dont 14 sous `src/`, 165 sous `web/`, 70 sous `scripts/` et 7 sous `work/browser-tests/`. Le script `tests/quality/coverage-inventory.mjs` ajoute à cette sélection les 233 sources actives du CSV, pour 260 chemins distincts avec les quatre façades. Il construit les groupes de `active-scope.json` à partir des 233 entrées initiales. Une réussite ne prouve donc pas que tous les ajouts sont mesurés.

| Ajout hors des deux listes | Consommateur ou contrôle de départ | Lot après qualification |
| --- | --- | --- |
| `web/artifact-swap-return.mjs` | `web/hero-equipment.mjs`, `tests/quality/artifact-swap-return.test.mjs` | P06-02 |
| `web/creature-detail-tabs.mjs` | `web/creature-presentation.mjs`, `creature-presentation-details.dom.test.mjs` | P06-03 |
| `web/hill-fort-bridge.mjs`, `web/hill-fort.mjs` | `web/town-recruitment.mjs`, `hill-fort-native-e2e.mjs` | P03 puis P06-03 |
| `scripts/mod-assets.mjs` | `tests/mod-assets.test.mjs` sous Node | P08 |
| `scripts/verify-web-inputs.mjs` | Vérification du paquet dans Pages | P08 |
| `scripts/wasm-native/pack-engine.mjs` | Empaquetage à isoler avec des entrées et sorties temporaires | P08 |

### Diagnostic court depuis la racine

Le contrôle ci-dessous repère les nouveaux MJS/JSX de `src/`, `web/` et `scripts/` absents du CSV et du seuil. Par défaut, il ne modifie aucun registre et ne lance aucun test. Pour rejouer la [mesure élargie](lots/SESSION-2026-12-19-coordination.md#couverture-élargie) sur macOS ou Linux, exécuter d’abord `npm run build:ui` puis préfixer la commande `node` ci-dessous par `GOONK_MEASURE_DELTA=1`. Le seuil de 100 % reste actif. La sortie non nulle signale les échecs de tests ou de seuil. Le rapport temporaire contient `v8/coverage-summary.json` et `v8/lcov.info`. Les tests, outils, fichiers hors de ces trois dossiers, JS, suppressions, renommages et changements de rôle exigent aussi une revue Git.

```sh
node --input-type=module <<'NODE'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { coveredModules } from './tests/quality/covered-modules.mjs'
const tracked = execFileSync('git', ['ls-files', '-z', '*.mjs', '*.jsx'], { encoding: 'utf8' }).split('\0').filter(Boolean)
const rows = readFileSync('docs/typescript-migration/inventory-baseline.csv', 'utf8').trimEnd().split(/\r?\n/u).slice(1)
const initial = new Set(rows.map(row => row.split(',')[0]))
const active = rows.filter(row => row.endsWith(',active_source')).map(row => row.split(',')[0])
const included = new Set([...active, ...coveredModules])
const added = tracked.filter(file => !initial.has(file))
const missing = added.filter(file => /^(src|web|scripts)\//u.test(file) && !included.has(file))
console.log({ tracked: tracked.length, added: added.length, threshold: coveredModules.length, inventory: included.size, missing })
if (process.env.GOONK_MEASURE_DELTA === '1') {
  const sources = [...new Set([...coveredModules, ...missing])]
  const report = execFileSync('mktemp', ['-d', '/tmp/goonk-delta.XXXXXXXX'], { encoding: 'utf8' }).trim()
  console.log({ report, files: sources.length })
  execFileSync(process.execPath, [
    'tests/quality/node_modules/vitest/vitest.mjs', 'run',
    '--config', 'tests/quality/vitest.config.mjs', '--maxWorkers=2', '--coverage.enabled',
    `--coverage.reportsDirectory=${report}/v8`,
    ...sources.map(file => `--coverage.include=${file}`),
  ], { stdio: 'inherit' })
}
NODE
```

### Critères de sortie du rattrapage P01-09

1. Conserver le CSV de référence et enregistrer les ajouts dans un registre courant avec leur rôle, leur propriétaire et leur contrôle. Vérifier les différences avec `git diff --name-status af811174..HEAD -- '*.mjs' '*.jsx' '*.js' '*.cjs'` et les changements locaux. Distinguer les aides actives des preuves historiques et des prototypes.
2. Tester que l’oubli d’une source active fait échouer la vérification, puis que son inscription l’intègre au bon groupe du rapport. Vérifier aussi un renommage, une suppression et une sortie générée justifiée. Faire converger les fichiers instrumentés, le seuil par fichier et le rapport par zone sans convertir les quatre façades en fausses instructions.
3. Rejouer `npm --prefix tests/quality run coverage` et `npm --prefix tests/quality run coverage:inventory`. Contrôler chaque chemin dans les rapports, les quatre métriques à 100 % et la découverte des tests. Les parcours Node et natifs apportent leurs preuves distinctes. Conserver l’empreinte du moteur et la révision du code vérifié.
4. Reporter les écarts et fermer G0 puis G1 uniquement sur preuve. Les autres portes du [plan](quality-gates.md) restent obligatoires.

## Synthèse de `inventory-baseline.csv` (1 500 entrées qualifiées, 0 `to_review`)

| Disposition | Nombre | Zones et traitement |
| --- | ---: | --- |
| `active_source` | 233 | `src/` (16), `web/` (157), `scripts/` (57 : 40 racine, 3 `scripts/audit/`, 14 noyau CLI/compatibilité `scripts/era-bridge/`), `work/browser-tests/` (3 : `server.mjs`, `build-goonk.mjs`, `silent-audio.mjs`). Périmètre actif à couvrir à 100 % puis migrer en P02–P08 |
| `generated_reproducible` | 6 | Catalogues suivis sous `web/` dont le générateur et la commande sont identifiés ci-dessous ; ne sont pas édités à la main |
| `active_test` | 356 | `tests/` (316), `scripts/era-bridge/**/*.test.mjs` (1), suites Playwright actives UI/visuelles sous `work/browser-tests/` (39). Hors dénominateur de couverture applicative ; migrés en P09 |
| `design_prototype` | 7 | `docs/design-prototypes/material3/` (6) et `docs/ui-audit/component-needs.mjs` (1). Prototypes et inventaires UI actifs ; migrés en P09 après P05 |
| `historical_evidence` | 898 | `outputs/` (4 harnais figés), scripts ponctuels d’import/collecte ERA/WoG sous `scripts/era-bridge/` (265), harnais historiques natifs ERA/WoG sous `work/browser-tests/` (629). Préservés avec leur provenance et leurs empreintes SHA-256 |

Depuis P02, chaque source `src/browser/*.mts` figure dans `inventory-current.json` comme `active_source` avec le contrôle `emitted`. Le `.mjs` qu’elle produit devient `generated_reproducible` et reste mesuré à 100 %. Les `.d.mts` ne produisent rien et n’ont pas d’entrée.

## Rapprochement de la couverture au 5 décembre 2026

Parmi les 233 sources actives de l’inventaire initial, 224 figurent dans `tests/quality/covered-modules.mjs` et atteignent le seuil de 100 %. Le total de 241 fichiers du seuil inclut aussi dix-sept fichiers hors de cette catégorie initiale, dont les contrôles ajoutés pendant P01, les modules de données et quelques scripts testés en dehors du périmètre de migration.

Quatre façades actives ne contiennent que des réexports ou des imports CSS. V8 confirme zéro instruction sur `src/ui/components.mjs`, `src/ui/game-components.mjs`, `web/ui/components.mjs` et `web/ui/material-components.mjs`. Le test `ui-facade-contracts.dom.test.mjs` maintient ce contrat syntaxique et vérifie les objets exportés aux points d’entrée de production. Les composants et adaptateurs réexportés gardent leurs propres mesures. Les quatre façades restent dans l’inventaire de migration.

Cinq sources exécutables de l’inventaire initial restent sous le seuil. `src/ui/runtime.mjs`, `web/hero-equipment.mjs`, `web/hero-exchange.mjs`, `web/hosted-turn-notifications.mjs` et `web/mobile.mjs`. La couverture des ponts JavaScript, des ajouts hors inventaire initial et du relais backend se suit dans les lots correspondants.

`npm --prefix tests/quality run coverage:inventory` rejoue Vitest sur les sources actives de l’inventaire initial et les modules du seuil courant. Le répertoire temporaire indiqué en sortie contient le LCOV, le résumé V8 et `active-scope.json`. Ce dernier rattache les mesures au checkout et aux quatre groupes du registre, conserve les façades et nomme chaque source incomplète. Les catalogues générés ne font pas partie des totaux actifs. La vérification des modules déjà qualifiés reste à 100 % sur les quatre mesures. Les rapports du moteur et du relais restent nécessaires à G1.

## Sorties générées reproductibles

| Sortie | Suivie Git | Générateur first-party | Reproduction |
| --- | --- | --- | --- |
| `web/campaign-media-data.mjs` | Oui | `scripts/era-bridge/campaigns/import-media.mjs` | Script d’import médias de campagne |
| `web/campaign-movie-data.mjs` | Oui | `scripts/era-bridge/campaigns/convert-movies.mjs` | Script de conversion vidéos de campagne |
| `web/creature-combat-profiles-data.mjs` | Oui | `scripts/build-creature-combat-profiles.mjs` | `node scripts/build-creature-combat-profiles.mjs` |
| `web/goonk-hero-portraits-data.mjs` | Oui | `scripts/build-goonk-hero-portraits.mjs` | `node scripts/build-goonk-hero-portraits.mjs` |
| `web/goonk-hd-portraits-data.mjs` | Oui | `scripts/pack-goonk-hd-portraits.mjs` | `node scripts/pack-goonk-hd-portraits.mjs` |
| `web/spell-icons-data.mjs` | Oui | `scripts/pack-spell-icons.mjs` | `node scripts/pack-spell-icons.mjs` |
| `web/ui/mui-runtime.mjs` | Non (généré) | `scripts/build-ui.mjs` depuis `src/ui/runtime.mjs` | `npm run build:ui` |
| `web/ui/radar-runtime.mjs` | Non (généré) | `scripts/build-ui.mjs` depuis `src/ui/radar-runtime.mjs` | `npm run build:ui` |
| `web/ui/tokens.css` | Oui (CSS généré) | `scripts/build-ui.mjs` depuis `src/ui/theme.mjs` | `npm run build:ui` |

## Fichiers actifs hors `.mjs`/`.jsx` et ajouts post-`af811174`

Depuis `c2648ad6`, `work/browser-tests/static-server.mjs` sert le build empaqueté au parcours bloquant Pages. Il rejoint le périmètre actif de l’outillage en complément des trois scripts classés à la base. Les deux tests Vitest couvrent ses quatre métriques à 100 %. Le bilan de la table d’inventaire conserve les catégories de la base initiale.

`work/browser-tests/screen-capture-process.mjs` appartient au périmètre actif de l’outillage des comparaisons d’images. Il est couvert à 100 % sur les quatre mesures par cinq tests qui vérifient la relance bornée et la propagation des échecs.

Le parcours `work/browser-tests/town-army-transfer-packaged-e2e.mjs` appartient au périmètre des tests actifs P09. Il vérifie le contrat du panneau d’armée sur le paquet public. Le harnais `army-bulk-native-e2e.mjs` et son empreinte restent rattachés aux preuves historiques.

### Ponts moteur JavaScript, workers et points d’entrée HTML

| Chemin | Catégorie | Traitement |
| --- | --- | --- |
| `work/vcmi-wasm/lib/html5/dialogs.js` | `active_source` (pont moteur) | Caractérisé V8 CDP en P01 ; conservé en JS/contrat P03–P07 |
| `work/vcmi-wasm/lib/html5/opfs-worker.js` | `active_source` (worker OPFS) | Caractérisé V8 CDP et Vitest en P01 ; URL worker à préserver |
| `work/vcmi-wasm/lib/html5/libopfs.js` | `active_source` (adaptateur Emscripten modifié) | Caractérisé V8 CDP en P01 ; frontière Emscripten locale depuis `8e6c2a97` |
| `web/coi-serviceworker.js` | `active_source` (worker Pages maintenu par le projet) | P07. Cache hors ligne, installation et mises à jour, isolation COOP/COEP et notifications de jeu. Modifié dans `488c9e18` le 28 décembre. Le lot TypeScript doit conserver une seule sortie à la même URL, le manifeste injecté et les textes. Les parcours `offline-release-e2e` et `offline-install-retry-e2e` contrôlent déjà le cycle hors ligne. |
| `web/hosting-index.html`, `web/storage.html`, `work/vcmi-wasm/lib/html5/index.html` | Points d’entrée HTML actifs | Chemins ESM, CSP et COOP/COEP préservés par `scripts/build-site.mjs` |

### Code tiers et exclusions motivées

| Chemin | Motif d’exclusion |
| --- | --- |
| `work/vcmi-wasm/lib/html5/mini-lz4.js` | Copie vendored MiniLZ4 sous licence MIT sans modification locale |
| `work/vcmi-wasm/launcher/translation/*.ts` (54 fichiers) | Catalogues XML Qt Linguist, non TypeScript ; exclus de tout `tsconfig` |
| `tests/fixtures/era-gameplay/henchmen-math/wasm-model.js` | Fixture de test mathématique ERA (hors code applicatif) |

Le paquet continue d’injecter le manifeste de publication dans la copie
servie du worker. La source enregistrée conserve l’empreinte
`5ab84a95248c8726ac0bf23aa675536a41e59b647e81d9e835d234fb61d25dec`.
L’inventaire courant rattache le worker au code actif de la distribution. Le nouveau lot ajoutera les preuves de mise à jour depuis la version en ligne et de notifications.

### Fichiers `.mjs` ajoutés par P01 depuis `af811174`

- Configuration et outils de contrôle qualité (`active_source` / outillage P01) : `prettier.config.mjs`, `scripts/check-comments.mjs`, `scripts/check-migration-handover.mjs`, `work/browser-tests/worker-coverage.mjs`.
- Suites de tests ajoutées (`active_test`) : `tests/comment-ratchet.test.mjs`, `work/browser-tests/libopfs-bridge-e2e.mjs`, `work/browser-tests/media-viewer-lifecycle-e2e.mjs`, `work/browser-tests/opfs-bridge-e2e.mjs`, `work/browser-tests/storage-progress-e2e.mjs`, ainsi que le socle `tests/quality/` (175 fichiers suivis au SHA courant).

## Liaison aux preuves ERA (empreintes et références)

Trente-deux modules `web/*.mjs` (dont `web/mobile.mjs`, `web/creature-presentation.mjs`, `web/dialog-presentation.mjs`, `web/hero-equipment.mjs`, `web/hosted-turn-notifications.mjs`, `web/town-building-menu.mjs` et les adaptateurs `web/ui/*`) sont référencés dans les rapports JSON de `scripts/era-bridge/`, et 86 scripts `work/browser-tests/*.mjs` (dont `lobby-visual-e2e.mjs`, `game-menu-dialog-native-e2e.mjs` et `hero-exchange-native-e2e.mjs`) sont liés à des preuves historiques. Leurs chemins, URL publiques et empreintes ne doivent pas être déplacés ou modifiés silencieusement pendant P02–P08.

## Inventaire backend Node (`../heroes-goonk-relay`)

Révision observée : `d6e76cf1836858128fd1cb4de212a477b0c74878` (dépôt voisin distinct, non mélangé aux 1 500 entrées du jeu ; détail dans [backend-assessment.md](backend-assessment.md)).

- **8 modules actifs** (`active_source`, B00–B06) : `bake-hosted-catalogue.mjs`, `checkpoint-store.mjs`, `hosted-match-pool.mjs`, `hosted-scenarios.mjs`, `hosted-seats.mjs`, `native-match.mjs`, `server.mjs`, `turn-push.mjs`.
- **5 suites de tests** (`active_test`) : `test/b00-characterization.test.mjs`, `test/checkpoint-store.test.mjs`, `test/hosted-match-pool.test.mjs`, `test/native-match.test.mjs`, `test/relay.test.mjs`.

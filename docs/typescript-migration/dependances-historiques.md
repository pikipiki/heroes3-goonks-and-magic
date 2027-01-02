# Dépendances actives envers les archives ERA et WoG

## État du 2 janvier 2027

Quinze des seize remplacements font passer de 149 à 134 le nombre de cibles
historiques identifiées par chemins littéraux. Les imports calculés examinés ajoutent
trois autres cibles. Le contrôle complémentaire des commandes a repéré
32 cibles supplémentaires. Au total, 157 consommateurs référencent
169 modules historiques par 307 couples distincts. Deux couples ne concernent que
des types. Ces compteurs recoupent les fichiers de G0 et ne s’ajoutent
pas au nombre de conversions restantes.

Le test des objets utilise maintenant `object-template.mts` pour les masques
MSK. La classe `ObjectBridgeError` est partagée avec `bank-sounds.mts`.
La lecture des demeures, leur compilation, les gardes, le catalogue et
les remplacements utilisent les contrats TypeScript. Le test ne charge
plus directement `objects.mjs`. L’importeur historique utilise encore
ce module sans modification des originaux.

Les tests des artefacts 238, 253, 259 et 260 consomment maintenant
`tests/fixtures/era-gameplay/artifact-bindings.mts`. Les autres imports
de ces tests restent à traiter, dont le compilateur des artefacts.
Les tests du cache d’expérience et des points de vie des demeures
utilisent `experience-cache.mts` et `dwelling-health.mts` dans le même
répertoire. Les services des artefacts 180, 220, 264, 265 et 269 à 271
utilisent `artifact-policies.mts`. Les suites des créatures
utilisent `creature-closure.mts` et `creature-upgrades.mts` pour la fermeture
des dépendances, les conflits des bonus et les améliorations. Les tests des banques et des demeures
utilisent `experience-cohorts.mts` pour les 23 lignes de bonus et les deux
en-têtes C++ vérifiés sur l’archive de référence. Le test des sons de banques utilise
`bank-sounds.mts` pour les fichiers SND, avec les huit WAV d’origine.
Le lecteur JSON avec commentaires est partagé par les tests de recrutement,
de visites mensuelles, de politique de la créature 241 et le générateur
des profils de combat. Ces quatre liens directs en moins laissent neuf
consommateurs directs du résolveur de production.
La suite des sorts utilise le lecteur SPTRAITS et la source de 81 lignes, avec 256 comparaisons. Les seize modules d’origine restent dans les archives.

Le lecteur de la table d’expérience est désormais dans
`src/scripts/era-bridge/creatures/experience-table.mts`. L’inventaire et
le test des valeurs par défaut utilisent ce lecteur. Le compilateur
crexpbon reste sollicité par 21 consommateurs directs et indirectement
par les modules qui l’importent. Le lecteur ne remplace pas le compilateur.

## Méthode de reprise

1. Refaire le relevé G0 avec `node tests/quality/scope-reconcile.mjs --javascript-scope`.
   Distinguer les 1 034 chemins de preuve, les 28 sorties générées depuis
   TypeScript et la bibliothèque tierce. Préserver les 1 063 originaux.
2. Sur les fichiers JS et TS suivis hors archives, tiers, sorties générées
   et déclarations .d.mts, analyser les imports, réexports, appels import()
   et require avec l’AST TypeScript. Résoudre chaque chemin depuis le
   consommateur. Recouper avec les preuves historiques. Distinguer les
   déclarations de types et les chemins construits. Vérifier les valeurs
   par défaut de moduleUrl, imp, pathToFileURL et new URL dans les tests
   ERA. Ne pas traiter un simple nom dans un manifeste comme un import.
3. Partir des dépendances communes et de leurs sous-modules. Réutiliser
   les sources strictes disponibles. Vérifier le contrat et les erreurs
   sur les mêmes entrées, puis changer seulement les imports actifs.
   Laisser les consommateurs historiques sur leurs originaux.
4. Comparer les tests avant et après, les assertions et leur ordre, les
   résultats et les empreintes des dépendances. Les essais navigateur se
   font uniquement sur GitHub Actions public. Conserver toutes les preuves
   d’origine et vérifier qu’une altération reste bloquante.
5. Avant P10, contrôler également les chargements calculés, les processus
   enfants, les commandes de paquet et les workflows. Remonter les imports
   transitifs des remplacements. Clôturer après élimination des dépendances
   actives au JavaScript historique et vérification de la publication.

## Commandes et entrées des parcours

Les commandes couvrent 14 scripts de quality-journeys.sh, huit appels
directs de packaged-checks.sh, huit entrées de engine-journeys/*.txt et
deux sous-processus Node dans les tests de démolition et d’Oblivion.
Le lanceur retry-browser-crash.mts préfère le fichier .mjs quand il existe.
Pour conserver les archives, modifier la sélection du consommateur actif
et vérifier chaque parcours migré sur GitHub Actions public. Les commandes
sont comptées par fichier consommateur et cible distincte.

Les 41 noms de scripts G2 ne pointent pas directement vers les archives.
Le témoin companion-banner cite deux dépendances gelées déjà recensées,
native-save-completed et native-ui-actions. Conserver ces liens dans les
preuves tant que leurs remplacements ne sont pas validés. Poursuivre les
contrôles des commandes construites à partir de variables et des imports
transitifs. Une mention dans un double Vitest ne prouve pas une exécution.

## Imports et commandes repérés

Les lignes sont classées par nombre de consommateurs. La mention « calculé »
désigne un chemin par défaut reconstitué. La mention « type » seule désigne
un import sans exécution. Les imports de types associés à un import de
valeur sont comptés une seule fois.

| Module historique | Nombre | Consommateurs |
| --- | ---: | --- |
| `scripts/era-bridge/creatures/crexpbon.mjs` | 21 | `scripts/import-ancestral-behemoth.mjs` (calculé), `scripts/import-divine-phoenix.mjs`, `tests/era-bridge-creature-properties.test.mts`, `tests/era-bridge-crexpbon.test.mjs`, `tests/era-conflux-source.test.mjs`, `tests/era-creature-spell-immunity.test.mts`, `tests/era-crexpbon-defense.test.mts`, `tests/era-crexpbon-fearless.test.mts`, `tests/era-crystal-experience.test.mts`, `tests/era-death-blow-contract.test.mts`, `tests/era-experience-magic-reduction.test.mts`, `tests/era-fortress-counterstrikes.test.mts`, `tests/era-golem-source.test.mts`, `tests/era-guardian-zeus-import.test.mts` (calculé), `tests/era-neutral-transform-source.test.mts`, `tests/era-primal-faerie.test.mts`, `tests/era-primordial-source.test.mts`, `tests/era-round2-summon-source.test.mts`, `tests/era-spring-spirit.test.mts`, `tests/era-sulfide-source.test.mts`, `tests/era-templar-caster.test.mts` |
| `scripts/era-bridge/creatures/creature-properties.mjs` | 18 | `scripts/import-ancestral-behemoth.mjs` (calculé), `scripts/import-divine-phoenix.mjs`, `tests/era-bridge-creature-properties.test.mts`, `tests/era-conflux-source.test.mjs`, `tests/era-creature-properties-review.test.mts`, `tests/era-death-blow-contract.test.mts`, `tests/era-dungeon-source.test.mts`, `tests/era-eighth-town-access.test.mjs`, `tests/era-faerie-dragonling.test.mts`, `tests/era-fortress-counterstrikes.test.mts`, `tests/era-golem-source.test.mts`, `tests/era-mithril-golem.test.mts`, `tests/era-native-closed-biology.test.mts`, `tests/era-neutral-transform-source.test.mts`, `tests/era-primal-faerie.test.mts`, `tests/era-rust-dragonling.test.mts`, `tests/era-sulfide-source.test.mts`, `tests/era-templar-caster.test.mts` |
| `scripts/era-bridge/campaigns/parser.mjs` | 14 | `tests/era-campaign-dynamic-local-arrays.test.mjs`, `tests/era-campaign-era3-calls.test.mts`, `tests/era-campaign-function-metadata.test.mts`, `tests/era-campaign-local-arrays.test.mts`, `tests/era-campaign-locals.test.mts`, `tests/era-campaign-random-ranges.test.mts`, `tests/era-campaign-skill-levels.test.mts`, `tests/era-campaign-string-locals.test.mts`, `tests/era-campaign-structured.test.mts`, `tests/era-modern-associative.test.mjs`, `tests/era-original-campaigns.test.mts`, `work/browser-tests/wog-commander-all-skills-cases.mts`, `work/browser-tests/wog-spell-cases.types.mts` (type), `work/browser-tests/wog-spell-training-cases.mts` |
| `scripts/era-bridge/artifacts/importer.mjs` | 13 | `scripts/era-bridge/report-complete-source-scope.mjs`, `scripts/import-ancestral-behemoth.mjs` (calculé), `scripts/import-divine-phoenix.mjs`, `scripts/import-era-resource-generation.mjs`, `tests/era-bridge-artifact-importer.test.mts`, `tests/era-campaign-removal-batch.test.mts`, `tests/era-demonology-source.test.mts`, `tests/era-eighth-town-access.test.mjs`, `tests/era-original-retaliation157.test.mts`, `tests/era-reviewed-dragons-import.test.mjs` (calculé), `tests/era-source-xp-admission.test.mts`, `tests/tum-content-links.test.mts`, `work/browser-tests/mobile-garrison-native-e2e.mjs` |
| `scripts/era-bridge/campaigns/importer.mjs` | 13 | `scripts/publish-campaign-media.mts`, `tests/era-campaign-era3-calls.test.mts`, `tests/era-campaign-function-metadata.test.mts`, `tests/era-campaign-legacy.test.mts`, `tests/era-campaign-media.test.mts`, `tests/era-campaign-native-compiler.test.mts`, `tests/era-campaign-native-registry.test.mts`, `tests/era-campaign-random-ranges.test.mts`, `tests/era-campaign-removal-batch.test.mts`, `tests/era-campaign-source-execution.test.mjs`, `tests/era-campaign-string-locals.test.mts`, `tests/era-original-campaigns.test.mts`, `work/browser-tests/mobile-garrison-native-e2e.mjs` |
| `scripts/era-bridge/artifacts/artifacts.mjs` | 9 | `scripts/era-bridge/report-complete-source-scope.mjs`, `tests/era-bridge-artifacts.test.mjs`, `tests/era-dragon-eyes275-276.test.mts`, `tests/era-hydra-queen259.test.mts`, `tests/era-mass-hypnotize253.test.mts`, `tests/era-opening-summons.test.mts`, `tests/era-orb-chaos238.test.mts`, `tests/era-spell-catalogue.test.mts`, `tests/era-wayfarer260.test.mts` |
| `scripts/era-bridge/objects/production-resolvers.mjs` | 9 | `scripts/era-bridge/compatibility/inventory.mjs`, `scripts/era-bridge/report-complete-source-scope.mjs`, `scripts/era-bridge/report-priority-coverage.mjs`, `tests/era-bridge-bank-extra-rewards.test.mjs` (calculé), `tests/era-bridge-legacy-wog-dwellings.test.mts` (calculé), `tests/era-bridge-objects.test.mjs`, `tests/era-native-closed-dataset.test.mts`, `tests/era-source-recruitment-access.test.mts`, `work/browser-tests/wog-henchmen-native-e2e.mjs` |
| `work/browser-tests/native-ui-actions.mjs` | 8 | `work/browser-tests/wog-companion-lobby-cases.mts`, `work/browser-tests/wog-four-lots-ai.mts`, `work/browser-tests/wog-four-lots-classic-native-e2e.mjs`, `work/browser-tests/wog-four-lots-espionage.mjs`, `work/browser-tests/wog-four-lots-machines.mjs`, `work/browser-tests/wog-henchmen-native-e2e.mjs`, `work/browser-tests/wog-machine-participation-cases.mjs`, `work/browser-tests/wog-war-machine-upgrades-native-e2e.mjs` |
| `work/browser-tests/goonk-animation-profiles.mjs` | 5 | `scripts/build-adibou.mjs`, `scripts/build-goonk-attacks.mjs`, `tests/goonk-animation.test.mts`, `tests/goonk-motion.test.mjs`, `work/browser-tests/build-goonk.mjs` |
| `work/browser-tests/native-save-completed.mjs` | 5 | `work/browser-tests/wog-four-lots-bounty.mjs`, `work/browser-tests/wog-four-lots-espionage.mjs`, `work/browser-tests/wog-four-lots-karmic.mts`, `work/browser-tests/wog-four-lots-mines.mts`, `work/browser-tests/wog-henchmen-native-e2e.mjs` |
| `scripts/era-bridge/campaigns/native-compiler.mjs` | 4 | `tests/era-campaign-era3-calls.test.mts`, `tests/era-campaign-native-compiler.test.mts`, `tests/era-campaign-source-execution.test.mjs`, `tests/era-campaign-structured.test.mts` |
| `work/browser-tests/native-save-json-proof.mjs` | 4 | `work/browser-tests/wog-four-lots-bounty.mjs`, `work/browser-tests/wog-four-lots-espionage.mjs`, `work/browser-tests/wog-four-lots-karmic.mts`, `work/browser-tests/wog-four-lots-mines.mts` |
| `scripts/era-bridge/artifacts/original-retaliation157.mjs` | 3 | `scripts/era-bridge/compatibility/inventory.mjs`, `scripts/era-bridge/report-complete-source-scope.mjs`, `tests/era-original-retaliation157.test.mts` |
| `scripts/era-bridge/objects/objects.mjs` | 2 | `scripts/era-bridge/compatibility/inventory.mjs`, `scripts/era-bridge/objects/bank-extras.mjs` |
| `scripts/era-bridge/objects/spell-catalog.mjs` | 3 | `scripts/build-creature-combat-profiles.mjs`, `scripts/import-ui-native-texts.mjs`, `tests/mithril-banks.test.mjs` (calculé) |
| `work/browser-tests/construction-catalogue.mjs` | 3 | `tests/town-building-summary.test.mts`, `work/browser-tests/construction-menu-fixture.mts`, `work/browser-tests/construction-menu-fixture.types.mts` (type) |
| `work/browser-tests/wog-advanced-core-cases.mjs` | 3 | `tests/era-campaign-era3-calls.test.mts`, `tests/era-campaign-skill-levels.test.mts`, `work/browser-tests/wog-henchmen-native-e2e.mjs` |
| `scripts/era-bridge/artifacts/runtime.mjs` | 2 | `tests/era-bridge-artifacts.test.mjs`, `tests/era-interference-artifacts.test.mts` |
| `scripts/era-bridge/artifacts/validate-native.mjs` | 2 | `tests/era-bridge-artifact-importer.test.mts`, `tests/era-reviewed-dragons-import.test.mjs` (calculé) |
| `scripts/era-bridge/campaigns/convert-movies.mjs` | 2 | `scripts/publish-campaign-media.mts`, `tests/era-campaign-media.test.mts` |
| `scripts/era-bridge/campaigns/import-media.mjs` | 2 | `scripts/publish-campaign-media.mts`, `tests/era-campaign-media.test.mts` |
| `scripts/era-bridge/creatures/death-blow-contract.mjs` | 2 | `scripts/import-ancestral-behemoth.mjs`, `tests/era-death-blow-contract.test.mts` |
| `scripts/era-bridge/gameplay/profiles.mjs` | 2 | `tests/era-gameplay-profiles.test.mts`, `tests/era-gameplay-reference.test.mts` |
| `scripts/era-bridge/objects/importer.mjs` | 2 | `tests/era-bridge-legacy-wog-dwellings.test.mts` (calculé), `tests/era-bridge-objects.test.mjs` |
| `scripts/era-bridge/objects/review-bank-batch.mjs` | 2 | `tests/era-bridge-bank-extra-rewards.test.mjs` (calculé), `tests/era-bridge-bank-review.test.mjs` (calculé) |
| `scripts/era-bridge/objects/source-fear-aura.mjs` | 2 | `tests/era-adventure-fear.test.mts`, `tests/era-bank-actors.test.mjs` |
| `scripts/era-bridge/objects/stage-dwelling-closure.mjs` | 2 | `tests/era-adventure-recruitment.test.mjs`, `tests/era-dwelling-closure.test.mts` |
| `scripts/era-bridge/roster8/dragonling-evolution-source.mjs` | 2 | `tests/era-dragonling-evolution-validation.test.mts`, `tests/era-dragonling-evolution.test.mts` |
| `work/browser-tests/wog-era-tile-properties-cases.mjs` | 2 | `tests/era-tile-properties.test.mts`, `work/browser-tests/wog-henchmen-native-e2e.mjs` |
| `work/browser-tests/wog-era3-function-metadata-cases.mjs` | 2 | `tests/era-campaign-function-metadata.test.mts`, `work/browser-tests/wog-henchmen-native-e2e.mjs` |
| `work/browser-tests/wog-era3-quick-scope-cases.mjs` | 2 | `tests/era-campaign-quick-vars.test.mts`, `work/browser-tests/wog-henchmen-native-e2e.mjs` |
| `work/browser-tests/wog-era3-random-ranges-cases.mjs` | 2 | `tests/era-campaign-random-ranges.test.mts`, `work/browser-tests/wog-henchmen-native-e2e.mjs` |
| `work/browser-tests/wog-era3-string-locals-cases.mjs` | 2 | `tests/era-campaign-string-locals.test.mts`, `work/browser-tests/wog-henchmen-native-e2e.mjs` |
| `work/browser-tests/wog-era3-string-receivers-cases.mjs` | 2 | `tests/era-campaign-string-receivers.test.mts`, `work/browser-tests/wog-henchmen-native-e2e.mjs` |
| `work/browser-tests/wog-henchmen-signed-experience-cases.mjs` | 2 | `tests/era-henchmen-signed-experience.test.mts`, `work/browser-tests/wog-henchmen-native-e2e.mjs` |
| `docs/typescript-migration/evidence/browser-modules/dom-environment.mjs` | 1 | `docs/typescript-migration/evidence/browser-modules/cases/hosting-bootstrap.mts` |
| `scripts/era-bridge/artifacts/eye278-contract.mjs` | 1 | `scripts/era-bridge/artifacts/eye278-contract.test.mts` |
| `scripts/era-bridge/artifacts/eyes275276-validation.mjs` | 1 | `tests/era-eyes275276-validation.test.mts` |
| `scripts/era-bridge/artifacts/install-reviewed-oblivion.mjs` | 1 | `tests/era-oblivion-artifact.test.mts` (commande) |
| `scripts/era-bridge/artifacts/oblivion.mjs` | 1 | `tests/era-oblivion-artifact.test.mts` |
| `scripts/era-bridge/artifacts/silence-cape.mjs` | 1 | `tests/era-silence-cape.test.mts` |
| `scripts/era-bridge/campaigns/admission.mjs` | 1 | `tests/era-campaign-admission.test.mts` |
| `scripts/era-bridge/campaigns/build-admitted-catalog.mjs` | 1 | `tests/era-campaign-catalog-admission.test.mts` |
| `scripts/era-bridge/campaigns/build-native-metadata.mjs` | 1 | `tests/era-campaign-media.test.mts` |
| `scripts/era-bridge/campaigns/build-native-registry.mjs` | 1 | `tests/era-campaign-native-registry.test.mts` |
| `scripts/era-bridge/campaigns/generate-demolition-data.mjs` | 1 | `tests/era-campaign-demolition.test.mts` (commande) |
| `scripts/era-bridge/campaigns/generate-fire-art.mjs` | 1 | `tests/era-campaign-fire.test.mts` |
| `scripts/era-bridge/campaigns/legacy-importer.mjs` | 1 | `tests/era-campaign-legacy.test.mts` |
| `scripts/era-bridge/creatures/archer-profiles.mjs` | 1 | `tests/era-final-experience.test.mts` |
| `scripts/era-bridge/creatures/biology.mjs` | 1 | `tests/era-native-closed-biology.test.mts` |
| `scripts/era-bridge/creatures/original-faerie.mjs` | 1 | `tests/era-original-faerie.test.mts` |
| `scripts/era-bridge/creatures/source-experience-defaults.mjs` | 1 | `tests/era-source-experience-defaults.test.mts` |
| `scripts/era-bridge/creatures/source-sorceress316.mjs` | 1 | `tests/era-sorceress316.test.mts` |
| `scripts/era-bridge/creatures/source-xp-admission.mjs` | 1 | `tests/era-source-xp-admission.test.mts` |
| `scripts/era-bridge/creatures/source-xp-ledger.mjs` | 1 | `tests/era-source-xp-ledger.test.mts` |
| `scripts/era-bridge/creatures/source-xp-migration.mjs` | 1 | `tests/era-source-xp-admission.test.mts` |
| `scripts/era-bridge/creatures/source-xp-reviewed-rows.mjs` | 1 | `tests/era-source-xp-ledger.test.mts` |
| `scripts/era-bridge/creatures/source241-proxy-policy.mjs` | 1 | `tests/era-source241-proxy-policy.test.mts` |
| `scripts/era-bridge/creatures/stat-plan.mjs` | 1 | `tests/era-source35-stat-review.test.mjs` |
| `scripts/era-bridge/gameplay/advanced-class-identity.mjs` | 1 | `tests/era-campaign-locals.test.mts` |
| `scripts/era-bridge/gameplay/advanced-class-points.mjs` | 1 | `tests/era-campaign-structured.test.mts` |
| `scripts/era-bridge/gameplay/advanced-class-skill-levels.mjs` | 1 | `tests/era-campaign-skill-levels.test.mts` |
| `scripts/era-bridge/gameplay/henchmen.mjs` | 1 | `tests/era-henchmen-contract.test.mts` |
| `scripts/era-bridge/gameplay/reference.mjs` | 1 | `tests/era-gameplay-reference.test.mts` |
| `scripts/era-bridge/horn266/contracts.mjs` | 1 | `tests/era-horn266-source.test.mts` |
| `scripts/era-bridge/objects/activate-adventure-port.mjs` | 1 | `tests/era-adventure-admission-binding.test.mts` |
| `scripts/era-bridge/objects/bank-sound-policies.mjs` | 1 | `tests/era-bridge-bank-review.test.mjs` (calculé) |
| `scripts/era-bridge/objects/creature244-identity.mjs` | 1 | `tests/era-creature244-identity.test.mts` |
| `scripts/era-bridge/objects/legacy-wog-dwellings.mjs` | 1 | `tests/era-bridge-legacy-wog-dwellings.test.mts` (calculé) |
| `scripts/era-bridge/objects/mysterious-cave.mjs` | 1 | `tests/era-mysterious-cave.test.mts` |
| `scripts/era-bridge/objects/native-proof-index.mjs` | 1 | `tests/era-native-proof-index.test.mjs` |
| `scripts/era-bridge/objects/source-dwelling-extra-services.mjs` | 1 | `tests/era-dwelling-extra-services.test.mts` |
| `scripts/era-bridge/objects/source-dwelling-services.mjs` | 1 | `tests/era-dwelling-closure.test.mts` |
| `scripts/era-bridge/objects/source-recruitment-access.mjs` | 1 | `tests/era-source-recruitment-access.test.mts` |
| `scripts/era-bridge/objects/source-replacements.mjs` | 1 | `tests/era-object-replacements.test.mts` |
| `scripts/era-bridge/objects/stage-six-banks.mjs` | 1 | `tests/era-bank-actors.test.mjs` |
| `scripts/era-bridge/objects/third-upgrade-costs.mjs` | 1 | `tests/era-third-upgrade-costs.test.mjs` |
| `scripts/era-bridge/roster8/artifact-prerequisite-sources.mjs` | 1 | `tests/era-artifact-prerequisite-source.test.mts` |
| `scripts/era-bridge/roster8/conflux-source.mjs` | 1 | `tests/era-conflux-source.test.mjs` |
| `scripts/era-bridge/roster8/demonology-source.mjs` | 1 | `tests/era-demonology-source.test.mts` |
| `scripts/era-bridge/roster8/dragonling-evolution-validation.mjs` | 1 | `tests/era-dragonling-evolution-validation.test.mts` |
| `scripts/era-bridge/roster8/dungeon-source.mjs` | 1 | `tests/era-dungeon-source.test.mts` |
| `scripts/era-bridge/roster8/eighth-town-access.mjs` | 1 | `tests/era-eighth-town-access.test.mjs` |
| `scripts/era-bridge/roster8/faerie-dragonling.mjs` | 1 | `tests/era-faerie-dragonling.test.mts` |
| `scripts/era-bridge/roster8/fortress-counterstrikes.mjs` | 1 | `tests/era-fortress-counterstrikes.test.mts` |
| `scripts/era-bridge/roster8/inferno-source.mjs` | 1 | `tests/era-inferno-source.test.mts` |
| `scripts/era-bridge/roster8/mithril-golem.mjs` | 1 | `tests/era-mithril-golem.test.mts` |
| `scripts/era-bridge/roster8/neutral-transform-source.mjs` | 1 | `tests/era-neutral-transform-source.test.mts` |
| `scripts/era-bridge/roster8/primal-faerie.mjs` | 1 | `tests/era-primal-faerie.test.mts` |
| `scripts/era-bridge/roster8/primordial-source.mjs` | 1 | `tests/era-primordial-source.test.mts` |
| `scripts/era-bridge/roster8/rust-dragonling.mjs` | 1 | `tests/era-rust-dragonling.test.mts` |
| `scripts/era-bridge/roster8/source-biology.mjs` | 1 | `tests/era-eighth-town-access.test.mjs` |
| `scripts/era-bridge/roster8/spring-spirit.mjs` | 1 | `tests/era-spring-spirit.test.mts` |
| `scripts/era-bridge/roster8/stronghold-source.mjs` | 1 | `tests/era-creature-spell-immunity.test.mts` |
| `scripts/era-bridge/roster8/templar-caster.mjs` | 1 | `tests/era-templar-caster.test.mts` |
| `scripts/era-bridge/roster8/town-access.mjs` | 1 | `tests/era-bridge-roster8.test.mts` |
| `work/browser-tests/adibou-native-e2e.mjs` | 1 | `tests/quality/packaged-checks.sh` (commande) |
| `work/browser-tests/army-upgrades-native-e2e.mjs` | 1 | `tests/quality/packaged-checks.sh` (commande) |
| `work/browser-tests/battle-accessibility-e2e.mjs` | 1 | `tests/quality/quality-journeys.sh` (commande) |
| `work/browser-tests/battle-commander-layout-e2e.mjs` | 1 | `tests/quality/quality-journeys.sh` (commande) |
| `work/browser-tests/battle-guidance-e2e.mjs` | 1 | `tests/quality/engine-journeys/services-1.txt` (commande) |
| `work/browser-tests/build-goonk-motion.mjs` | 1 | `work/browser-tests/build-goonk.mjs` |
| `work/browser-tests/build-goonk-third.mjs` | 1 | `work/browser-tests/build-goonk.mjs` |
| `work/browser-tests/build-goonk-town.mjs` | 1 | `work/browser-tests/build-goonk.mjs` |
| `work/browser-tests/creature-inspection-landscape-e2e.mjs` | 1 | `tests/quality/quality-journeys.sh` (commande) |
| `work/browser-tests/creature-power-e2e.mjs` | 1 | `tests/quality/quality-journeys.sh` (commande) |
| `work/browser-tests/creature-purchase-composition-e2e.mjs` | 1 | `tests/quality/quality-journeys.sh` (commande) |
| `work/browser-tests/creature-upgrade-layout-e2e.mjs` | 1 | `tests/quality/quality-journeys.sh` (commande) |
| `work/browser-tests/era-native-closed-fixture.mjs` | 1 | `tests/era-native-closed-fixture.test.mts` |
| `work/browser-tests/general-review-native-e2e.mjs` | 1 | `tests/quality/engine-journeys/services-1.txt` (commande) |
| `work/browser-tests/guild-intelligence-native-e2e.mjs` | 1 | `tests/quality/engine-journeys/services-2.txt` (commande) |
| `work/browser-tests/hero-army-details-native-e2e.mjs` | 1 | `tests/quality/packaged-checks.sh` (commande) |
| `work/browser-tests/hero-spellbook-native-e2e.mjs` | 1 | `tests/quality/packaged-checks.sh` (commande) |
| `work/browser-tests/loading-e2e.mjs` | 1 | `tests/quality/engine-journeys/installation-1.txt` (commande) |
| `work/browser-tests/map-overview-native-e2e.mjs` | 1 | `tests/quality/engine-journeys/exploration-1.txt` (commande) |
| `work/browser-tests/menu-e2e.mjs` | 1 | `tests/quality/engine-journeys/preparation-1.txt` (commande) |
| `work/browser-tests/menu-launch-e2e.mjs` | 1 | `tests/quality/packaged-checks.sh` (commande) |
| `work/browser-tests/new-game-in-session-e2e.mjs` | 1 | `tests/quality/engine-journeys/preparation-1.txt` (commande) |
| `work/browser-tests/offline-install-retry-e2e.mjs` | 1 | `tests/quality/quality-journeys.sh` (commande) |
| `work/browser-tests/offline-release-e2e.mjs` | 1 | `tests/quality/quality-journeys.sh` (commande) |
| `work/browser-tests/recruitment-screens-regression-e2e.mjs` | 1 | `tests/quality/quality-journeys.sh` (commande) |
| `work/browser-tests/recruitment-selection-scroll-e2e.mjs` | 1 | `tests/quality/quality-journeys.sh` (commande) |
| `work/browser-tests/session-recovery-e2e.mjs` | 1 | `tests/quality/packaged-checks.sh` (commande) |
| `work/browser-tests/source35-inspect-contract.mjs` | 1 | `tests/era-source35-inspect-contract.test.mts` |
| `work/browser-tests/spell-reuse-transition-e2e.mjs` | 1 | `tests/quality/quality-journeys.sh` (commande) |
| `work/browser-tests/tavern-army-details-native-e2e.mjs` | 1 | `tests/quality/packaged-checks.sh` (commande) |
| `work/browser-tests/town-navigation-native-e2e.mjs` | 1 | `tests/quality/engine-journeys/exploration-1.txt` (commande) |
| `work/browser-tests/tum-preinit.test.mjs` | 1 | `tests/tum-browser-fixtures.test.mts` |
| `work/browser-tests/tum-third-upgrade-cost-order.mjs` | 1 | `tests/era-third-upgrade-costs.test.mjs` |
| `work/browser-tests/ui-hosting-fallback-e2e.mjs` | 1 | `tests/quality/packaged-checks.sh` (commande) |
| `work/browser-tests/weekly-context-rail-e2e.mjs` | 1 | `tests/quality/quality-journeys.sh` (commande) |
| `work/browser-tests/wog-advanced-class-identity-cases.mjs` | 1 | `work/browser-tests/wog-henchmen-native-e2e.mjs` |
| `work/browser-tests/wog-advanced-class-points-cases.mjs` | 1 | `work/browser-tests/wog-henchmen-native-e2e.mjs` |
| `work/browser-tests/wog-commander-words-cases.mjs` | 1 | `work/browser-tests/wog-henchmen-native-e2e.mjs` |
| `work/browser-tests/wog-era3-dynamic-arrays-cases.mjs` | 1 | `tests/era-campaign-dynamic-local-arrays.test.mjs` |
| `work/browser-tests/wog-era3-local-arrays-cases.mjs` | 1 | `tests/era-campaign-local-arrays.test.mts` |
| `work/browser-tests/wog-era3-numeric-calls-fixture.mjs` | 1 | `work/browser-tests/wog-henchmen-native-e2e.mjs` |
| `work/browser-tests/wog-henchmen-ai-no-actor-cases.mjs` | 1 | `work/browser-tests/wog-henchmen-native-e2e.mjs` |
| `work/browser-tests/wog-henchmen-ai-reward-cases.mjs` | 1 | `work/browser-tests/wog-henchmen-native-e2e.mjs` |
| `work/browser-tests/wog-henchmen-banner-block-cases.mjs` | 1 | `work/browser-tests/wog-henchmen-native-e2e.mjs` |
| `work/browser-tests/wog-henchmen-battle-experience-cases.mjs` | 1 | `work/browser-tests/wog-henchmen-native-e2e.mjs` |
| `work/browser-tests/wog-henchmen-battle-outcomes-cases.mjs` | 1 | `work/browser-tests/wog-henchmen-native-e2e.mjs` |
| `work/browser-tests/wog-henchmen-prompt-cases.mjs` | 1 | `work/browser-tests/wog-henchmen-native-e2e.mjs` |
| `work/browser-tests/wog-henchmen-town-resurrection-cases.mjs` | 1 | `work/browser-tests/wog-henchmen-native-e2e.mjs` |
| `work/browser-tests/wog-map-army-growth-cases.mjs` | 1 | `work/browser-tests/wog-henchmen-native-e2e.mjs` |
| `work/browser-tests/wog-map-darkness-cases.mjs` | 1 | `work/browser-tests/wog-henchmen-native-e2e.mjs` |
| `work/browser-tests/wog-map-double-artifacts-cases.mjs` | 1 | `work/browser-tests/wog-henchmen-native-e2e.mjs` |
| `work/browser-tests/wog-map-eighth-upgrades-cases.mjs` | 1 | `work/browser-tests/wog-henchmen-native-e2e.mjs` |
| `work/browser-tests/wog-map-extra-dwellings-cases.mjs` | 1 | `tests/era-map-extra-dwellings.test.mts` |
| `work/browser-tests/wog-map-fortless-cases.mjs` | 1 | `tests/era-map-fortless.test.mts` |
| `work/browser-tests/wog-map-grails-cases.mjs` | 1 | `tests/era-map-grails-native.test.mts` |
| `work/browser-tests/wog-map-grounded-fliers-cases.mjs` | 1 | `tests/era-map-grounded-fliers.test.mts` |
| `work/browser-tests/wog-map-inverted-speeds-cases.mjs` | 1 | `tests/era-map-inverted-speeds.test.mts` |
| `work/browser-tests/wog-map-level-artifact-cases.mjs` | 1 | `work/browser-tests/wog-henchmen-native-e2e.mjs` |
| `work/browser-tests/wog-map-level-artifact-visit-cases.mjs` | 1 | `work/browser-tests/wog-henchmen-native-e2e.mjs` |
| `work/browser-tests/wog-map-monthly-visits-cases.mjs` | 1 | `tests/era-map-monthly-visits.test.mjs` |
| `work/browser-tests/wog-map-no-shooting-cases.mjs` | 1 | `work/browser-tests/wog-henchmen-native-e2e.mjs` |
| `work/browser-tests/wog-mithril-dwelling-levels-cases.mjs` | 1 | `tests/era-mithril-dwelling-levels.test.mts` |
| `work/browser-tests/wog-mithril-live-levels-cases.mjs` | 1 | `tests/era-mithril-live-levels.test.mts` |
| `work/browser-tests/wog-mithril-source-option-cases.mjs` | 1 | `tests/era-mithril-source-options.test.mts` |
| `work/browser-tests/wog-options-stability-e2e.mjs` | 1 | `tests/quality/quality-journeys.sh` (commande) |
| `work/browser-tests/wog-rogue-ambush-cases.mjs` | 1 | `work/browser-tests/wog-henchmen-native-e2e.mjs` |
| `work/browser-tests/wog-source-artifact-capacity-cases.mjs` | 1 | `work/browser-tests/wog-henchmen-native-e2e.mjs` |
| `work/browser-tests/wog-source-artifact-grant-cases.mjs` | 1 | `work/browser-tests/wog-henchmen-native-e2e.mjs` |
| `work/browser-tests/wog-source-artifact-native-assembly-cases.mjs` | 1 | `work/browser-tests/wog-henchmen-native-e2e.mjs` |
| `work/browser-tests/wog-source-artifact-pool-cases.mjs` | 1 | `work/browser-tests/wog-henchmen-native-e2e.mjs` |
| `work/browser-tests/wog-specialist-layout-e2e.mjs` | 1 | `tests/quality/quality-journeys.sh` (commande) |
| `work/browser-tests/wog-temporary-battle-army-cases.mjs` | 1 | `work/browser-tests/wog-henchmen-native-e2e.mjs` |
| `work/browser-tests/wog-town-banner-cases.mjs` | 1 | `work/browser-tests/wog-henchmen-native-e2e.mjs` |

## Imports calculés examinés

Pour les chemins par défaut du dépôt, ces quatorze expressions ne désignent
aucun des 1 034 fichiers historiques. Les copies de hosting-bootstrap et
les entrées web correspondent à des sorties de construction. Les deux
chargements des tests de couverture lisent le dossier child-coverage-merge
ou ses copies. Les contrats des outils visuels et des workers chargent
des utilitaires actifs. Aucun fichier gelé dans work/browser-tests ne
correspond au suffixe -screen-cases.mjs lu par tooling-graph. Les règles
de couverture ciblent deux fichiers .mts. Le chemin par défaut de TUM_SOUND_MODULE pointe vers
le lecteur TypeScript. Refaire cette analyse en cas
de nouvelle cible ou de changement des chemins de chargement.

| Consommateur | Expression |
| --- | --- |
| `docs/typescript-migration/evidence/browser-modules/cases/hosting-bootstrap.mts` | `` pathToFileURL(entry).href `` |
| `tests/era-bank-sound-assets.test.mjs` | `` pathToFileURL(process.env.TUM_SOUND_MODULE\|\|path.join(project,'tests/fixtures/era-gameplay/bank-sounds.mts')) `` |
| `tests/mithril-resources.test.mts` | `` pathToFileURL(path.join(project,'web/resources.mjs')) `` |
| `tests/quality/browser-declarations.test.mjs` | `` join(root, 'web', `${name}.mjs`) `` |
| `tests/quality/child-verification.test.mts` | `` pathToFileURL(join(TOOLS, script)).href `` |
| `tests/quality/child-verification.test.mts` | `` pathToFileURL(join(directory, suite)).href `` |
| `tests/quality/native-fixtures/hill-bridge-contract.mjs` | `` bridgeUrl `` |
| `tests/quality/native-fixtures/screen-deps-contract.mjs` | `` source.href `` |
| `tests/quality/native-fixtures/storage-bootstrap-contract.mjs` | `` pathToFileURL(source).href `` |
| `tests/quality/native-fixtures/visual-runner-contract.mjs` | `` pathToFileURL(join(workspace, 'tests/quality/visual', name)) `` |
| `tests/quality/scripts-build-site-100.test.mjs` | `` installedBootstrap `` |
| `tests/quality/visual/tooling-graph.mts` | `` join(root, file) `` |
| `tools/migration-harness/native-coverage-fixtures/generic-coverage-rule.test.mts` | `` `./tests/quality/${target.file}` `` |
| `work/browser-tests/wog-advanced-review.mjs` | `` new URL('./web/i18n.mjs', location.href) `` |

## Dépendances transitives des modules historiques

À partir des 169 cibles directes, les imports littéraux entre fichiers
historiques ajoutent 26 modules au premier niveau puis un au deuxième.
Cela donne **196 modules distincts** en incluant les dépendances indirectes.
Ce total décrit les chemins présents dans les sources. Il ne prouve pas
que chaque fonction est appelée. Il ne s’ajoute ni au G0 ni aux 1 063
originaux à conserver.

Pour reproduire ce relevé, reprendre le parcours AST sur les entrées de
`historical_evidence`. Pour chaque niveau, conserver les cibles absentes
de tous les niveaux précédents et répéter jusqu’à épuisement. Les 32
appels calculés nommés `require` trouvés dans le périmètre atteignable
appartiennent à la fonction de vérification locale de
`scripts/era-bridge/campaigns/legacy-importer.mjs`, ligne 12. Leurs
arguments sont des conditions. Continuer l’audit des chemins construits
en dehors des imports, notamment dans les sous-processus.

Le lecteur de sons reste appelé par l’importateur historique des objets.
Le cache d’expérience, les points de vie des demeures et les améliorations
restent accessibles indirectement malgré le remplacement de leur import
direct dans les tests. Réutiliser les contrats stricts quand les parents
actifs seront migrés. Laisser les liens entre originaux inchangés.

| Niveau après la cible directe | Module historique | Parents du niveau précédent |
| ---: | --- | --- |
| 1 | `scripts/era-bridge/campaigns/local-bindings.mjs` | `scripts/era-bridge/campaigns/parser.mjs` |
| 1 | `scripts/era-bridge/campaigns/program-merger.mjs` | `scripts/era-bridge/campaigns/importer.mjs`, `scripts/era-bridge/campaigns/native-compiler.mjs` |
| 1 | `scripts/era-bridge/creatures/native-closed-upgrade-source.mjs` | `scripts/era-bridge/objects/source-recruitment-access.mjs`, `scripts/era-bridge/objects/stage-dwelling-closure.mjs` |
| 1 | `scripts/era-bridge/creatures/source-xp-cache-bindings.mjs` | `scripts/era-bridge/creatures/source-xp-ledger.mjs` |
| 1 | `scripts/era-bridge/creatures/source-xp-cache14.mjs` | `scripts/era-bridge/creatures/source-xp-admission.mjs`, `scripts/era-bridge/objects/stage-dwelling-closure.mjs` |
| 1 | `scripts/era-bridge/creatures/source-xp-jsonc-members.mjs` | `scripts/era-bridge/creatures/source-xp-migration.mjs` |
| 1 | `scripts/era-bridge/objects/sound-assets.mjs` | `scripts/era-bridge/objects/importer.mjs` |
| 1 | `scripts/era-bridge/objects/source-dwelling-experience-services.mjs` | `scripts/era-bridge/objects/stage-dwelling-closure.mjs` |
| 1 | `scripts/era-bridge/objects/source-dwelling-flat-health.mjs` | `scripts/era-bridge/objects/stage-dwelling-closure.mjs` |
| 1 | `scripts/era-bridge/roster8/def-frame.mjs` | `scripts/era-bridge/objects/stage-dwelling-closure.mjs`, `scripts/era-bridge/objects/stage-six-banks.mjs` |
| 1 | `scripts/era-bridge/roster8/demonology-ui-assets.mjs` | `scripts/era-bridge/roster8/demonology-source.mjs` |
| 1 | `work/browser-tests/build-creature-icons.mjs` | `work/browser-tests/build-goonk-motion.mjs` |
| 1 | `work/browser-tests/build-goonk-poses.mjs` | `work/browser-tests/build-goonk-motion.mjs`, `work/browser-tests/build-goonk-third.mjs` |
| 1 | `work/browser-tests/build-map-castle-hd.mjs` | `work/browser-tests/build-goonk-town.mjs` |
| 1 | `work/browser-tests/build-town-hd.mjs` | `work/browser-tests/build-goonk-town.mjs` |
| 1 | `work/browser-tests/creature-town-fixture.mjs` | `work/browser-tests/guild-intelligence-native-e2e.mjs`, `work/browser-tests/tavern-army-details-native-e2e.mjs`, `work/browser-tests/town-navigation-native-e2e.mjs` |
| 1 | `work/browser-tests/goonk-building-art.mjs` | `work/browser-tests/build-goonk-town.mjs` |
| 1 | `work/browser-tests/tum-fixture-preinit.mjs` | `work/browser-tests/tum-preinit.test.mjs` |
| 1 | `work/browser-tests/tum-native-diagnostics.mjs` | `work/browser-tests/tum-preinit.test.mjs` |
| 1 | `work/browser-tests/tum-native-guard-roster.mjs` | `work/browser-tests/tum-preinit.test.mjs` |
| 1 | `work/browser-tests/tum-native-options.mjs` | `work/browser-tests/tum-preinit.test.mjs` |
| 1 | `work/browser-tests/tum-preview-provenance.mjs` | `work/browser-tests/tum-preinit.test.mjs` |
| 1 | `work/browser-tests/wog-advanced-class-skill-levels-fixture.mjs` | `work/browser-tests/wog-advanced-core-cases.mjs` |
| 1 | `work/browser-tests/wog-map-double-artifacts-ai-cases.mjs` | `work/browser-tests/wog-map-double-artifacts-cases.mjs` |
| 1 | `work/browser-tests/wog-map-double-artifacts-compatibility-cases.mjs` | `work/browser-tests/wog-map-double-artifacts-cases.mjs` |
| 1 | `work/browser-tests/wog-map-double-artifacts-failed-primary-cases.mjs` | `work/browser-tests/wog-map-double-artifacts-cases.mjs` |
| 2 | `work/browser-tests/clean-goonk-legacy-frames.mjs` | `work/browser-tests/build-goonk-poses.mjs` |

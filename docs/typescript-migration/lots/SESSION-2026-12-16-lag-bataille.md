# Lag des batailles mobiles et compilation native du moteur (16 et 17 décembre 2026)

Hors migration TypeScript. Demande de Franky : supprimer durablement le lag des déplacements et des attaques en bataille, et compiler le moteur WebAssembly sur son Mac sans Docker.

## Mesure de départ

Capture sur le Huawei P30 Pro (Android 10, Chrome 158, Pages `eb27f68a`), dans `heroes-goonk-captures/2026-12-16-lag-android/` (hors dépôt, rapport `ANALYSE.md`).

- Combat en vue verticale. 58 images/s hors combat, 43 en combat, p99 115 ms, 16 images au-delà de 100 ms, pire 379 ms.
- Fil principal occupé à 55 % ; ramasse-miettes, mémoire, thermique et autres onglets hors de cause.
- Causes, par impact :
  1. chargement paresseux des images de créatures au premier affichage (`CAnimation::loadFrame` puis contour, ombre et optimisation de surface) ;
  2. état mobile côté JS : `resourceIconURL` parcourait le manifeste à chaque publication, et `clientWidth` forçait des mises en page ;
  3. atlas des créatures et plans verticaux redessinés toutes les 50 ms ;
  4. rendu natif complet du champ de bataille, invisible en vue verticale.

## Pourquoi le lag revenait

`docs/performance/PERFORMANCE_HANDOFF.md` corrigeait déjà une seule cause (portée recalculée pour chaque case) et laissait l'atlas et la copie GPU. Aucun contrôle ne mesurait la fluidité. Le test sur Mac à 60 images/s ne reproduit pas le téléphone. Chaque nouvel écran ou nouvelle donnée ajoutait du travail au fil principal sans qu'aucun contrôle n'échoue.

## Delta

- JS :
  - `web/resources.mjs` : URL d'icône résolue une fois par manifeste ;
  - `web/root-size.mjs` : taille de `#mobile-app` lue une fois par redimensionnement (`ResizeObserver`), utilisée par `web/mobile.mjs` ;
  - `placeMithrilAction` (`web/ui/controls.mjs`) ne mesure plus en dehors de la carte.
- C++ (`work/vcmi-wasm/client`) :
  - `CreatureAnimation::warmNextFrame` et `BattleStacksController::warmAnimations` : préchauffage des groupes d'animation avec un budget de 8 ms par image au repos et de 2 ms pendant une animation ;
  - compteur `lateFrameLoads` (image chargée au moment du dessin) ;
  - atlas incrémental avec `isolatedStackSignature`, tuiles réutilisées et publication sautée sans changement ;
  - plans verticaux non republiés à l'identique ;
  - rendu natif du champ sauté en vue verticale ;
  - export `vcmiMobilePerformanceCounters`, exécuté sur le fil du moteur, qui publie `window.goonkPerformanceCounters`.
- Moteur : `outputs/vcmi-wasm-goonk-0.4.314-battle-performance-engine.tar.gz`, choisi par `scripts/prepare-web.mjs`. Les empreintes des validations ERA sont mises à jour pour les fichiers sources modifiés.

## Compilation native sans Docker

- Emscripten 4.0.23, la version historique (`outputs/test-results.json`, `build.js.yaml`), est installé dans `work/toolchain/emsdk` (ignoré) par `scripts/wasm-native/setup.sh`.
- `scripts/wasm-native/build-engine.sh` précompile les ports SDL, zlib, FreeType et HarfBuzz, configure `work/vcmi-wasm/emscripten` en MinSizeRel, puis compile en `-j4` par défaut. La compilation repasse en `-j2` si la mémoire libre tombe sous 15 %.
- Les dépendances suivent `CMakeLists.txt` : Boost 1.86.0, oneTBB 2022.0.0, minizip-ng 4.1.0, libsquish. `VCMI_WASM_JOBS` limite aussi `b2`. `CMAKE_POLICY_VERSION_MINIMUM=3.5` permet aux dépendances anciennes de se configurer avec CMake 4.
- `node scripts/wasm-native/pack-engine.mjs` produit l'archive (propriétaire root, sans attributs étendus macOS) et affiche son SHA-256.
- Portabilité corrigée :
  - les ports doivent exister avant la première compilation (verrou du cache emsdk sinon) ;
  - minizip-ng doit trouver zlib. Sinon les cartes `.vmap` deviennent illisibles (« Map MAPS/000-GOONK is invalid. Message: vector »). Le script refuse un minizip configuré sans zlib.

## Garde de performance

`work/browser-tests/battle-performance-native-e2e.mjs` est bloquant dans l'étape packagée de `pages.yml`, et son rapport est publié comme artefact `battle-performance`.

Le scénario lance une bataille scriptée en vue verticale 390×740 (20 Piquiers, 10 Archers, 6 Griffons contre 60 Piquiers). Il attend la fin du préchauffage, ralentit le CPU par 4, puis joue le combat automatique pendant quatre tours au plus.

Budget (`work/browser-tests/battle-performance-budget.mjs`) :

- 0 chargement d'image en plein combat et réutilisation de l'atlas ;
- au plus 6 publications d'état par seconde ;
- au plus 5 % d'images au-delà de 50 ms ;
- au plus 4 images au-delà de 100 ms ;
- p95 inférieur ou égal à 67 ms.

Calibrage sur Mac M4 Pro, Chromium de Playwright, trois passages par moteur :

| Moteur | Images > 50 ms | Images > 100 ms | p50 | p95 | Publications/s |
| --- | --- | --- | --- | --- | --- |
| 0.4.313 (avant) | 10,7 à 14,3 % | 6 à 11 | 33 ms | 67 à 83 ms | 3,5 à 3,8 |
| 0.4.314 (après) | 0,7 à 1,8 % | 1 | 16,7 ms | 33 à 50 ms | 3,7 à 3,8 |

## Validations

- `npm test` : 992 tests réussis, 0 échec (moteur 0.4.314).
- Couverture Vitest : 1 498 tests, 252 fichiers à 100 % sur les quatre mesures.
- `node scripts/verify-web-inputs.mjs`, `npm run build:web`, `npm run verify:web` réussis.
- Garde de performance : trois passages verts sur le moteur final.
- `node scripts/check-cpp-comments.mjs check` réussi.
- Cartes `.vmap` 000 à 004 visibles au lobby avec le moteur final.

## Lissage du début de bataille (17 décembre)

- Moteur : `BattleStacksController::warmAnimations` vérifie l’échéance avant chaque image et non après, prépare une seule image par passage (`CreatureAnimation::warmNextFrame`), commence par l’orientation affichée de chaque pile et s’interrompt pendant les animations d’action. Budget de 4 ms par image.
- Archive reconstruite en natif (`-j4`, sans Docker) : `b2c793d2a1be49b4e0570a7996801b6bca78f2d5e94b25ef9207c821da7e9eac` ; empreintes de `verify-web-inputs.mjs`, `assert-native-source-bindings.mjs` et des validations ERA mises à jour.
- Garde : l’enregistrement commence avant l’ouverture de la bataille ; les 5 premières secondes jusqu’au préchargement complet sont jugées à part (au plus 24 images au-delà de 100 ms, pire image 500 ms). Sur Mac chargé par d’autres projets (charge 13 à 28) : ancien moteur 27 à 29 images au-delà de 100 ms à l’ouverture, nouveau 6 à 18.
- Huawei P30 Pro, bataille réelle de Franky, 5 premières secondes : pire image 575 → 115 ms, images au-delà de 100 ms 17 → 1, au-delà de 50 ms 23 → 4. Reste du combat : pire image 148 → 82 ms, aucune au-delà de 100 ms. Franky a joué deux combats ; seul le premier a été capturé (la capture s’arrête à la fin de bataille).
- Mac chargé : le budget général de la garde (5 % d’images lentes) échoue localement (14 %) sur les deux moteurs ; il reste à confirmer sur le runner Linux de Pages.

## Premier run Pages (49955996824, 17 décembre)

Trois contrôles rouges, déploiement non effectué :
- `battle-camera` : en paysage, l’aide de bataille (« Tour 1 · Animation ou tour adverse… ») disparaissait après un passage en portrait. `createRootSize` (0bce0666) ne recalculait la taille qu’au rappel du `ResizeObserver`, après les écouteurs `resize` de `mobile.mjs` : le rendu lisait encore la taille portrait. Correctif : la mesure est oubliée dès `resize`, `orientationchange` et le `resize` du `visualViewport`, écoutés avant ceux de l’écran. Reproduit et vérifié localement (Chromium 716×279) ; deux tests Vitest, couverture du module à 100 %.
- `session recovery on webkit` : stockage WebKit de la CI à 89 % (seuil de tolérance à 90 %) ; le jeu avait lui-même enregistré l’échec du stockage persistant (`heroes-goonk.storage-failed`) et ouvert le menu. Le test accepte désormais ce retour au menu aussi quand le jeu a enregistré cet échec, avec avertissement ; sinon la restauration reste exigée. Réussi localement en WebKit paysage.
- `battle performance budget` : runner Linux environ deux fois plus lent que le Mac M4 Pro de calibrage (p50 33 ms sous ralentissement ×4, 13 % d’images lentes). La CI ralentit désormais le processeur ×2 ; budgets inchangés, compteurs moteur (`lateFrameLoads` à 0, réutilisation de l’atlas) toujours exigés. Ouverture mesurée sur Linux : 22 images au-delà de 100 ms, pire 317 ms.

## Reste à faire

- Mesurer sur le Huawei P30 Pro avec le site local (`adb reverse tcp:8773`).
- Confirmer le budget sur le runner Linux de GitHub Pages au premier push ; ajuster le seuil seulement à partir de plusieurs runs.
- Cause 4 restante : copie complète de la texture (`texSubImage2D`) ; non traitée.
- Publier : aucun push effectué, à la demande du coordinateur.

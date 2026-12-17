# Consignes d’ingénierie C++ pour `work/vcmi-wasm`

Après toute modification affectant le code du moteur, vérifier la compilation WebAssembly en natif depuis la racine du dépôt avec :
`bash scripts/wasm-native/build-engine.sh`
(emsdk 4.0.23 installé par `bash scripts/wasm-native/setup.sh` dans `work/toolchain/emsdk`, sans Docker)

## Références normatives (par ordre de priorité)

1. **C++ Core Guidelines** (sûreté mémoire, ownership RAII, Rule of Zero, interfaces, concurrence).
2. **Google C++ Style Guide** (lisibilité, nommage, organisation des fichiers).
3. **C++ Best Practices (Jason Turner)** (construction, tests, sanitizers, durcissement).

## Langage et gestion mémoire

- Utiliser C++20 ou supérieur, selon la compatibilité du compilateur cible (Emscripten + Clang natif).
- Privilégier RAII, la Rule of Zero et la sémantique de valeur.
- Utiliser `std::unique_ptr` pour l’ownership exclusif ; réserver `std::shared_ptr` au partage réellement nécessaire.
- Ne jamais introduire de pointeur brut propriétaire, ni de `new`/`delete` ou `malloc`/`free` manuels.
- Préférer la bibliothèque standard aux réimplémentations maison ; rendre l’ownership et les durées de vie explicites.

## Architecture et maintenabilité

- Garder la logique métier (ex. `lib/era/`, `server/era/`) découplée de l’infrastructure et testable en standalone sans `StdInc.h` quand c’est possible.
- Ne pas introduire de dépendances circulaires entre headers (`node scripts/check-cpp-quality.mjs`).
- Limiter taille et complexité des nouvelles fonctions (cibles `.clang-tidy` : 60 lignes, 5 paramètres, imbrication 4, complexité cognitive 15).
- Ne pas modifier le code upstream VCMI hors périmètre de la tâche ; éviter les copies inutiles et l’état global mutable.
- Ne jamais masquer silencieusement une erreur ; tester les cas limites et chemins d’échec.

## Vérifications obligatoires

Avant de conclure toute modification C++ :
1. Exécuter `node scripts/check-cpp-quality.mjs --run-standalone` (cycles d’includes, absence de `NOLINT`, compilation `-Wall -Wextra -Wpedantic -Werror` + ASan/UBSan).
2. Vérifier `clang-format`, `clang-tidy` (`work/vcmi-wasm/lib/era/.clang-tidy`) et `cppcheck` sur les fichiers modifiés (et via le workflow CI `.github/workflows/cpp-quality-gate.yml`).
3. Exécuter `node scripts/check-cpp-comments.mjs check` : aucun nouveau commentaire dans le code ERA. Suivre `docs/typescript-migration/comment-policy.md` et le skill `delete-comment` pour réduire les commentaires existants, puis `shrink`.
4. Vérifier le build WebAssembly (`bash scripts/wasm-native/build-engine.sh`) lorsque le moteur publié est touché.

## Interdictions strictes

- Interdire l’ajout de `NOLINT` / `NOLINTNEXTLINE` ou la désactivation de règles lint sans justification suivie et approbation explicite.
- Ne jamais supprimer un test en échec, abaisser un seuil de couverture, désactiver un sanitizer ou assouplir un quality gate pour faire passer une modification.
- Ne jamais affirmer qu’un contrôle a réussi sans l’avoir réellement exécuté.

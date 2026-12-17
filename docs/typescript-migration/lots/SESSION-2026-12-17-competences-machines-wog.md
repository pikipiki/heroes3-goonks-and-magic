# Balistique, Artillerie et Premiers secours WoG

Session du 17 décembre 2026, hors migration TypeScript. Le propriétaire autorise la présentation de ces trois options sans attendre le port des autres compétences améliorées. Les contrôles se font sur le Mac avec Ninja et Playwright, sans Docker. Une nouvelle partie est acceptable. Les anciennes tailles de catalogue restent prises en charge par le sérialiseur.

Base de la session `8be26dd5`. Le catalogue actif relève de trois règles indépendantes de la source ERA figée dans `scripts/era-bridge/gameplay/reference-lock.json`. Artillerie 201 et Premiers secours 204 proviennent du script 30. Les catapultes de terrain relèvent de la règle 55, script 23.

## Delta en cours

- Trois choix WoG pour une nouvelle partie. Le sérialiseur v943 ajoute trois entrées à la suite des 32 précédentes. Les options historiques gardent leurs indices et leurs octets.
- Le moteur applique le tir préalable au sortir de la phase tactique. La résurrection de Premiers secours s'applique à une pile survivante du vainqueur lors de la mise à jour des pertes. Les catapultes de terrain reçoivent leurs propres bonus de tir, avec attaque critique calculée à partir du rang et du niveau du héros.
- Les tests standalone couvrent les calculs de résurrection et la borne du coup critique. Le test du sérialiseur compile et passe en local. La garde C++ standalone ASan/UBSan et le cliquet de commentaires passent. Les quatre tests DOM de la page d'options passent.
- Compilation native incrémentale réussie avec Emscripten 4.0.23, Ninja à deux tâches et Python Homebrew en tête de `PATH`. Le premier empaquetage avait été bloqué par le Python 3.9 de pyenv.
- Le premier parcours Chromium réel a commencé, puis a été interrompu pour appliquer les nouvelles consignes mémoire du propriétaire. La reprise Playwright utilise le garde-fou du Mac, après vérification du swap et du disque, avec priorité réduite et un seul navigateur.
- Matrice de terrain Chromium réussie avec le moteur WebAssembly natif. Les trois rangs ont fourni 1, 2 et 3 catapultes, chacune testée avec un tir réel. Sur 40 archers initialement présents, il en restait 36, 32 et 31 avant le premier tour. La tente a ramené les pertes de piquiers de 13, 6 et 6 à zéro. Le témoin sans options a gardé ses 40 archers au départ, n'a ajouté aucune catapulte et a conservé ses 11 pertes de piquiers.
- Le contrôle de format C++ a révélé des écarts déjà présents dans les deux en-têtes ERA nécessaires au catalogue et à l'activation des options. Le formatage de ces fichiers et des nouvelles sources passe avec clang-format d'Apple. La recompilation qui suit utilise le garde-fou et Ninja à deux tâches.
- Le contrôle de siège Chromium, avec Balistique expert et l'option terrain active, trouve une seule catapulte native de siège. Elle ne propose que des cibles de mur, et le tir a été exécuté dans le moteur.
- Le moteur recompilé est dans `outputs/vcmi-wasm-goonk-0.4.315-wog-war-machine-skills-engine.tar.gz`, SHA-256 `857b0669be9f746586b67355d8ecc9711d07b061a2ffab9ad133da204df98a63`. `node scripts/verify-web-inputs.mjs` passe. L'inventaire ERA a été régénéré après les mises à jour d'empreintes. Les résultats des scénarios historiques restent attribués à leurs moteurs d'origine.
- Le paquet web a été construit et vérifié dans un dossier de compilation isolé. Le vérificateur a contrôlé 11 281 fichiers natifs et 728 799 850 octets transportés.
- La suite Node a obtenu 979 tests verts, 40 ignorés et 13 écarts limités à l'empreinte du document d'inventaire régénéré. Après actualisation de ces liaisons, les 26 tests des fichiers concernés passent et l'inventaire correspond au générateur. Les 8 tests Vitest ciblés et le lint complet JavaScript passent. Les contrôles C++ locaux disponibles ont couvert la compilation, clang-format, les tests standalone ASan/UBSan et le cliquet de commentaires.

## Validation restante

Pousser le lot validé sur `origin/main` et vérifier la publication GitHub Pages avant de reprendre le chantier suivant. Le propriétaire demande ensuite le Compagnon WoG en partie classique.

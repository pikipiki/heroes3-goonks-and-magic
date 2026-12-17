# Statistiques des machines et bouton d’information de l’échange

Lot gameplay et interface, hors migration TypeScript. Les positions des lots TypeScript sont conservées.

La forge et le Dispensaire comparent le niveau actuel au suivant avant l’achat. L’onglet Machines de guerre de la fiche du héros regroupe les trois machines équipées et leurs statistiques au niveau courant. Les points de vie de base, les dégâts du tir, les soins et le mana proviennent des règles du moteur. L’onglet suit l’activation WoG de la partie. Les embranchements d’achat, le format des sauvegardes et les règles de combat sont conservés.

Le bouton d’information des cartes de troupes est aligné en haut à droite dans l’échange entre héros. Les 8 cas de la matrice ciblée passent en français et en anglais, dans Chromium et WebKit, à 320 × 568 et 844 × 390. Les captures de la version précédente reproduisent le placement à gauche.

La compilation WebAssembly incrémentale passe sans Docker sous le garde mémoire. Archive `outputs/vcmi-wasm-goonk-0.4.318-wog-war-machine-stats-engine.tar.gz`, SHA-256 `4ef8aa34b42d9ace268c1f323237143362cffd00d7094592d5a78dc350980a5a`. Le site isolé a été construit et ses 11 281 fichiers natifs vérifiés. Chromium a validé le comparatif, le niveau 4 en fiche et en combat pour chaque machine, les achats, la limite de la forge et le témoin WoG désactivé. La suite Node passe avec 993 tests réussis, 40 ignorés et aucun échec. Les contrôles C++ et les 3 exécutables ASan/UBSan passent.

Les 1 512 tests Vitest passent et les 253 modules soumis au seuil atteignent 100 %. Le lint complet, le lint indexé et le format passent. Le test DOM des deux affichages a été rejoué après regroupement des scénarios.

Le propriétaire a donné son accord permanent pour publier les lots vérifiés de Heroes Goonk sur GitHub Pages. Cette consigne figure dans `AGENTS.md`. Le lot d’interface est validé localement au commit `ad793d5c`, avec la déclaration visuelle `hero-exchange-split`. Pousser le lot et la consigne ensemble, puis vérifier le workflow et le moteur servi.

Le run `50169233501` a validé le contrôle qualité. La comparaison dédiée à l’échange a expiré pendant une capture WebKit à 360 px en anglais. Les quatre cas correspondants passent localement. La matrice générale a confirmé 32 écarts sur le seul écran d’échange. Les captures WebKit locales à 320 px en français montrent le déplacement attendu du bouton. La suite `gameplay` est donc déclarée en plus de `hero-exchange-split` pour la prochaine publication.

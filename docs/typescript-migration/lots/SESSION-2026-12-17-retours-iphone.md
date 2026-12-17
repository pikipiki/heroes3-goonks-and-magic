# Session du 17 décembre 2026 — retours iPhone (14 Pro Max)

Claude Code, checkout principal `main` au-dessus de `0bce0666`, sans push. Compteur non exposé. Les positions des lots TypeScript sont conservées. Le lissage du début des batailles est en cours dans la même copie de travail, sans être commité ; il fera l’objet d’un commit séparé suivi dans le [relais du lag des batailles](SESSION-2026-12-16-lag-bataille.md).

Reproductions avec la fixture de la matrice (`installMatrixRoutes`, `loadMatrixFixture`) dans Chromium et WebKit, en 430×932, 932×430, 873×430 (932 moins la zone sûre de l’encoche), 568×320 et 320×568. Captures avant/après hors dépôt dans `heroes-goonk-captures/2026-12-17-bugs-iphone/`.

## Delta

- Échange entre héros, onglets : « Équipement » et « Troupes » étaient deux boutons à bascule ; l’actif prenait le vert des bascules MUI. Ils passent par `verticalTabsMarkup` (horizontal), donc par de vrais `Tabs` MUI : onglet actif rouge du thème, rôle `tab` et `aria-selected`. La règle dorée propre à l’ancien bouton actif et la grille de deux colonnes sont retirées ; le bandeau garde le fond pierre pour masquer les en-têtes en paysage comme avant.
- Échange entre héros, bouton « i » : il était sous la carte, aligné à droite. La cellule qui porte le conseil devient le cadre de la carte (bordure, fond, états sélectionnée et destination via `:has`) ; le bouton de 48 px occupe sa première rangée, en haut à gauche, et la carte la seconde. Aucun recouvrement de contrôles, conformément à l’audit de la matrice.
- Carte d’aventure en paysage : avec un héros voisin, `mobile-refinement.css` donnait `span 2` aux boutons du bas pour une grille de 6 colonnes ; la grille du rail n’en a que 3, d’où des colonnes implicites et une barre des héros (`1 / -1`) qui s’arrêtait avant la flèche « › ». En paysage, tous les boutons de la barre reprennent `grid-column:auto`. La colonne vide de 12 px de la carte du héros est supprimée et la colonne du nom prend au moins la largeur de « 1 000 000 M » : plus de chevauchement avec « Magie 10/10 » et « Sans grimoire », jusqu’en 568×320.
- Guilde des voleurs, vue Radar : le défilement au doigt sur le graphique déclenchait l’info-bulle MUI X (« Villes / Rouge Rang 1 »), qui apparaissait et disparaissait. Sans pointeur précis (`any-pointer: fine`), le radar n’affiche plus ni info-bulle ni surlignage d’axe ; souris et pavé tactile les gardent.
- Calendrier de la carte en paysage très bas (P30 Pro sous Chrome, barres visibles : 716×223 CSS) : le rail réduit sa case à 48 px, alors que « Recrues 7 j », l’écart de 8 px et « 1J 1S 1M » en demandent 56 ; la date touchait la bordure. Sous 240 px de haut, l’écart passe à 0 et la marge intérieure verticale à 2 px. Nouveau contrôle `map-rail-fit-e2e.mjs` (Chromium et WebKit, de 716×223 à 932×430) dans la suite qualité de Pages : date dans son cadre, nom et mouvement du héros sans chevauchement avec la magie, barre du héros sur toute la largeur. Il échoue sans le correctif.
- Contrôle visuel : nouvelle capture `hero-exchange-split-troop-tabs` dans la suite `hero-exchange-split`, qui vérifie l’onglet « Troupes » sélectionné et le bouton « i » à moins de 8 px du coin haut gauche de sa carte.
- Empreintes ERA mises à jour pour `reference-layout.css`, `src/ui/radar-runtime.mjs` et le paquet généré `web/ui/radar-runtime.mjs`.

## Validations

- Vitest complet avec couverture (`--maxWorkers=4`, Mac chargé par d’autres projets) : 1 499 tests, 100 % des lignes, branches et fonctions. Avec le parallélisme par défaut, 7 tests de l’échange dépassaient 20 s : même durée unitaire qu’au commit précédent, vérifiée dans un worktree.
- `npm test` : 992 tests réussis. Lint et contrôle des commentaires réussis.
- Matrice locale `UI_LANGUAGE=fr`, Chromium et WebKit, 6 tailles : échange (`hero-exchange-split-*`, `exchange`), carte (`map`, `mithril`) et guilde (`thieves-*`) sans aucun constat.
- `map-rail-fit-e2e.mjs` réussi avec le correctif, en échec sur la feuille précédente (716×223).
- Non exécutés : CI Pages (aucun push) et vérification sur l’iPhone. `landscape-controls-e2e.mjs`, hors CI, échoue déjà sur la ville (« Town name shares the right calendar rail »), sans lien avec ce lot.

## Reste à faire

- Faire valider les quatre retours sur l’iPhone, puis pousser avec l’accord de Franky, accompagnés de `Visual-change: gameplay, hero-exchange-split`.
- Suivre le run Pages jusqu’au déploiement.

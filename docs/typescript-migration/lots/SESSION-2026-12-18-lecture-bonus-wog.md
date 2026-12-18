# Lecture des ensembles et des spécialisations WoG

Base publique `4551688c`, workflow Pages `50349065842` réussi. Le lot ajoute la lecture des bonus et des paliers d’ensembles dans la fiche du héros et la comparaison des spécialisations dans le menu natif de carrière. Les règles de jeu et les positions des lots TypeScript restent celles de la base. Les modifications préexistantes de la CI, des matrices, de l’audit UI et des anciens relais restent hors du commit.

Validation prévue avec Ninja natif sous garde-fou, puis les scénarios Chrome et WebKit, en français et anglais et dans les deux orientations.

## État du lot

- La fiche du héros a un onglet « Ensembles d’artefacts » si le héros possède une pièce d’un ensemble pris en charge. Chaque carte indique les pièces équipées et rangées, les bonus actifs et le prochain palier qui modifie les bonus. Les ensembles de classe indiquent les avantages liés aux pièces équipées et aux victoires.
- Le choix de carrière du commandant compare le profil de départ, ses malus, les caractéristiques qui progressent avec les éliminations et les effets spécifiques appliqués par le moteur.
- Ninja natif et la garde C++ ERA passent. Le moteur local porte l’empreinte `b88d1dda0088e130cfd8026154ea89e6767e037acbb18d3152ab47f053c8e9d1`. Les 17 tests ciblés et les huit parcours de contrôle Chrome et WebKit passent. Les captures paysage attendent désormais les dimensions effectives du jeu pour contrôler le rendu après rotation.
- Avant publication, finaliser la revue visuelle avant/après, le lint et la couverture, puis préparer l’archive du moteur et vérifier le workflow GitHub Pages et le site public.

## Vérifications locales

- La référence `4551688c` et le candidat ont été capturés avec les mêmes parties en 390×844 et 932×430, sous Chromium et WebKit. En paysage, la fiche place les bonus actuels à côté des bonus du prochain palier. Le menu de carrière garde le titre et la validation à droite, avec des choix défilants.
- Le retrait des bottes du Feu du dragon ramène l’ensemble à cinq pièces et dévoile le palier à six. Le scénario vérifie aussi l’ouverture de la liste des pièces, l’état « Dans le sac », le retour du bonus après rééquipement et la reprise.
- Le menu de carrière affiche le titre de carrière après le combat, y compris si un nom d’objet ou d’adversaire est encore présent dans l’état mobile. Le choix reste sélectionnable et validable après rotation.
- Vitest : 1 529 tests, avec les quatre mesures à 100 % sur 255 modules. Node : 993 réussis, 40 scénarios facultatifs ignorés. Le lint, le contrôle du paquet Web et la garde C++ autonome passent.
- Les effets de seuil sont maintenant regroupés dans une table native. Cette simplification a suivi le premier passage des analyseurs. Le nouveau paquet est compilé et contrôlé avant le commit. La prochaine action reste un push groupé suivi jusqu’à confirmation du moteur public.

## Retour sur la capture paysage

La colonne du prochain palier affiche les nouveaux totaux des seuls effets qui changent. Pour le Feu du dragon, le passage de cinq à six pièces montre les quatre nouvelles valeurs de caractéristiques et les dégâts des sorts. Les critiques inchangés continuent à figurer dans les bonus actuels. La validation navigateur confirme que le bonus d’attaque passe de +5 à +7 et que les lignes de critique ne sont plus répétées.

## Paquet de publication

Moteur `4858c50edc5b55bdd6cf1554c1fac3235f2df878484b491029e939e5514a5ca2` dans `outputs/vcmi-wasm-goonk-0.4.322-wog-bonus-details-engine.tar.gz`. Le nouveau code natif passe clang-format et clang-tidy avec les en-têtes Emscripten. Cppcheck passe les quatre scénarios autonomes ERA. Son analyse complète du pont client s’arrête dans les macros JavaScript et celle des inclusions isolées s’arrête dans les macros Boost. La compilation native du pont et le démarrage du paquet vérifient son intégration.

Les huit parcours Playwright du paquet final sont verts en français et en anglais sur Chromium et WebKit. Les 1 529 tests Vitest gardent les quatre mesures à 100 % sur 255 modules après la clarification des paliers. Le contrôle final WebKit en français, le lint et la mise à jour Graphify sont terminés. Le résultat de publication doit être confirmé dans le [workflow GitHub Pages](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/workflows/pages.yml).

## Changement de langue en cours de partie

Les ouvertures séparées en français et anglais étaient correctes. L’audit du changement de langue a révélé que le traducteur automatique laissait l’ancien titre d’ensemble et plusieurs libellés de carrière. Le workflow `50373765381` a été annulé avant la publication. Le pont Web redessine désormais ces deux écrans au changement de langue. Le titre et la consigne de carrière, les noms de spécialisation et les pièces de classe correspondent aux deux catalogues natifs. Le changement de langue conserve la carrière sélectionnée et le moteur WebAssembly demeure celui vérifié pour ce lot.

Avant de publier, rejouer les deux parcours avec un changement français–anglais ou anglais–français, vérifier les catalogues natifs sous Vitest, puis contrôler le site public après le push.

Après correction, les huit parcours Playwright changent de langue pendant l’affichage du panneau, puis retrouvent la sélection. Les 1 531 tests Vitest passent avec 100 % sur les quatre mesures pour 256 modules. Les dix contrôles ciblés des preuves WoG et le lint passent également. Le workflow annulé ne comporte aucune étape de déploiement exécutée et le site servait encore le moteur de référence après l’annulation.

# Onglets de la fiche créature du 15 décembre 2026

Codex, compteur non exposé. Checkout isolé `codex/troop-detail-tabs` à partir de `origin/main` (`d6dd6078`). Le commit de référence pour l’aperçu des rangs est `7f149adc`. Le dossier de travail initial conserve ses modifications locales.

- L’onglet Description ouvre la fiche et réutilise la description, les capacités et les sorts actifs existants. L’onglet Statistiques montre les valeurs actuelles et, quand les données du moteur le permettent, le comparateur de rang unique, le radar et la barre d’XP verte. L’option d’expérience désactivée laisse les statistiques seules.
- Les onglets utilisent la fabrique Material UI existante dans `web/ui/vertical-tabs.mjs`, avec une orientation horizontale dans cette fiche. Changer d’onglet conserve le rang sélectionné et garde le canvas.
- En paysage, le titre réserve l’espace de la barre d’actions partagée et le contenu de l’onglet défile. En portrait, le canvas et les onglets occupent la largeur de la fiche.
- Les tests DOM et le contrôle navigateur du rang suivent la nouvelle navigation. La page locale `http://127.0.0.1:8893/game-sheet/index.html` instancie la fiche du jeu avec des données de démonstration. Captures dans `/tmp/goonk-troop-prototype/screens/game-sheet-*.png`.

Prochaine action pour une publication demandée ultérieurement : lancer le scénario moteur natif avec un paquet courant et comparer les captures du jeu avant publication. Aucun commit ni déploiement.

## Validation locale

Compilation MUI réussie. ESLint ciblé et 15 tests Vitest réussis. Chromium et WebKit ont contrôlé l’aperçu à 320 × 568, 568 × 280 et 844 × 390. Les contrôles couvrent la présence de la description et de la capacité, l’état sans XP, le radar et le slider, la conservation du rang, le défilement et l’absence de chevauchement entre le titre et la barre d’actions en paysage. Le scénario temporaire de revue est `/tmp/goonk-review-game-sheet.mjs`.

## Relevé exact du moteur

L’aperçu léger charge les données brutes de `goonkMobileState.creatureUnit` relevées dans une partie de test. Il utilise l’illustration HD du catalogue. Le relevé inclut le nom traduit, le texte de description, toutes les capacités publiées par le moteur, le rang courant de la troupe, ses caractéristiques et les onze entrées de progression. Il conserve les libellés existants, dont « trois coups de nez par attaque » dans la description et « Double frappe / Attaque deux fois » dans la capacité de Paingpaing.

Le paquet de test de `d6dd6078` est servi sur son port local autorisé 18867 avec les modules de fiche du checkout isolé. Le script de rejeu `/tmp/goonk-native-exact-troop.mjs` enregistre les données et captures dans `/tmp/goonk-troop-prototype/native-exact/`. Chromium a validé en français la fiche avec le moteur à 320 × 568, 568 × 280 et 844 × 390. Chromium et WebKit ont validé l’aperçu léger aux trois dimensions, dont la correspondance des cinq valeurs visibles avec le relevé natif.

WebKit a validé le relevé anglais en jeu en portrait à 320 × 568 et après ouverture directe en paysage à 568 × 280. L’activation d’un onglet juste après une rotation du scénario natif est restée intermittente dans le rejeu WebKit. L’aperçu léger passe dans les deux orientations indépendamment de ce scénario natif.

Les caractéristiques du moteur apparaissent désormais dans Description à droite du canvas. En portrait, les onglets occupent toute la largeur au-dessus des deux colonnes. Le cadre du canvas empêche l’illustration d’empiéter sur le panneau. Le second onglet s’intitule « Expérience des troupes » en français et « Troop experience » en anglais. Les tests de géométrie sur l’aperçu à données natives contrôlent les deux colonnes sur Chromium et WebKit aux tailles 320 × 568, 568 × 280 et 844 × 390. Sept tests Vitest ciblés et ESLint passent.

## Comparaison avec la fiche originale en portrait

Capture native du paquet `d6dd6078` avant les onglets dans `/tmp/goonk-troop-prototype/original-layout/chromium/`. À 320 × 568, les valeurs sont alignées à droite dans une colonne à côté du portrait. La description occupe toute la largeur en dessous. Le bloc d’XP apparaît avant les capacités dans cette référence.

La fiche corrigée reprend les deux colonnes en portrait, avec les valeurs alignées sur le même bord. La description et les capacités suivent sur toute la largeur, et le conteneur borné défile sous les onglets. Le navigateur a vérifié que « Double frappe » est dans le premier écran à 320 × 568 et reste atteignable avec une description artificiellement longue. L’aperçu à données natives passe sur Chromium et WebKit aux tailles 320 × 568, 568 × 280 et 844 × 390. Scénario local `/tmp/goonk-review-portrait-powers.mjs`.

La partie native française avec les modules corrigés a aussi passé la comparaison. À 320 × 568, le bloc entier des capacités apparaît entre 461 px et 533 px. Captures finales du moteur dans `/tmp/goonk-troop-prototype/corrected-layout/chromium/`.

## Grands écrans en paysage

La grille générale réduisait la zone de jeu à 56 px de haut aux grands formats paysage, notamment à 1024 × 768. La fiche créature réserve désormais une rangée pleine hauteur à la zone de jeu dans ce format. La barre de ressources et les commandes restent dans la modale. Le contrôle `/tmp/goonk-wide-regression.mjs` vérifie les onglets, les ressources, le slider, le radar et la fermeture sur Chromium et WebKit de 320 à 1280 px, avec des tailles autour de 910 px et de 600 px de hauteur.

## Comparaison avec la fiche originale en paysage

À partir de 720 px de largeur en paysage, la fiche d’inspection reprend les trois colonnes du jeu. Le canvas natif occupe la hauteur à gauche. Les caractéristiques et les capacités, dont les sorts actifs, occupent le centre. La barre de ressources, le titre, les onglets et la description se suivent à droite. Les textes longs restent défilables. Le paysage compact conserve ses deux colonnes.

Le moteur a reproduit la fiche française de Paingpaing à 844 × 390. Son canvas mesure environ 313 × 380 px. La capture complète est disponible dans `game-sheet/paysage-jeu.png` dans le dossier du prototype. Le prototype interactif réutilise une image fixe extraite de ce canvas. Le jeu conserve son rendu animé. Les valeurs sont celles de la partie de test.

Le scénario `/tmp/goonk-landscape-regression.mjs` contrôle la géométrie autour de 720 et 910 px et le fonctionnement du radar, du slider et de la fermeture sur Chromium et WebKit. Le scénario `/tmp/goonk-landscape-english.mjs` vérifie le défilement d’une description longue et l’accès au slider dans les deux orientations sur les deux navigateurs. ESLint ciblé et les sept tests de la fiche et du radar passent. Le scénario `/tmp/goonk-native-landscape-match.mjs` permet de refaire la capture native. La branche locale reste à intégrer et à qualifier pour GitHub Pages avant publication.

## Onglet Expérience en paysage

La grille est adaptée à l’onglet Expérience. En paysage large les onglets occupent le haut de la colonne centrale, à côté des commandes. Le panneau défile sous cette bande et utilise les deux colonnes de droite. Le radar s’aligne sur le slider et le tableau de progression. En paysage compact le titre passe au-dessus du portrait pour conserver davantage de hauteur dans le panneau. Le libellé de la section reste accessible via son nom, ce qui retire le titre répété dans le contenu.

Vérifié en jeu à 844 × 390 en français avec la prévisualisation du rang 10, capture `game-sheet/experience-paysage-jeu.png` dans le prototype. Le scénario `/tmp/goonk-xp-gap-regression.mjs` vérifie l’alignement du radar, le retour à Description et la conservation du rang sur Chromium et WebKit de 320 à 1280 px. La vérification en anglais passe en paysage et portrait. Sept tests Vitest et ESLint ciblé passent. La branche locale reste à intégrer avant publication.

## Onglets immobiles et espace supérieur en paysage

La grille est désormais commune à Description et Expérience. En paysage large le titre et les ressources partagent la première rangée, suivie d’une barre d’onglets sur toute la largeur du contenu. En dessous, Description conserve les statistiques et les capacités au centre et le texte à droite. Expérience conserve le curseur et le radar côte à côte. En paysage compact le titre et le portrait sont à gauche, les ressources et les onglets à droite. La zone de jeu occupe toute la hauteur dès le format compact.

Le scénario natif vérifie la position du bandeau d’onglets au changement de sélection et au retour à Description. Les captures du prototype ont été renouvelées à 844 × 390 et une capture compacte à 568 × 280 est disponible. La correction est locale.

## Alignement avec les autres modales en paysage

Comparaison en jeu à 844 × 390 avec Héros et Commandant. La fiche créature replace le titre sous les ressources et la croix, dans la colonne de droite. En paysage large les onglets MUI restent fixés au sommet de la colonne centrale entre les deux vues. Les statistiques courantes ou la progression commencent sous les onglets, avec défilement indépendant en Expérience. Le radar MUI apparaît sous le titre à droite et garde sa position pendant le défilement des valeurs. Le format compact empile ressources, titre, onglets et contenu dans la colonne de droite et conserve le canvas à gauche.

La géométrie des titres, ressources et onglets a passé sur Chromium et WebKit de 320 à 1280 px en français et anglais. Le jeu natif a confirmé les formats 568 × 280 et 844 × 390. Les captures `paysage-jeu.png`, `experience-paysage-jeu.png` et `experience-paysage-compact.png` dans le prototype reflètent ce résultat. Les scénarios temporaires sont `/tmp/goonk-tabs-right-rail.mjs` et `/tmp/goonk-native-tabs-right-rail.mjs`. Le défilement indépendant et le mode sans XP passent sur Chromium et WebKit. Les onze tests Vitest ciblés et ESLint passent. La correction reste locale.

## Portrait stable au changement d’onglet

Les deux vues utilisent désormais la même grille en portrait. Le canvas natif reste monté à la même position et à la même taille. Le défilement d’une description ou d’une liste de capacités longue est porté par le panneau de texte. Le prototype évite aussi de réinitialiser son bitmap lorsque ses dimensions sont identiques.

Le scénario `/tmp/goonk-portrait-stability.mjs` compare le cadre, la définition du bitmap et un pixel témoin au clic puis pendant six images sur Chromium et WebKit. Il couvre neuf formats de 320 × 568 à 1024 × 768. Le test natif de progression compare désormais le canvas en plus du bandeau d’onglets. Correction locale.

Vérifié en jeu à 320 × 568 et 844 × 390. En portrait, les cinq valeurs et la capacité Double frappe sont visibles avec la fiche de test. Une description rallongée défile sans déplacer le portrait ni les onglets. Les deux captures en portrait sont disponibles dans `game-sheet/description-portrait.png` et `game-sheet/experience-portrait.png`.

## Radar sous le portrait

En portrait, le radar MUI des cinq forces occupe la première colonne sous le canvas. Le rang, le curseur et les valeurs défilent indépendamment à droite. Les marges latérales laissent la place aux cinq libellés, y compris à 320 px. Le scénario `/tmp/goonk-radar-left.mjs` vérifie la position du radar, ses libellés, le défilement et la conservation du rang sur Chromium et WebKit de 320 × 568 à 820 × 1180 en portrait et à deux tailles en paysage. Le scénario natif vérifie aussi le placement dans la colonne du portrait. Correction locale.

## Intégration du 16 décembre

Base `d6dd6078`, branche isolée `codex/troop-detail-tabs`. Compteur non exposé. Le dernier déploiement réussi correspond à cette base (run 49549342246). Le checkout principal contient d’autres changements locaux qui restent hors de ce commit.

Le lot intègre la fiche validée, le radar en première colonne en portrait et le cadre stable de la créature. Le hall expose un Retour rouge dans sa zone d’actions et la commande Fiche passe dans le menu Plus. Les boutons Tout recruter et Stock épuisé du hall ont un traitement neutre. La confirmation groupée utilise Tout recruter en rouge, puis le compte rendu expose un Retour rouge centré. Dans l’armée ouverte depuis Troupes, un second appui sur la même case désélectionne la troupe du héros. La fiche reste accessible par la commande Fiche.

Compilation UI réussie. Validation ciblée des onglets et du portrait déjà effectuée dans le moteur, Chromium et WebKit. Les vérifications de publication du dépôt sont en cours. Prochaine action après validation locale, pousser le commit sur `origin/main` et suivre le workflow GitHub Pages du SHA publié.

La compilation MUI, le lint complet, le format et le contrôle des commentaires passent. Le hall passe en FR et EN sur Chromium et WebKit à 320 × 568, 568 × 280 et 844 × 390, avec fermeture du reçu via le bouton inférieur. La matrice du hall rapporte zéro anomalie. La matrice des fiches et de l’armée a capturé les deux navigateurs. La sélection, désélection, inspection animée et le retour à l’armée ont passé sur le moteur Chromium en français. Déclaration visuelle de publication `gameplay`.

Les 1 484 tests de la suite et les seuils de couverture à 100 % passent avant les derniers ajustements du menu du hall et de la barre de commandes. Les tests ciblés du rail, du hall et du recrutement passent ensuite. Le scénario natif d’équipement avait isolé une double barre de fermeture après scission. L’adaptateur conserve désormais une seule barre par modale, avec un test de régression.


## Correctifs suite au premier push

Le commit `475abd4e` est sur `origin/main`. Le run GitHub Pages 49782479249 a signalé un échec du paquet sur les empreintes des preuves natives et un délai d'attente du bouton Plus dans le scénario tablette de gestion des troupes.

Le sac du héros réserve une rangée au libellé et une surface dédiée à l'artefact. Les 18 emplacements, dont le dernier vide, ont été contrôlés sous Chromium et WebKit à 320 × 568, 390 × 844 et 844 × 390. Le scénario tablette sélectionne explicitement la troupe avant de vérifier Plus. Sa reprise à 820 px en anglais a passé dans les deux navigateurs. La couleur neutre des boutons du hall appartient aux styles du recrutement. Le fichier mobile commun retrouve les mêmes octets que la preuve native niveau et artefacts.

Le scénario natif de l'embuscade a passé sur le moteur empaqueté 0.4.313 avec les sources courantes. Les assertions d'origine sont conservées. Les événements moteur ont été lus dans la console du navigateur, où cette version les émet. La nouvelle fiche de preuve fixe les quatre empreintes de l'interface, le moteur, le rapport et le journal natif. Les preuves historiques sont conservées. Les trois tests ciblés liés à ces deux preuves ont passé.

Le Fortin reste un prototype local autonome. Les tests Chromium et WebKit couvrent 320 × 568, 390 × 844, 568 × 280 et 844 × 390. Ils vérifient les cases, la sélection depuis toute la ligne, le devis, l'annulation et la confirmation simulée. La prochaine action de publication consiste à vérifier le nouveau run GitHub Pages après le push.

La compilation UI et `npm test` passent sur ce delta (977 réussites, 55 cas ignorés par la suite, aucun échec). Le contrôle des commentaires passe aussi.


## Valider un transfert d’artefact

Dans la fiche du héros, la commande Déplacer passe l’artefact en déplacement dans le moteur. Un appui sur une case compatible sélectionne et affiche cette destination. Le bouton principal Valider transmet ensuite la case au moteur. Annuler utilise la commande native de retour à l’emplacement d’origine. La destination est remise à zéro lors d’un changement d’onglet ou de contexte et lors d’une invalidation par le moteur. Les deux sens du transfert, la restauration du bonus d’attaque et l’annulation après choix sont couverts par le scénario natif de l’équipement.

Le développement part de `0b475233`. Son run GitHub Pages 49786568887 a terminé en échec. La gestion des troupes et la qualité ont passé. La capture gameplay signale deux anomalies à 1180 px en français et le scénario du paquet attend l’écran de départ du test d’améliorations d’armée. Le dernier déploiement réussi reste `d6dd6078`. Ces deux échecs précèdent l’ajout de Valider. Prochaine action : relever l’état du nouveau run GitHub Pages et reprendre les échecs de qualification s’ils se reproduisent.

La compilation UI et `npm test` passent (977 réussites, 55 cas ignorés, aucun échec). Les parcours natifs passent en français et en anglais, avec la vérification du bouton rouge en portrait et paysage. Le scénario mobile simulé passe sous Chromium et WebKit. La passe qualité complète a exécuté 1 486 tests avec succès. Une passe ciblée sur la version finale passe 92 tests et couvre toutes les branches modifiées de l’adaptateur. Une branche historique de recherche d’armée reste hors de ce sous-ensemble. Les captures françaises sont dans `game-sheet/sac-valider-portrait.png` et `game-sheet/sac-valider-paysage.png` dans le dossier du prototype.

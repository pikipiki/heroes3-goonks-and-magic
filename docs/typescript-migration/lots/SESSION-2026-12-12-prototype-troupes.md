# Prototype de fiche de troupe du 12 décembre 2026

Codex, compteur non exposé. Base locale `main`, HEAD `6377634e`. Les autres modifications du checkout étaient présentes avant cette reprise et restent hors périmètre.

## État de la fiche

Le prototype local dans `work/browser-tests/prototypes/troop-sheet/` regroupe les cinq caractéristiques actuelles, l’expérience verte et le slider MUI de rang 0 à 10. Les bonus apparaissent auprès des valeurs de la grille, et le texte du rang explique le seuil, les gains et les pouvoirs. Le slider démarre au rang courant et ne change ni les valeurs actuelles ni la progression d’XP. La grille et le slider sont côte à côte sur grand écran et en paysage à partir de 760 px de large.

Les valeurs, seuils et pouvoirs sont des données de démonstration. La fiche du jeu, le moteur, la migration TypeScript et la publication restent au stade consigné avant cette session. Aucun commit ni déploiement. Le serveur local de cette session écoute sur `http://127.0.0.1:8893/` avec `/tmp/goonk-troop-prototype/site` comme racine.

## Validations locales

- ESLint ciblé sur `troop-sheet.mjs` et formatage Prettier terminé.
- Chromium et WebKit ont validé le prototype sur le checkout de travail en 390 × 844, 844 × 390, 1366 × 850 et 568 × 280. Une seule grille et cinq valeurs, bonus du rang courant, barre à 87,5 %, aperçu du prochain rang, aperçu du rang maximal et de son pouvoir, retour au rang 0, souris ou toucher, fermeture et réouverture, absence de débordement horizontal et d’erreur navigateur.
- Scénario local dans `/tmp/goonk-troop-prototype/verify-slider.mjs` et captures Chromium dans `/tmp/goonk-troop-prototype/screens/slider-*.png`.

Prochaine action si le prototype est retenu pour le jeu : remplacer les valeurs de démonstration par les données de `experienceRanks` dans le périmètre de `web/creature-presentation.mjs`, puis contrôler la fiche connectée au moteur sur les mêmes formats.

## Précision sur les 5 forces

L’utilisateur désignait le graphique radar Material UI. Le prototype monte désormais le `RadarChart` MUI existant via `useRadarChart`. Le radar « Les 5 forces » superpose le rang actuel en doré et le rang sélectionné en vert. Les axes ont des échelles fixes de démonstration et l’axe des dégâts prend le milieu de la fourchette. La grille de valeurs reste unique.

ESLint ciblé et formatage validés. Chromium et WebKit ont vérifié les cinq axes, l’actualisation de la série au rang 10 et les interactions précédentes aux quatre dimensions de la session. Scénario local `/tmp/goonk-troop-prototype/verify-radar.mjs`, captures `/tmp/goonk-troop-prototype/screens/radar-*.png`. La prochaine action reste l’intégration des données moteur si la fiche est retenue.

## Recomposition portrait et paysage

- Deux onglets MUI « Statistiques » et « Description ». Le premier contient la grille actuelle, le radar et l’XP. Le second présente une description longue de démonstration et la capacité spéciale dans un panneau défilant. L’en-tête, la fermeture et les onglets restent accessibles pendant le défilement.
- En portrait, le portrait et les cinq valeurs partagent la première rangée, suivis du bloc expérience sur toute la largeur. L’onglet Description laisse la place au texte. En paysage, le portrait occupe la colonne de gauche, le panneau de droite contient le contenu actif et juxtapose radar et slider à partir de 760 px de large.
- La sélection du rang survit au changement d’onglet et à la rotation. Le texte de démonstration français et anglais est dans `troop-sheet-copy.mjs`, avec la version anglaise disponible via `?lang=en`.
- Les captures révisées restent dans `/tmp/goonk-troop-prototype/screens/redesign-*.png`. L’intégration au jeu et une publication nécessiteraient un lot séparé.
- Validation finale en français et anglais sur Chromium et WebKit, en 320 × 568, 390 × 844, 568 × 280, 844 × 390 et 1366 × 850. Contrôles du radar et du slider, ouverture de l’onglet au clavier, défilement d’une description longue avec fermeture fixe, conservation du rang, rotation et réouverture. ESLint ciblé et formatage validés. Scénarios locaux `/tmp/goonk-troop-prototype/verify-redesign.mjs` et `/tmp/goonk-troop-prototype/verify-redesign-en.mjs`.

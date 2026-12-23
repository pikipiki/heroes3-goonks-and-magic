# Quatre défauts d’affichage sur petits écrans, 23 décembre 2026

Branche `quality/agent-defauts-20261223`, partie de `03864f79`. Défauts et reproductions relevés par la [dette des parcours B](DETTE-parcours-b-2026-12-22.md). Trois feuilles de style changent ; aucun module JavaScript du jeu, aucun composant, aucune taille de police.

| Défaut | Cause | Correction |
| --- | --- | --- |
| Ressources qui se chevauchent à 320 px avec 9 999 | neuf colonnes de 20 px pour des nombres de 22 px | sous 360 px de large en portrait, trois rangées de trois avec l’icône à gauche du nombre, comme dans les recrues de la semaine (`web/ui/phone-composition.css`) |
| Barre d’actions coupée de 4 px sans héros, en portrait | rangée fixée à 48 px pour des boutons de 56 px | la rangée prend la hauteur des boutons (`web/ui/phone-composition.css`) |
| Libellés des réglages serrés | ancienne grille de trois colonnes : le texte tombait dans la colonne de 36 px prévue pour l’icône | grille retirée, la disposition du thème MUI commun s’applique (`web/map-settings.css`) |
| Prix « 3 000 » sur deux lignes en paysage | la règle qui étire l’illustration de la créature agrandissait aussi l’icône de la ressource | la règle ne vise plus les icônes du prix d’évolution (`web/ui/reference-layout.css`) |

Les dimensions des personnages ne changent pas.

## Essai

`work/browser-tests/tight-phone-layouts-e2e.mjs` couvre les quatre points sur la page d’essai, sans le moteur. `CASES=resources,actions,price,settings` choisit les points. Sur les anciennes feuilles, chaque point échoue en français et en anglais, dans Chromium et WebKit (16 échecs sur 16). Sur les nouvelles, les 16 passent. La CI ne l’appelle pas encore.

## Captures

Toutes les suites de la matrice ont été capturées avant et après, en français et en anglais, dans Chromium et WebKit, à 320, 360 et 716 px de large. `gameplay` l’a aussi été à 430, 568 et 844 px. Les tablettes et le bureau n’ont pas été capturés. Sept suites changent :

- `gameplay` : barre de ressources à 320 px, réglages à toutes les tailles, prix d’évolution en paysage ;
- `campaigns`, `campaign-media`, `market`, `tavern`, `spellbook-states`, `henchman` : barre de ressources à 320 px seulement.

Les dix-neuf autres suites sont identiques. `army-quotes` (112 comparaisons) et `session-recovery` (96) n’ont aucune différence. `storybook`, `hosted-library` et `temporary-boot` n’ont pas été lancées ; aucune story n’utilise les éléments modifiés.

## Autres contrôles

- 42 fichiers de liaison des preuves : aucun échec. L’ancienne empreinte des deux feuilles liées reste dans `wog-source-transitions.json`.
- 22 fichiers Vitest qui lisent les feuilles de style et 8 fichiers de la chaîne visuelle : verts.
- Verts : `map-rail-fit`, `weekly-context-rail`, `wog-options-stability`, `battle-view-labels`, `army-upgrades-ui`, `commander-selector`, `creature-power`, `storage-progress`.
- `construction-flow` et `mobile-visual-refinement` échouent de la même façon sur les anciennes feuilles. `menu-launch` et `session-recovery` demandent le jeu assemblé et échouent aussi sur les anciennes feuilles, sans lui.

## Limites

- Des réserves de 99 999 (hors or) se recouvrent encore de 2 px à 360 px de large et de 1 px à 375 px, mesuré dans Chromium. Étendre les trois rangées jusqu’à 389 px le réglerait, mais réduirait les icônes sur les téléphones courants.
- Aucun essai avec le vrai moteur.

## Prochaine commande

Réunir la branche, puis qualifier l’ensemble sur GitHub Actions.

## Seuil des trois rangées

Mesure sur Mac, montants de 9 999 : les nombres se touchent à 360 px en anglais et tiennent dès 370 px. Les trois rangées s’appliquent donc jusqu’à 374 px. À partir de 375 px, la barre garde sa rangée unique et ses icônes. Les parcours `tight-phone-layouts` et `cave-builder-opening` sont lancés par `pages.yml`.

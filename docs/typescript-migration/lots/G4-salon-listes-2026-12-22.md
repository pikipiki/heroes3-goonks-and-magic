# G4, salon et listes de cartes, 22 décembre 2026

## Delta

- Les listes de cartes ne gardent dans la page que les lignes qui correspondent aux filtres. Le salon solo et le salon en ligne rendent les lignes utiles en conservant les boutons déjà affichés. La création hébergée retire puis replace ses lignes natives sans perdre leurs contrôles.
- Le champ de recherche du salon est retiré pour les châteaux. Un réglage dont le champ source n’est pas proposé est retiré, puis replacé avec son état.
- Une illustration de château introuvable n’est plus rendue. Elle est essayée de nouveau à l’ouverture suivante du choix.
- Dans la liste en ligne, l’identifiant de la partie précède l’action dans le bouton. Chaque ligne a ainsi une clé unique pour React.
- 5 masquages natifs sont supprimés. Il en reste 31 : `mobile.mjs` 25, `ui/screen.mjs` 4, `creature-presentation.mjs` 1 et `resources.mjs` 1.

## Validations locales

Vitest ciblé : 107 réussis, modules modifiés à 100 %. Les parcours `scenario-previews` et `setup-accordions` passent dans Chromium et WebKit. `setup-choice-fields` et `material-select` échouent aussi sur la version en ligne.

## Reste à faire

Publier les panneaux en plein écran, puis qualifier ce lot avec la carte et l’écran principal. Le gel intermittent de WebKit sur tablette reste ouvert. P02 reste bloquée.

# G4, panneaux en plein écran, 22 décembre 2026

## Delta

- `web/ui/panel-mount.mjs` place un panneau dans la page à son ouverture et le retire à sa fermeture, au même endroit, sans perdre ses contrôles. Les dialogues, la fiche de créature, l’équipement du héros et les options Mithril l’utilisent.
- La guilde des voleurs ne rend que l’onglet actif. Le bouton Mithril n’existe dans la page que lorsqu’il est disponible sur la carte. L’illustration du commandant est soit une image, soit un canvas.
- `src/ui/runtime.mjs` ne remet plus dans la page un panneau déjà fermé à la fin de l’animation de fermeture. Un test échoue sans cette garde.
- 17 masquages natifs sont supprimés. Il en reste 36 dans 6 fichiers : `mobile.mjs` 25, `lobby-choices.mjs` 4, `ui/screen.mjs` 4, `creature-presentation.mjs` 1, `resources.mjs` 1 et `scenario-filters.mjs` 1.
- `creature-presentation.mjs` est lié au témoin natif source127. L’ancienne preuve est conservée dans `screenPanelEvidence` et la qualification rejoue le témoin.

## Validations locales

Contrats du dépôt : 980 réussis, 55 ignorés, aucun échec. Vitest ciblé : 497 réussis, modules modifiés à 100 %. Lint et inventaire verts. Dans Chromium et WebKit, `hero-commander-access`, `hero-transition`, `modal-boundary` et `mithril-minimap-overflow` passent.

`mithril-spacing`, `mithril-information-components`, `army-accessible`, `guild-eight-players` et `modal-rail-chrome` échouent de la même façon sur la version en ligne. Ces scripts anciens ne valident donc pas ce lot.

## Qualification et publication

La [qualification 51027668351](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51027668351) mesure `75c99246` : 332 modules à 100 %, témoin natif source127 réussi, dix suites d’écrans comparées à la version en ligne. Au premier essai, `commander-level` et `troop-equipment` ont expiré pendant la capture de la version déjà en ligne, avant toute comparaison. Ces jobs ont été rejoués sans changement de code, `commander-level` deux fois : l’ouverture de l’arbre sous WebKit expire par moments sur la version déjà en ligne. `pages.yml` lit la couverture de cette révision.

## Reste à faire

Vérifier la publication, puis traiter les 36 masquages restants. Le gel intermittent de WebKit sur tablette reste ouvert. P02 reste bloquée.

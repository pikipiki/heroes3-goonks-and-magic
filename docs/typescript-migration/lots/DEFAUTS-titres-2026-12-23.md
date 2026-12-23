# Titres et en-têtes qui se chevauchent, 23 décembre 2026

Branche `quality/agent-titres-20261223`, partie de `b940f900`.

## Mesure

Les textes de tous les en-têtes ont été mesurés sur les 145 écrans de la matrice, sans le moteur : 320 × 568, 360 × 640, 390 × 844, 568 × 280 et 716 × 279 px, en français et en anglais, dans Chromium et WebKit. Pour chaque mot, la mesure compare la boîte de l’encre à celles des autres mots, à sa zone, à l’écran et à l’élément réellement visible au centre du mot.

## Défauts trouvés avant correction

| Écran | Tailles | Défaut |
| --- | --- | --- |
| Liste des campagnes, vide ou non | 320 et 360 px, deux langues, deux navigateurs | « Campagnes » et « Choisis une campagne. » se chevauchent, jusqu’à 49 px de large. À 390 px, ils se touchent en français. |
| Liste des campagnes, vide ou non | 568 et 716 px, partout | le titre est entièrement sous la barre du haut |
| Introduction d’une campagne, avec ou sans média | 568 et 716 px, partout | « Campagne » et le début du titre sont sous la barre du haut |
| Démarrage d’un scénario de campagne, avec ou sans média | 568 et 716 px, partout | le titre est entièrement sous la barre du haut |
| Réglages de l’aventure | 568 et 716 px, partout | les nombres de ressources dépassent leur case de 2,5 à 4 px quand la croix partage la barre |
| Reprise d’une partie | 568 et 716 px, anglais | même dépassement, 1 px |

Autre défaut de l’en-tête des campagnes : le titre restait « Campagnes » en anglais.

Écartés après lecture des captures : les textes d’un écran placé derrière une fenêtre ouverte, les fenêtres mesurées pendant leur animation d’ouverture, l’en-tête d’un héros passé sous les onglets par défilement, et le nom de la ressource sans icône, propre à la page d’essai.

## Corrections

| Cause | Correction |
| --- | --- |
| Le titre et la phrase étaient deux éléments d’une même rangée ; l’ancienne grille de l’écran était annulée par l’en-tête commun | ils sont réunis dans le bloc `ui-heading` commun, comme dans les autres écrans, et l’ancienne grille disparaît avec ses deux tailles de police fixes (`web/mobile.mjs`, `web/campaign-catalogue.css`) |
| En paysage, seul l’écran du scénario plaçait son en-tête sous la barre | la même marge s’applique à la liste, à l’introduction et au démarrage (`web/campaign-catalogue.css`, `web/campaign-setup.css`) |
| Les colonnes de ressources perdaient 12 px en marges à côté de la croix | marges réduites dans ce seul cas (`web/ui/phone-composition.css`) |
| « Campagnes » manquait au dictionnaire | deux entrées ajoutées (`web/i18n-dictionary.json`) |

Le moteur ne transmet les ressources que pendant une partie. Le dépassement des réglages concerne donc surtout la page d’essai.

## Essai

`work/browser-tests/header-titles-e2e.mjs` vérifie la liste, l’introduction, le démarrage et les ressources, par rôles et positions. Avant : 12 échecs sur 12. Après : 12 réussites sur 12. `CASES=list,interludes,amounts` choisit les points. La CI ne l’appelle pas encore.

## Contrôles

- Après correction, la mesure ne trouve plus rien sur les dix écrans de campagne et de réglages, dans les deux langues et les deux navigateurs. Les 145 écrans ont été remesurés en français : seuls restent les cas écartés ci-dessus.
- Captures avant et après en français, dans les deux navigateurs et aux cinq tailles : trois suites changent, `gameplay` (`campaigns`, `setup`, `load`), `campaigns` et `campaign-media`. Quatre autres écarts isolés, sur des écrans que ces règles ne touchent pas, viennent du focus ou d’une animation.
- Verts : `campaign-catalogue-layout`, `campaign-setup`, `setup-header-layout`, `map-rail-fit`, `tight-phone-layouts`, 42 fichiers de liaison des preuves et les tests Vitest des campagnes et des menus.
- `wog-campaign-media-layout` échoue de la même façon sur les anciennes sources.

## Limites

- Tablettes, bureau et anglais non capturés avant et après ; aucun essai avec le vrai moteur.
- Hors en-têtes : « No compatible campaigns are installed. » reste en anglais dans la liste vide, et les libellés ATQ, DÉF et DGT se chevauchent sur les cartes de troupes de l’échange à 568 px.

## Prochaine commande

Réunir la branche, ajouter `header-titles-e2e.mjs` à `pages.yml`, puis qualifier l’ensemble sur GitHub Actions.

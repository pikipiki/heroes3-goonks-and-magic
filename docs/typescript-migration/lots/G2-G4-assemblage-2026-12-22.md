# G2 et G4, bilan du 22 décembre 2026

Aucun fichier du jeu ne change dans ce lot. Il ajoute des contrôles et met à jour des scripts de test.

## G2, variantes du catalogue

Les 185 variantes ont une preuve : 173 sur la révision publiée `436bcf6d`, 12 par des sources identiques à la révision déjà prouvée. Le [rattachement complet](G2-variant-binding-436bcf6d.json) donne pour chacune le run, le job ou l’archive.

- Matrice Pages 50986813710, avec cinq nouvelles assertions d’identité sur 160 combinaisons (run 50995124670).
- 36 témoins dédiés sans pixel d’écart (runs 50995578355, 51000097988, 51001129021 et 51002649302).
- Alertes hébergées (run 51002649243) et bannière du compagnon sur le vrai moteur (run 51003490007).

Limites : le téléchargement initial ne couvre que WebKit. Pour les 12 variantes par sources identiques, seuls les imports statiques relatifs et la feuille CSS du même nom sont comparés.

Les témoins sont conservés dans `work/browser-tests` et lançables avec `g2-replay.yml`. Ils sont déclarés comme tests dans l’inventaire. Les témoins des alertes et de la bannière restent sur leurs branches.

## G4, scripts natifs

`options`, `options169`, `double-artifacts` et `extra-dwellings` sont verts deux fois sur le moteur publié (runs 51001579908 et 51003438729). Détail dans [la fiche des scripts](G4-native-scripts-2026-12-22.md). Le recrutement partagé sert aussi à `conflux`, ajouté à la vérification. Les cinq scénarios sont verts deux fois sur la révision assemblée (run 51006232182).

Les anciennes preuves restent liées à l’empreinte des scripts d’origine. Les nouvelles empreintes passent par le registre des transitions, que `era-mithril-source-options` utilise maintenant comme les autres tests.

## Couverture

Les 330 modules mesurés et `tests/quality` (hors exceptions de lint, réduites) sont identiques à `e5bc6724`. Seul l’inventaire change, avec 50 fichiers de test ajoutés. La mesure est reprise après vérification de cette identité (run 51008004553, révision `1603967c`). Lint, Vitest et contrats du moteur sont verts sur cette révision. Le contrôle Pages pointe vers cette preuve.

## Reste à faire

Publier, vérifier Pages, finir G4 (occurrences sans preuve, gel intermittent de WebKit sur tablette), puis valider G0 à G5 sur une révision commune. P02 reste bloquée.

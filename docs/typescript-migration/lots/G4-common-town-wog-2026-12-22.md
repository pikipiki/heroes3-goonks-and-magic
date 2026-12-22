# Cumul de la ville vide et des options WoG

Branche posée sur le [cumul des panneaux](G4-common-panels-2026-12-22.md). Elle ajoute le retrait du conteneur `town-overview` ([couverture 50949570171](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50949570171)) et le démontage de l’accordéon des options WoG ([couverture 50948312803](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50948312803)).

`web/mobile.mjs`, `web/wog-options.mjs` et `web/ui/accordion.mjs` sont liés à des rapports natifs historiques. Dix-huit tests Node refusent les nouvelles empreintes, comme prévu. Le workflow rejoue dans le vrai moteur un scénario pour chaque rapport concerné. Les empreintes ne seront mises à jour dans `wog-source-transitions.json` qu’après réussite, et l’inventaire de compatibilité sera régénéré à ce moment.

Reste à faire. Lire la matrice native, enregistrer les transitions prouvées, relancer les suites Node et Vitest, requalifier la couverture puis publier.

Le [premier passage](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50967762975) donne huit scénarios verts et treize échecs. Dix s’arrêtent sur la version de sauvegarde. Les scripts attendent celle de leur époque et le moteur livré écrit la 964. Huit acceptent `GOONK_EXPECTED_SAVE_VERSION` ou `MITHRIL_DISPLAY_SAVE_VERSION`, que le workflow fournit maintenant. `fortless` et `mithril-replacement` ont un nombre fixe, remplacé dans le runner seulement. Les scripts versionnés restent identiques, car des rapports sont liés à leurs empreintes.

`options`, `extra-dwellings` et `options169` ont une autre cause, encore inconnue. Ils sont rejoués en paire avec main `51663d7c` pour séparer un défaut du lot d’un script devenu obsolète.

Le [deuxième passage](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50969654747) donne neuf scénarios verts de plus sur le candidat. `fortless` et `mithril-replacement` sont verts aussi sur main. `options` et `options169` échouent à la même assertion sur main et sur le candidat. Ces deux scripts ne suivent plus l’interface actuelle, ils ne prouvent donc rien pour ou contre ce lot. `extra-dwellings` expire des deux côtés, à des étapes différentes. `double-artifacts` a dépassé la version de sauvegarde puis échoué sur un refus de combat, sans témoin sur main. Ces deux derniers sont répétés trois fois de chaque côté.

Les [répétitions](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50971954693) tranchent. `double-artifacts` et `extra-dwellings` échouent trois fois sur trois, sur main comme sur le candidat. Ces quatre scripts étaient déjà inutilisables avant le lot.

Dix-sept rapports historiques sont couverts par un rejeu natif vert des sources exactes. Le [reçu](G4-common-town-wog-native-proof.json) liste chaque job et chaque archive. `wog-source-transitions.json` autorise les empreintes par fichier et non par rapport. Les rapports de `options`, `options169`, `double-artifacts` et `extra-dwellings` acceptent donc aussi les nouvelles sources sans rejeu propre. Cette limite reste ouverte pour G4 et demande de réparer ces scripts.

L’inventaire de compatibilité est régénéré avec son outil et les sources TUM. Une seule empreinte change.

La branche `quality/g4-town-wog-publish-20261222` repose sur le commit de publication des panneaux. Elle réconcilie la couverture, lance les suites, la stabilité des options et toutes les familles d’écrans de Pages.

Le [run complet](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50974351421) est vert pour la couverture, les suites, la stabilité et 24 familles d’écrans. `troop-management` y échoue trois fois pendant la capture de la version en ligne, avant le candidat. Le premier écran WebKit dépasse 15 secondes à froid. Cette famille est relancée après une capture de chauffe dont le résultat est jeté. Le comparateur et ses seuils ne changent pas.

La [requalification](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50981557206) à `e5bc6724` est verte : couverture des 330 modules, suites, stabilité et `troop-management`. La porte de `pages.yml` vise cette révision.

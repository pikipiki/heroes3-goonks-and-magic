# Cumul de la ville vide et des options WoG

Branche posée sur le [cumul des panneaux](G4-common-panels-2026-12-22.md). Elle ajoute le retrait du conteneur `town-overview` ([couverture 50949570171](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50949570171)) et le démontage de l’accordéon des options WoG ([couverture 50948312803](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50948312803)).

`web/mobile.mjs`, `web/wog-options.mjs` et `web/ui/accordion.mjs` sont liés à des rapports natifs historiques. Dix-huit tests Node refusent les nouvelles empreintes, comme prévu. Le workflow rejoue dans le vrai moteur un scénario pour chaque rapport concerné. Les empreintes ne seront mises à jour dans `wog-source-transitions.json` qu’après réussite, et l’inventaire de compatibilité sera régénéré à ce moment.

Reste à faire. Lire la matrice native, enregistrer les transitions prouvées, relancer les suites Node et Vitest, requalifier la couverture puis publier.

Le [premier passage](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50967762975) donne huit scénarios verts et treize échecs. Dix s’arrêtent sur la version de sauvegarde. Les scripts attendent celle de leur époque et le moteur livré écrit la 964. Huit acceptent `GOONK_EXPECTED_SAVE_VERSION` ou `MITHRIL_DISPLAY_SAVE_VERSION`, que le workflow fournit maintenant. `fortless` et `mithril-replacement` ont un nombre fixe, remplacé dans le runner seulement. Les scripts versionnés restent identiques, car des rapports sont liés à leurs empreintes.

`options`, `extra-dwellings` et `options169` ont une autre cause, encore inconnue. Ils sont rejoués en paire avec main `51663d7c` pour séparer un défaut du lot d’un script devenu obsolète.

Le [deuxième passage](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50969654747) donne neuf scénarios verts de plus sur le candidat. `fortless` et `mithril-replacement` sont verts aussi sur main. `options` et `options169` échouent à la même assertion sur main et sur le candidat. Ces deux scripts ne suivent plus l’interface actuelle, ils ne prouvent donc rien pour ou contre ce lot. `extra-dwellings` expire des deux côtés, à des étapes différentes. `double-artifacts` a dépassé la version de sauvegarde puis échoué sur un refus de combat, sans témoin sur main. Ces deux derniers sont répétés trois fois de chaque côté.

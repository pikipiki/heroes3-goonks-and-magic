# Cumul de la ville vide et des options WoG

Branche posée sur le [cumul des panneaux](G4-common-panels-2026-12-22.md). Elle ajoute le retrait du conteneur `town-overview` ([couverture 50949570171](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50949570171)) et le démontage de l’accordéon des options WoG ([couverture 50948312803](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50948312803)).

`web/mobile.mjs`, `web/wog-options.mjs` et `web/ui/accordion.mjs` sont liés à des rapports natifs historiques. Dix-huit tests Node refusent les nouvelles empreintes, comme prévu. Le workflow rejoue dans le vrai moteur un scénario pour chaque rapport concerné. Les empreintes ne seront mises à jour dans `wog-source-transitions.json` qu’après réussite, et l’inventaire de compatibilité sera régénéré à ce moment.

Reste à faire. Lire la matrice native, enregistrer les transitions prouvées, relancer les suites Node et Vitest, requalifier la couverture puis publier.

# Interdiction des attentes fixes dans les tests — 20 décembre 2026

Demande du propriétaire : enchaîner les actions dès leur achèvement effectif, sans pause arbitraire. P01-09 reste la prochaine action de migration ; P02 bloqué, aucun fichier applicatif converti, C++ intact. Le [relais des pilotes distants](https://github.com/pikipiki/heroes3-goonks-and-magic/blob/33a3047bf3fd1e90a405b9121e8861eda9e45981/docs/typescript-migration/lots/SESSION-2026-12-20-pilotes-distants.md) demeure la référence API.

## Delta

- ESLint `goonk/no-fixed-test-wait` bloque `waitForTimeout`, `setTimeout` et les appels `wait`, `sleep`, `delay` à durée numérique résoluble dans `tests` et `work/browser-tests`, sur JS/MJS/JSX et TS/MTS/TSX (y compris CJS/CTS). Les références de temporisateurs, imports aliasés et propriétés calculées statiquement sont contrôlés.
- Préserver les promesses de fin, conditions observables, événements de fin, assertions réessayées, délais maximums de sécurité et horloges simulées. Les calculs dynamiques ou auxiliaires inconnus restent à contrôler en revue.
- Référence initiale de 2 022 diagnostics dans 480 fichiers, mesurée sur les fichiers suivis ; aucune suppression préexistante augmentée. La CI et le contrôle indexé vérifient la référence initiale contre la révision Git précédente et refusent les nouveaux diagnostics même si le nombre par fichier reste constant.

## Validations et suite

- Suite ciblée `lint-policy.test.mjs` : 56/56 réussis, un seul worker, sans build. ESLint ciblé sur les sept modules modifiés réussi. `git diff --check` réussi. Aucune API DeepSeek appelée.
- Les tests historiques n'ont pas été réécrits. Remplacer les pauses par le vrai signal de fin et valider à distance par petits lots ; utiliser les horloges simulées pour les scénarios temporels. Ne pas supprimer d'assertions et ne pas augmenter la référence.
- Pas de suite navigateur ni de build lourd sur le Mac. La CI distante vérifiera la chaîne complète. Les autres modifications documentaires et artefacts locaux restent hors de ce lot.

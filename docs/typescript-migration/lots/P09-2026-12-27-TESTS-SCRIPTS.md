# P09 Essai des tests et scripts stricts

La file séparée part de la publication Pages 1a2e0b1f8. Les vingt fichiers sélectionnés ne sont pas modifiés dans les groupes de jeu actuellement prêts. Les 35 tests de référence passent. La sélection des scripts viendra après l’essai sur les tests.

La preuve commence par l’effacement strict des types puis la comparaison des arbres JavaScript. Les réécritures d’import se limitent à une liste vérifiée, notamment l’équivalent TypeScript d’un module navigateur généré. Valider ensuite TypeScript strict, ESLint et les résultats Vitest, avec les mêmes noms et le même nombre de tests réussis. Une modification exécutable reste hors essai. Les quatre tests du vérificateur couvrent les types effaçables, les changements de comportement, les imports approuvés et les constructions TypeScript non effaçables.

La première vague de quatre réponses est réglée sur 52046957666. Les refus ont identifié des chemins d’import navigateur sans type, les accès possiblement indéfinis et l’exposition de valeurs non typées. Le modèle de demande précise les correspondances d’import admises et demande des types déclaratifs, sans nouveau contrôle d’exécution. Les réponses et les reçus restent liés au circuit DeepSeek existant. Ne pas adopter globalement les conversions avant la mesure des vingt fichiers. Le registre conserve actuellement 10 USD et 1 000 envois.

## Fichiers de l’essai

- `tests/quality/hero-equipment-markup.test.mjs`
- `tests/quality/troop-actions-node.test.mjs`
- `tests/quality/interaction-policy-severity.test.mjs`
- `tests/quality/import-guard-ast-bound.test.mjs`
- `tests/quality/game-text.test.mjs`
- `tests/quality/battle-performance-budget.test.mjs`
- `tests/quality/storybook-config-contract.test.mjs`
- `tests/quality/hill-fort-bridge.test.mjs`
- `tests/quality/vitest-storybook-v2-calibrated.test.mjs`
- `tests/quality/spell-targeting-retreat.test.mjs`
- `tests/quality/split-button-opening-touch.dom.test.mjs`
- `tests/quality/engine-language.dom.test.mjs`
- `tests/quality/base-game-manifest.test.mjs`
- `tests/quality/native-map-starts.test.mjs`
- `tests/quality/git-quality-native-contract.test.mjs`
- `tests/quality/hero-exchange-dismissal-owner.dom.test.mjs`
- `tests/quality/session-recovery-custom.dom.test.mjs`
- `tests/quality/visual-queue-optional-needs.test.mjs`
- `tests/quality/faction-art.test.mjs`
- `tests/quality/scenario-title.test.mjs`

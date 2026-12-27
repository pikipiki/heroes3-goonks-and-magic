# P09 Essai des tests et scripts stricts

La file séparée part de la publication Pages 1a2e0b1f8. Les vingt fichiers sélectionnés ne sont pas modifiés dans les groupes de jeu actuellement prêts. Les 48 tests de référence passent après la construction du bundle UI. La sélection des scripts viendra après l’essai sur les tests.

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


## Résultat avant le deuxième essai

Huit conversions sont validées avec les mêmes tests et le même code après effacement des types. Douze fichiers restent à l’écart. Les refus portent sur les imports, les valeurs possiblement absentes, les changements exécutables apportés aux tests et les réponses tronquées. Les reçus observés pour le premier essai totalisent 0,415678716 USD, soit 0,020783936 USD par fichier présenté ou 0,051959840 USD par fichier accepté.

La dernière vague de trois corrections s’est arrêtée avant envoi dans le [contrôle 52052146370](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52052146370). GitHub avait écrit les trois réservations mais leur lecture renvoyait encore l’ancien état. Elles restent réservées dans le registre jusqu’au classement automatique au bout d’une heure. Le correctif privé b2b7307 vérifie de nouveau le registre seulement tant qu’il observe l’ancien état exact. Il n’écrit pas une autre réservation et n’envoie rien si la preuve reste absente. Ses 26 tests passent. Les limites restent à 1 000 envois et 10 USD.

La deuxième sélection porte sur vingt fichiers distincts et les 216 tests témoins passent. Chaque demande part de la source originale, liste précisément les imports équivalents autorisés et reprend les diagnostics du compilateur sur les déclarations, sans demander d’ajouter des contrôles d’exécution. La preuve reste l’effacement des types, le lint et la comparaison des résultats Vitest, avec deux corrections au plus. Les demandes et résultats sont dans /private/tmp/goonk-legacy-second-trial-20. Le premier envoi de ce nouvel essai réutilise la seule place disponible après les trois réservations encore ouvertes. Reprendre par vagues lorsque le registre libère ces places.

## Troisième pilote et imports dynamiques

La sélection est préfiltrée par les règles de structure et de lisibilité. Les vingt fichiers d'origine ont 202 tests réussis. Chaque changement de route est justifié par l'existence de la cible. Un import compilé avec une déclaration valide peut garder sa route. Le vérificateur traite maintenant les imports dynamiques littéraux au même titre que les imports statiques, avec la table explicite par fichier. Les cinq tests du vérificateur et son lint ciblé passent. Les preuves conservent les noms et résultats de chaque test et l'identité du code hors types et imports approuvés.

Le pilote garde deux corrections au plus, la réservation avant chaque envoi et les plafonds de 1 000 envois et 10 USD dépenses passées comprises. Les refus qui exigent un changement de code sont mis de côté. Poursuivre les contrôles du troisième groupe de vingt dans /private/tmp/goonk-legacy-third-trial-20. Les onze conversions précédentes sont sauvegardées séparément sur ac8322ac4.

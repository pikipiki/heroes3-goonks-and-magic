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


## Assemblage indépendant des conversions vérifiées

Le premier assemblage conservait les 113 résultats des dix-sept fichiers. Le contrôle de structure sur leurs chemins TypeScript refuse six conversions qui exigeraient de changer les noms ou les formes exécutables. Elles restent en JavaScript. Le pilote applique désormais cette vérification au fichier candidat.

Onze fichiers sont renommés en TypeScript strict sur la branche de préparation. Le contrôle d’inventaire passe, et les 29 tests conservent leur nom et leur résultat après remplacement des anciens fichiers. Les quatre tests du vérificateur passent aussi. Le vérificateur conserve sa comparaison d’origine et la mise en forme est appliquée des deux côtés pour isoler les différences de présentation de l’exécutable. Les seuils restent inchangés.

Fichiers mis de côté dans cet assemblage

- `tests/quality/hill-fort-bridge.test.mjs`
- `tests/quality/visual-queue-optional-needs.test.mjs`
- `tests/quality/battle-guidance.test.mjs`
- `tests/quality/cpp-comment-scan.test.mjs`
- `tests/quality/dom-concealment.test.mjs`
- `tests/quality/engine-pictures.dom.test.mjs`

La branche reste séparée de la migration du jeu. P06 reste prioritaire pour la publication.

## Deux conversions supplémentaires vérifiées

Le troisième pilote valide dom-visibility et mobile-desktop-boundary. Ils conservent les mêmes onze tests après la conversion. La preuve compare le code dans une mise en forme commune après effacement des types, avec le même statut et le même nom pour chaque test. Les treize conversions groupées ici conservent quarante tests. Les vérifications TypeScript strictes, de portée, et de règles d’écriture passent.

Au premier passage et après les premières corrections, les vingt entrées ont leur résultat dans /private/tmp/goonk-legacy-third-trial-20. Les reçus totalisent 0,186321624 USD à ce stade. Deux fichiers sont acceptés. Les autres exposent des types non résolus, des dépendances typées trop largement, des règles de lint historiques, des signatures d'API qui n'acceptent pas le paramètre de type proposé ou des réponses tronquées. Les fichiers qui nécessitent un changement de code restent dans leur version d'origine. Le passage aux lots de 50 attend le seuil de quinze réussites.

## Résultat du troisième pilote

Deux fichiers sur vingt passent et leurs onze tests sont inchangés. Le troisième pilote comptabilise 0,186321624 USD avec reçus, soit 0,093160812 USD par réussite. Les trois pilotes totalisent 0,728232708 USD avec reçus et treize conversions, soit environ 0,05602 USD par fichier accepté. Les réservations sans reçu restent comptabilisées à leur montant maximal dans le registre général. Les dépenses passées y restent incluses. Le seuil de quinze réussites n'est pas atteint et aucun lot de cinquante n'a été lancé.

| Fichier laissé en JavaScript | Cause du refus |
| --- | --- |
| download-fetch.test.mjs | La fixture de minuteur expose une durée et un appel d'expiration sans type exploitable. |
| mobile-battle-rotation.dom.test.mjs | Le type de l'adaptateur de démontage n'est pas résolu par ESLint. |
| mod-assets-tool.test.mjs | La valeur de pop reste potentiellement absente pour l'appel de suppression. |
| pre-commit-quality.test.mjs | La conversion déclenche des règles historiques du linter sur les nombres de la fixture. |
| react-hidden-and-identifier-edges.test.mjs | Le type du champ meta.type des règles importées est élargi à string. |
| scenario-literal-titles.dom.test.mjs | Les objets de test exposent observer et dispose sans type exploitable. |
| scenario-names.dom.test.mjs | L'état local importé donne un accès language non typé. |
| single-close-control.dom.test.mjs | Les appels à dispose et update restent sans type résolu. |
| typescript-strict.test.mjs | L'accès à compilerOptions dans le résultat importé reste non typé. |
| game-calendar-page.dom.test.mjs | L'accès à language et l'appel de démontage restent non typés. |
| runtime-manifest.test.mjs | Le callback d'assertion renvoie une valeur non typée. |
| no-hidden-native-markup.test.mjs | Le type de la règle importée ne satisfait pas le contrat de RuleTester. |
| no-hidden-native-template.test.mjs | La réponse atteint la limite de sortie. |
| no-hidden-native-ui.test.mjs | La réponse atteint la limite de sortie. |
| dialog-refusals.dom.test.mjs | La requête Testing Library proposée n'accepte pas d'argument de type. |
| mobile-battle-blur-move.dom.test.mjs | La requête Testing Library proposée n'accepte pas d'argument de type. |
| hidden-rules-characterization.test.mjs | Les métadonnées des règles importées ne sont pas compatibles avec les types ESLint. |
| scope-reconcile-browser.test.mjs | La signature importée exige report alors que les appels existants l'omettent. |

Le modèle demande une route différente uniquement si elle est réellement résolue, une signature connue avant tout argument générique et une réponse complète sans texte annexe. Mettre de côté un accès non typé si la preuve exige de changer la capacité du code ou la déclaration d'un autre module. Garder les formes de fonctions, les assertions et les valeurs existantes. Reprendre cette file après typage des dépendances des tests et vérifier une nouvelle sélection avant l'envoi. Le reste de la migration garde la priorité.

## Quatrième sélection et sauvegarde de New Building

Les 20 fichiers sélectionnés ont passé 82 tests témoins. Le modèle a reçu les diagnostics du renommage mécanique et les chemins d’imports résolus dans le bon sens. Parmi huit réponses, seule la conversion de new-building.test.mjs est acceptée. Elle conserve ses dix tests et le même AST après effacement des types, avec un chemin d’import approuvé. Le test et les cinq cas du vérificateur passent sur la branche d’assemblage. Le projet TypeScript strict et la portée sont vérifiés avant le commit. Les 14 conversions préservées représentent 50 tests.

| Fichier laissé en JavaScript | Cause du refus |
| --- | --- |
| creature-power.test.mjs | La propriété castsPerTurn manque dans une variante du résultat. |
| scenario-details.test.mjs | Le type émis exige des propriétés omises intentionnellement par les assertions historiques. |
| static-data-catalogs.test.mjs | La réponse est tronquée à la limite des jetons de sortie. |
| battle-dual-view-geometry.dom.test.mjs | La réponse est tronquée à la limite des jetons de sortie. |
| town-buildings.test.mjs | L’accès capitol reste issu d’un type non résolu par le linter. |
| mobile-autosave-delete-success.dom.test.mjs | Une modification exécutable est détectée après effacement des types. |
| retry-browser-crash.test.mjs | Le mock raccourci de spawnSync ne correspond pas au type réel et un élément est potentiellement absent. |

Les huit reçus de cet essai représentent 0,087776472 USD. Les trois essais précédents plus ce début de pilote totalisent 0,816009180 USD avec reçus, soit 0,058286370 USD par conversion retenue. Aucune nouvelle vague n’a été transmise après le refus du contrôle automatique d’autorisation, qui demande la preuve de trois réussites avant davantage d’envois. Le fichier accepté et les sept diagnostics sont préservés. Les demandes de la sélection non envoyée restent locales. Aucun lot de cinquante lancé. Le seuil de quinze fichiers et les quatre seuils de couverture restent inchangés.

## Demande affinée après le quatrième essai

Les sept refus sont associés à leur fichier dans /private/tmp/goonk-legacy-fourth-trial-20/prompt-refusal-rules.json. Le préparateur les ajoute seulement au prochain paquet de correction concerné. Les demandes signées et leurs reçus restent inchangés. Les règles préservent les formes des mocks, les appels aux dépendances et les échecs de typage qui demanderaient un changement exécutable. Les tests dont les déclarations importées restent incompatibles sont écartés. Le préparateur a été vérifié localement sans envoyer de demande.

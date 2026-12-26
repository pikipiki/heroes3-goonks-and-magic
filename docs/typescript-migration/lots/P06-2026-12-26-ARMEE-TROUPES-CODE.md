# P06 Armée du héros, Laisser une troupe et Rejoindre avec un code

## Point de reprise

Le checkout de travail initial `quality/hero-artifact-card-20261225` à `d4bf2b91` contient 91 fichiers modifiés ou non suivis. Il reste intact. Codex travaille seul dans le clone indépendant `/private/tmp/goonk-p06-resume.odng8N` sur la base `6a53904c`, publiée et vérifiée par Pages 51945109329 et Safari iPhone 51947216624. Les portes G0 à G5 sont documentées sur `aabf4236`. Compteur de jetons non exposé. Point préventif après composition de la première pile.

## Lots

- Armée du héros, premier sous-lot 133 à 136. Le delta propre à ces PR est appliqué sur `main`, à partir de la base historique de la pile, sans incorporer l’implémentation de la PR 107. Le témoin de curseur ajouté historiquement dans 107 reste à intégrer dans le groupe Troupes si le contrôle confirme sa dépendance. Préserver les deux libellés accessibles.
- Armée du héros, second sous-lot 137 à 139 et 141. La PR 141 vise la coque React de la fiche du héros. Vérifier son intégration autonome avec le panneau Armée.
- Laisser une troupe, PR 90, 97, 99, 100, 105, 107. Projection historique `33f6df8c` à recomposer.
- Rejoindre avec un code, PR 89, 91, 101, 102, 103. Tête de pile `66936db2` à recomposer avec la preuve de comparaison du formulaire.

Pour chaque groupe, exécuter la couverture ciblée et un contrôle complet du candidat exact, puis vérifier Pages et Safari iPhone. Les contrôles et les seuils existants restent en vigueur. Aucun nouvel envoi DeepSeek. Trois réservations à rapprocher à partir du registre et des exécutions déjà terminées.

## Mesures intermédiaires

- Armée 133 à 136. Le raccord historique dépend de `readMessage` et de `renderMaterialNodes` introduits par Troupes. La composition avance uniquement les deux accès partagés déjà écrits dans cette pile. Le témoin du curseur reste dans Troupes et garde les deux libellés accessibles. Types et lint verts après rétablissement des accès. 155 essais ciblés verts, couverture insuffisante sur trois modules communs. La mesure élargie sous Node 24 a observé quatre échecs de contrats d’outillage en dehors du périmètre, dont une divergence de format TAP et le chemin temporaire macOS. Mesure ciblée élargie relancée avec Node 22 et `/private/tmp`.
- Troupes. La projection indépendante sur `6a53904c` passe 548 essais dans 89 fichiers, avec 100 % des lignes, instructions, fonctions et branches sur les huit modules mesurés. Recomposer avec la tête publiée du groupe précédent quand elle sera connue.
- Rejoindre. Le correctif visuel dont le [témoin](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51920952390) passe sur `792a9383` est repris sans le workflow de diagnostic. Les 117 essais ciblés initiaux passent. Deux branches de formulaire et de hook exigeaient encore le retour à l’invitation et sa validation. Un essai utilisateur couvre ces deux comportements dans la mesure suivante.

## Rapprochement DeepSeek

Registre V2 observé à `2974e1b614071880bd5718c906eece8b1d3667e9`. Les trois réservations de l’[exécution existante](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/51946477575) n’ont aucun événement de règlement. Le journal d’exécution rattache le module 4 à `settlement_unconfirmed`, puis les modules 5 et 6 à `settlement_deferred`. Le code du transport s’arrête au premier règlement incertain et ne conserve les réponses brutes qu’après règlement durable. Les trois exécutions suivantes échouent pendant la lecture du registre avant leur propre réservation. Conserver les trois écritures et leur montant réservé faute de reçus authentifiables. Aucun envoi, aucune relance de workflow de génération, aucun changement du registre.

- Armée 133 à 136. Node 22.22.0, 3 826 essais réussis dans 629 fichiers et onze modules ciblés à 100 % pour les quatre mesures. Le parcours de portraits vérifie aussi le Compagnon via le point d’entrée réel. La fabrique de repli ne garde que la branche canvas, car le portrait image de la case appartient au composant React. Types stricts, sorties générées, lint et hook verts. Le contrôle complet GitHub est déclenché sur ce commit.

## Qualification Armée et preuve de règlement

- Le sous-lot 133 à 136 est poussé sur `qualify/p06-army-one-20261226` à `72f8b885e`. [Contrôle complet](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51954203453) en attente du résultat. `main` reste sur `6a53904c` à la dernière vérification.
- Les mesures ciblées passent pour Troupes (548 essais, huit modules) et Rejoindre (118 essais). Les seuils restent à 100 % aux quatre mesures. Le formulaire teste maintenant le retour au mode Invitation et le contrôle de validité par les actions visibles.
- L’artefact 17911821082 concorde avec l’empreinte de GitHub et associe chacun des trois modules 4 à 6 à exactement une réservation et à zéro règlement dans la révision du registre indiquée ci-dessus. Il contient uniquement `settlement.json`, sans réponse à partir de laquelle reconstituer un reçu. Le rapprochement est clos avec trois règlements non confirmés.

- Armée 137 à 139 et 141. La projection cumulée dans `/private/tmp/goonk-p06-army-two.qrbMB2` passe 3 842 essais sous Node 22.22.0 et la couverture ciblée reste à 100 % aux quatre mesures. Le test du devis cible le lot Chromium existant et la dernière version Pages, en préservant la matrice. Le témoin du rail exerce le passage depuis les commandes natives, puis la coque React dans les deux orientations. Le test de contrat garde les refus après disparition des données natives. La qualification de cette projection attend le résultat du premier sous-lot.

## Armée bloquée et reprise Troupes

Le [contrôle Armée 133 à 136](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51954203453) échoue sur Storybook. Le build du prévisualiseur ne résout pas `./ui/mui-runtime.mjs` depuis `src/browser/creature-portraits.mts`, importé par `HeroArmySlot.stories.tsx`. La comparaison suivante expire faute de prévisualiseur candidat. Les 103 autres tâches passent. Sans fusion ni publication. Le second sous-lot 137 à 139 et 141 dépend du premier. Sa couverture locale verte est conservée et il attend la correction de cette frontière Storybook lors d’une reprise d’Armée.

Troupes est composé directement sur `6a53904c`. Les PR 90, 97, 99, 100, 105 et 107 partagent le rendu MUI des directions, les règles de sélection et les bornes, le schéma contrôlé, la projection TypeScript et le suivi de l’ordre natif. La mesure ciblée passe 548 essais sur 89 fichiers et huit modules à 100 % aux quatre mesures. Le parcours du curseur conserve les deux noms localisés. La qualification déclarera uniquement la suite `troop-management`, comme celle de la projection historique. Prochaine action, attendre le contrôle exact avant de préparer la publication et l’essai Safari.

- Troupes est en [qualification complète](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51956566001) sur `12f443497`.

## Nouvelle consigne DeepSeek pendant le contrôle GitHub

Le propriétaire autorise un essai de cinq modules avec deux corrections au plus et conserve le plafond et le registre partagé. Le correctif privé est sur `5d7da85fbd531164e9a6970d3e8ea7f182bc431a`. `open_ledger` valide les réponses structurées de GitHub et leurs preuves épinglées. Le lecteur de la pile P06 exploite un seul fetch authentifié des objets immuables pour éviter de rejouer leurs lectures réseau à chaque audit, et relit la tête distante avant toute écriture. Les tests de contrat ciblés valident les erreurs GraphQL, le maintien des contrôles de règlement et un paquet Flash avec réflexion élevée. Le mode `high` du lot P06 prévoit 12 288 jetons de sortie. Aucun secret ni journal de réflexion n’est exposé.

La lecture authentifiée passe et donne 136 réservations enregistrées sur 300, quatre ouvertes sur quatre, et 2,359060092 USD disponibles sur 3,90 USD. Les réservations 4, 5 et 6 de 51946477575 restent sans reçu. L’ancienne réservation issue de 50841330643 est liée à `other-refusal` sans reçu. La limite d’envois simultanés bloque donc les contrôles d’admission, avant toute réservation et tout appel, pour `creature-stack-count`, `creature-experience-progress`, `commander-rank-display`, `creature-rank-tab-selection` et `town-building-effect-family`. Aucun candidat à relire. Aucun nouvel envoi modèle.

- [Qualification exacte Troupes](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51956566001) verte sur `12f443497`. Les 104 tâches passent, dont la couverture complète avec les quatre seuils à 100 % et les parcours natifs. Publication et résultat Safari à vérifier sur la révision publiée.

## Publication Troupes

- `260a51fa9` est poussé sur `main`. La preuve authentifiée comporte 836 modules à 100 % aux quatre mesures. Le dernier Pages et l’essai Safari de ce SHA sont suivis jusqu’à leur résultat. Le checkout d’origine est toujours sur `quality/hero-artifact-card-20261225` à `d4bf2b91`, avec ses 91 entrées locales.
- La projection Rejoindre après Troupes se trouve dans `/private/tmp/goonk-p06-join-after-troops.1LvkDl`. Les 118 essais et 15 modules à 100 % passent sur cette projection. Types, lint, modules générés et compilation Storybook passent aussi. Le commit Pages ajoute uniquement les preuves et les documents par rapport au SHA de qualification.

- [Pages](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51959098417) passe ses neuf tâches pour `260a51fa9`. Le contrôle du site public est réussi. Safari iPhone reste en cours.

- Les six PR Troupes ont été closes après vérification Pages. Le [workflow Safari](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51961341793) fait l’essai de `260a51fa9`. Les quatre stories du formulaire Rejoindre passent sur chacun des deux navigateurs locaux.

## Classement des quatre réservations approuvé et reprise Armée demandée

- Le propriétaire autorise le passage des quatre réservations au coût maximum et le classement automatique passé une heure, ainsi que l’essai sur cinq petits modules. Le registre est passé à `1895f36500c2cb6459e1dd1401f41022e2c20dd5` avec quatre décisions `owner-approved-20261226-p06`. Le total débité est de 1,282867200 USD. La marge de 2,359060092 USD et les 136 envois historiques sont conservés. Les quatre places sont libérées. Le plafond de 3,90 USD et les 300 envois restent inchangés.
- Le code de classement est épinglé à `93d6aa762e04d7c94aec9c2e1c29dd7579b23c75`. Le workflow périodique privé est sur `4ff52de1a99d932009598347802e7dd009120893`. Il ne possède aucune clé modèle. Le worker P06 classe aussi les demandes éligibles avant une nouvelle réservation.
- La revue automatique a d’abord refusé une commande qui combinait des envois et des validations sans l’inventaire des données. Les cinq paquets initiaux ont été scellés séparément sur le commit public `260a51fa9`, sans source locale, secret, diagnostic ni réponse précédente. La comparaison d’empreintes est obligatoire avant leur envoi. Les vérifications locales jouent dans un checkout jetable.
- Après Rejoindre, reprendre la pile Armée en corrigeant l’import de la story du portrait, puis exécuter Storybook seul avant le contrôle complet. Les deux projections déjà mesurées restent disponibles.

## Contrôle Rejoindre, story Armée et essai Flash

- Rejoindre #89, #91, #101, #102 et #103 est en [qualification complète](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51966641127) sur `6bb5f2075707007f1cec4ff2a1ce5cc41ee2b927`. Le résultat conditionne la publication de la preuve et l’essai Safari.
- [Safari Troupes](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51961341793) échoue pendant l’initialisation de WebDriverAgent, avec `ECONNRESET`. Le jeu publié sur Pages a été vérifié séparément.
- La reprise Armée compose #133 à #136 sur la projection Rejoindre dans `/private/tmp/goonk-p06-army-one-retry.ZiKYs7`. La story du portrait remplace l’import du peintre navigateur par une fonction observée, puis vérifie son appel avec le canvas. Le bouton conserve son nom accessible implicite et ses statistiques comme description. Le build Storybook et ses quatre essais ciblés Chromium/WebKit passent. Le contrôle complet GitHub de ce sous-lot attend la fin de Rejoindre.
- Le laboratoire Flash `high` a reçu cinq réponses initiales réglées. `creature-stack-count`, `creature-experience-progress` et `commander-rank-display` passent les contrôles du script et la relecture. Le rang négatif est préservé. Deux contrôles restent en cours. Les interruptions du harnais sur un fichier généré résiduel ont été reprises sur les mêmes reçus, sans nouvel appel. Aucun candidat de l’essai Flash ne fait partie des lots de publication en cours.

## Résultat de l’essai DeepSeek high

Les cinq candidats sont acceptés par le harnais et après relecture. `creature-stack-count`, `creature-experience-progress`, `commander-rank-display`, `creature-rank-tab-selection` et `town-building-effect-family` conservent leurs contrats. L’essai utilise les cinq réponses initiales, zéro correction envoyée, 77 268 jetons d’entrée et 33 770 jetons de sortie. Le mode high reste utilisable pour les modules simples. Les candidats et preuves locales sont dans `/private/tmp/goonk-p06-high-trial.C1oWNW/results` pour une future intégration. Le [premier lancement de vérification du workflow horaire](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/51968881111) passe. Le workflow applique la même écriture de coût maximal aux réservations sans reçu après une heure. Il n’appelle aucun modèle.

Armée 133 à 136. Les 3 859 essais passent avec l’archive moteur authentifiée. Dix modules ciblés sont à 100 % aux quatre mesures. Le module partagé `src/ui/runtime.mjs`, identique à la base Rejoindre dans cette projection, récupère 406 branches sur 407 au contrôle local. Localisation en cours pour garder les seuils. Le contrôle distinct de Storybook passe ses 462 essais. Le sous-lot Armée 137 à 139 et 141 est composé sur le premier dans un checkout distinct, avec l’import HostedJoinForm préservé.

- Après l’essai, l’audit du registre `b2895dd8ca8d4a83390a8bc1f1a6c139f9b6f2f6` confirme 141 envois sur 300, 137 reçus réglés, quatre classements au coût maximal, zéro place occupée, 1,604644308 USD comptabilisés et 2,295355692 USD disponibles. Les cinq réponses Flash ont coûté 0,063704400 USD au registre.
- Le diagnostic local de couverture situe la branche non exercée dans le rendu MUI du paragraphe de statut, introduit avec Rejoindre à la ligne 305 de `src/ui/runtime.mjs`. Un témoin de contrat valide l’élément `p` et la variante `body2` dans le test existant des fabriques. Revu séparément dans quatre essais qui passent. Si Rejoindre bloque, la projection Armée de repli sur la tête Pages `260a51fa9` se trouve dans `/private/tmp/goonk-p06-army-first-on-troops.WDAECu`.

- Premier sous-lot Armée sur Rejoindre, en incluant le témoin du paragraphe de statut. 3 859 essais passent dans 633 fichiers et 11 modules sont à 100 % aux quatre mesures. Le run Storybook complet séparé passe 462 essais. Sur Troupes, le run complet Storybook séparé passe 454 essais. Les deux bases sont prêtes à recevoir la projection retenue après Rejoindre.

## Rejoindre bloqué, reprise Armée sur la tête Pages

- Le [contrôle Rejoindre 51966641127](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51966641127) sur `6bb5f2075707007f1cec4ff2a1ce5cc41ee2b927` est annulé. GitHub interrompt le checkout de la mesure de couverture candidate, partie 3, après 101 tâches réussies. Deux tâches sont ignorées, dont le rapprochement. Le lot conserve ses 118 essais ciblés et ses 15 modules au seuil. Il reste sur sa branche de qualification. Pages et Safari de ce lot ne sont pas exécutés. Le test du paragraphe de statut est préparé pour son prochain contrôle dans `/private/tmp/goonk-p06-paragraph-test.patch`.
- Armée #133 à #136 reprend sur `260a51fa9`. La projection `/private/tmp/goonk-p06-army-first-on-troops.WDAECu` passe 3 840 essais, 11 modules à 100 % aux quatre mesures et 454 essais Storybook exécutés seuls. Le build Storybook passe. La story du portrait observe l’appel du peintre sans importer le pont navigateur. L’ancien échec Storybook est corrigé. Les seuils de test et les délais sont conservés.

- Le journal de Rejoindre confirme que le checkout démarre son `git fetch` à 15 h 19 min 26 s UTC, puis GitHub l’annule après 30 minutes. Le rapport de couverture ne peut donc pas être rapproché. Les résultats des 101 autres tâches sont conservés.
- Armée #133 à #136. Le [contrôle complet de reprise](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51970778161) est lancé exactement sur `04f1dda99`, depuis `260a51fa9`. La mesure locale reproduite seule passe les 3 840 essais et les 11 modules à 100 % pour toutes les mesures. Le run Storybook séparé passe 454 essais.
- Armée #137 à #139 et #141. 3 875 essais passent et les 22 modules atteignent 100 % sur la projection après Rejoindre. Les trois délais observés sous charge disparaissent lors de la reprise à six workers, avec les mêmes délais maximaux et les mêmes seuils. Les 22 essais Storybook ciblés passent et le lint est vert. La projection retenue part maintenant du premier sous-lot sur Troupes, avec le seul raccord `src/main.tsx` résolu. Valider ses preuves exactes pendant la qualification du premier sous-lot.

## Correction du contrôle DOM Armée

Le [contrôle 51970778161](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51970778161) s’arrête dans `suites`. Le contrôle `check:dom` refuse le `clip-path` du libellé redondant de la case Armée. Le composant supprime ce nœud et cette feuille. Le nom accessible reste fourni par le titre natif du bouton. Les statistiques restent sa description, vérifiée dans le test existant. Les 30 essais ciblés et `check:dom` passent. Storybook seul est réexécuté avec cette correction avant de déclencher la qualification exacte. Les seuils et le contrôle de dissimulation restent intacts.

Le deuxième sous-lot sur Troupes, avant l’ajustement commun du titre, passe 3 856 essais, avec 22 modules à 100 % aux quatre mesures. Les 22 essais Storybook ciblés, le build, le lint et les types stricts passent. Il reprend la correction du titre et sera mesuré de nouveau sur sa version exacte.

- Après correction du contrôle DOM, Storybook seul passe les 454 essais sur Chromium et WebKit. Les 30 essais de la case et de l’armée passent avec le module à 100 % aux quatre mesures. Le [contrôle complet de la révision corrigée](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51971526291) est lancé sur `b360d191c` depuis `260a51fa9`. L’ancienne branche de qualification et son échec restent disponibles.

## Préparation de la parité visuelle du deuxième sous-lot

La première comparaison locale de #137 à #139 et #141 trouve 48 écarts sur 112, tous sur le devis qui contient des offres. Le diagnostic isole la carte `Paper` manquante et le focus différent après une mise à jour du devis. La ligne React utilise le même `Paper` MUI en variante `outlined` que l’ancien adaptateur. Le comparateur donne au dialogue le même focus pour les deux captures, sans toucher aux contrôles de commandes, de disposition, de restauration du focus ou aux tolérances. Les 112 comparaisons passent ensuite sur Chromium et WebKit dans les deux langues et les quatre vues, avec zéro pixel bloquant. Rapport local dans `/private/tmp/goonk-p06-army-quote-paper-visual/comparison.json`. Le candidat final sera requalifié dans GitHub contre le dernier Pages, sans référence épinglée.

Safari Troupes est retenté sur un iPhone 17 temporaire iOS 27.3. Appium et XCUITest ont démarré localement, Safari accède à la révision Pages de Troupes, les vrais appuis sur le choix de nouvelle aventure sont transmis et le téléchargement du jeu est observé. L’essai continue jusqu’au menu de jeu dans les deux orientations. Les journaux du test sont conservés dans le dossier déduit de `/private/tmp/goonk-p06-local-iphone.current`.

- Premier essai iPhone local de Troupes. Appium fonctionne sur iOS 27.3. Les trois appuis sur `New adventure` ont eu lieu pendant le téléchargement. À l’expiration du délai, la capture montre l’accueil après chargement et le test n’a jamais atteint `Start adventure`. Le parcours n’est donc pas validé. Une tentative de repli sur un simulateur dédié utilise le même script après mise en cache des données, avec la révision Pages vérifiée avant et après. Les délais et la limite d’appuis restent identiques. Ce repli se déroule en parallèle du contrôle Armée.
- Après la correction du devis, les 13 essais ciblés passent et le composant `ArmyUpgradePage` reste à 100 % pour toutes les mesures. Les types stricts, le lint et `check:dom` passent. La projection finale du deuxième sous-lot est maintenant basée sur le candidat Armée `b360d191c`. En attente de sa publication pour épingler la base exacte du deuxième contrôle.

- Deuxième sous-lot Armée prêt. Le candidat composé sur `b360d191c` passe 3 856 essais, avec 22 modules à 100 % aux quatre mesures. Le run Storybook complet séparé passe 468 essais. Les types et les contrôles de code et de DOM sont verts. Les 112 comparaisons de devis restent vertes, sur les mêmes seuils. Avant le push du deuxième contrôle, réaligner uniquement les documents et les épingles de preuve sur le commit Pages du premier sous-lot.

- Deuxième sous-lot Armée. Le groupe de contenu reprend la correction du premier sous-lot et le portrait de la case reste repérable comme image dans Storybook. Les essais ciblés Armée et les quatre essais Storybook de la case passent. Le devis reste sur le candidat comparé, sans retoucher son rendu. Le contrôle complet attend la publication du premier sous-lot.

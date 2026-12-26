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

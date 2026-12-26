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

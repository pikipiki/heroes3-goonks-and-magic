# Archivage du travail local du 19 décembre 2026

À la demande du propriétaire, récupérer les modifications locales utiles et les rattacher à leur périmètre. Les positions des lots TypeScript restent celles du tableau.

Le commit `225b69b5` ajoute les huit définitions d’animation des entrepôts, dont les 51 images étaient déjà suivies. Le commit `7c7b0147` conserve les prototypes de fiche de troupe et leurs fiches de validation. Esbuild et le pré-commit ont validé le lot des prototypes.

Les deux fiches de déploiements antérieurs sont complétées. Les commits cités `8767bb76` et `948d00c9` sont des ancêtres de `origin/main`. L’inventaire UI a été régénéré sur les sources courantes, avec 58 modules, 185 variantes et 49 familles de composants. Le contrôle de diff passe. Les rapports de capture et la couverture produits pendant cette session sont conservés dans le dossier temporaire `/tmp/goonk-four-local-reports.NoNrRP`.

Le lot de tests de formulaires de campagne se valide localement dans la session `84997`. Le script de diagnostic d’activation de WoG et ses anciennes sorties restent à examiner. La publication WoG continue sur le [run 50471238184](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50471238184). Les nouveaux commits d’archivage restent locaux pendant cette vérification.

## Contrôles de formulaires de campagne

La session `84997` valide les formulaires de saisie, de choix exclusif et de choix multiples. Chromium et WebKit rejouent les deux langues et les dimensions de la matrice. Les 72 paires correspondent à la référence Pages et la passe candidate vérifie la réponse sérialisée et le verrou contre une double soumission. Le nouveau contrôle Pages est limité à la suite ville et campagne. Ce commit n’ajoute aucune mécanique de campagne.

## Diagnostic des options WoG

Le script `work/browser-tests/wog-options-slow-repro.mjs` enregistre les acquittements, les rechargements et le tas du navigateur dans une partie de test. Il fonctionne depuis la racine du dépôt avec `GOONK_TEST_ORIGIN`, `WOG_DELAY_MS`, `WOG_IDLE_MS` et `WOG_REPORT` configurables. La syntaxe et le format passent. Le répertoire `work/browser-tests/wog-repro-out/` conserve deux anciens rapports et deux sondes liées au chemin du Mac, sans entrée dans le commit. Les captures y restent disponibles localement. Le contrôle du paquet cible déjà six résolutions, le défilement, le focus et l’acquittement. Le diagnostic sur le nouveau paquet est en file après la couverture complète dans la session `71566`.

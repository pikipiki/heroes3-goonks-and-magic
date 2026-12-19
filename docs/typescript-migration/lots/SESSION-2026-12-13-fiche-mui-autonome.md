# Fiche de troupe Material UI autonome du 13 décembre 2026

Codex, compteur non exposé. Base locale `main`, HEAD `6377634e`. Cette session de maquettage suit la demande de repartir de composants Material UI bruts dans une démo séparée.

## Résultat

La démo sous `work/browser-tests/prototypes/troop-sheet/observatory/` importe directement React, Material UI et MUI X, avec son propre thème clair. Les données de démonstration et le sprite de Paingpaing sont les mêmes que dans les fiches précédentes. Les composants et feuilles de style du jeu ne sont pas chargés par cette démo.

La simulation ouvre sur le rang 10, superpose son radar au rang actuel et affiche les écarts dans une unique grille. Le slider reste en bas en portrait et dans une colonne à droite en paysage mobile. Le bouton Description ouvre un dialogue MUI défilant avec la capacité permanente. La barre d’XP indique la progression réelle du scénario pendant la simulation.

## Priorité aux caractéristiques et capacités

La fiche ouvre sur les cinq valeurs actuelles et la capacité permanente « Double frappe ». L’expérience, le simulateur et le radar se trouvent dans un dialogue ouvert depuis une action secondaire. Avec `?xp=off`, l’action et le dialogue sont absents. Cette option d’URL sert à démontrer les deux états sans moteur. En paysage compact, le portrait, les valeurs et la capacité partagent la première rangée.

## Aperçu et reprise

URL locale `http://127.0.0.1:8893/observatory/index.html`, version anglaise via `?lang=en`. Sur le serveur des prototypes déjà créé, placer des liens pour `index.html` et `observatory.css` dans le sous-dossier `observatory` de la racine servie, puis y générer le bundle.

```sh
node_modules/.bin/esbuild work/browser-tests/prototypes/troop-sheet/observatory/observatory.jsx \
  --bundle --minify --target=es2022 \
  --outfile=/tmp/goonk-troop-prototype/site/observatory/observatory.js
```

Le bundle de revue et les captures restent locaux, et la prochaine action si cette direction est retenue est de définir son intégration au jeu dans un lot distinct.

## Validation

ESLint ciblé, Prettier, bundle local esbuild et `git diff --check` passent. Chromium et WebKit ont validé les vues 320 × 568, 390 × 844, 568 × 280, 844 × 390 et 1366 × 850 en français et anglais. Contrôles du cadrage, des cinq axes, de la barre d’XP, de l’écart aux rangs 0 et 10, de la position fixe du slider pendant le défilement, et de la fermeture du dialogue par Échap avec retour du focus. Scénario local `/tmp/goonk-troop-prototype/verify-observatory.mjs`, captures `/tmp/goonk-troop-prototype/screens/observatory-*.png`. Aucun commit ni déploiement.

Après changement de priorité, même matrice Chromium et WebKit en français et anglais. Les contrôles confirment les cinq lignes et la capacité au premier écran, l’absence du slider au chargement, l’accès à l’XP par le dialogue, le calcul des écarts et l’absence de l’action lorsque `?xp=off`. Scénario local `/tmp/goonk-troop-prototype/verify-observatory-priority.mjs`.

## Archivage du 19 décembre

Les trois prototypes et leurs fiches de validation sont conservés dans le dépôt. Le bundle esbuild de la fiche autonome a été reconstruit dans un dossier temporaire et le contrôle de diff passe. Les données de démonstration restent réservées à ces pages de revue. Les comparaisons de campagne et le suivi de publication WoG sont traités à part.

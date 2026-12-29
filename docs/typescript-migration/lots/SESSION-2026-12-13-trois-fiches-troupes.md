# Trois prototypes de fiche de troupe du 13 décembre 2026

Codex, compteur non exposé. Base locale `main`, HEAD `6377634e`. Les autres modifications du checkout étaient présentes avant la session.

## Périmètre

Trois parcours interactifs dans `work/browser-tests/prototypes/troop-sheet/approaches/`. « Portrait » privilégie l’illustration et les informations immédiates, avec deux accordéons. « Comparateur » ouvre l’XP, le slider et le radar en premier, avec un écran de lecture pour la description. « Codex » sépare Profil, Progression et Histoire, avec une sélection de rang par les paliers ou le slider. La description est longue à dessein. Les composants Material UI utilisent le thème du jeu. La sélection du rang compare des données de démonstration communes avec la fiche précédente grâce à `troop-sheet-data.mjs`.

Le serveur de revue local écoute sur `http://127.0.0.1:8893/approaches/index.html`. Les paramètres sont `?vue=portrait`, `?vue=compare` ou `?vue=codex`. Ajouter `lang=en` pour la version anglaise. La fiche du 12 décembre reste accessible à la racine.

Checkpoint préventif après assemblage et lint ciblé. Matrice navigateur en cours dans `/tmp/goonk-troop-prototype/verify-approaches.mjs`. Aucun commit ni déploiement.

Prochaine action métier après revue : choisir une des trois compositions ou ses éléments à connecter aux données `experienceRanks` du moteur, puis vérifier la fiche réelle avec la matrice visuelle.

## Reproduction du serveur local

Depuis la racine du dépôt, après disponibilité des bundles UI du projet.

```sh
prototype_root="$PWD/work/browser-tests/prototypes/troop-sheet"
review_root="$(mktemp -d)"
ln -s "$prototype_root/index.html" "$review_root/index.html"
ln -s "$prototype_root/troop-sheet.mjs" "$review_root/troop-sheet.mjs"
node_modules/.bin/esbuild "$prototype_root/troop-sheet-copy.mts" "$prototype_root/troop-sheet-data.mts" \
  --format=esm --target=es2022 --out-extension:.js=.mjs --outdir="$review_root"
ln -s "$prototype_root/troop-sheet.css" "$review_root/troop-sheet.css"
ln -s "$prototype_root/approaches" "$review_root/approaches"
ln -s "$PWD/web" "$review_root/web"
ln -s "$PWD/mod/goonk/Content/Sprites2x/goonk/pink-exalted-v3-attack-0.png" "$review_root/portrait.png"
GOONK_TEST_SITE_ROOT="$review_root" PORT=8893 node work/browser-tests/static-server.mjs
```

## Validation finale

- Les trois variantes passent sur Chromium et WebKit, en français et anglais, aux dimensions 320 × 568, 390 × 844, 568 × 280, 844 × 390 et 1366 × 850. Contrôles de navigation, de cadrage, de l’absence de débordement horizontal et d’erreur navigateur, du radar à cinq axes, de la barre d’XP, du slider au rang 10, du saut au rang 5 dans le Codex, des descriptions longues, de la conservation du rang et de la fermeture.
- La fiche précédente passe à nouveau sur Chromium et WebKit aux cinq tailles en français. ESLint ciblé, Prettier et `git diff --check` passent.
- Scénario local `/tmp/goonk-troop-prototype/verify-approaches.mjs`, captures `/tmp/goonk-troop-prototype/screens/approach-*.png`. Aucun changement au jeu publié.

# Refonte des adaptateurs UI MUI

La référence visuelle est `7e7633ea31754d40959fa16eceb2ac69b747164f`, avant la première bibliothèque de composants. Les captures intermédiaires du HEAD ne remplacent pas cette référence.

## Intégration

Les fabriques du jeu utilisent la bibliothèque MUI à travers `renderMarkup`, `createUIElement` et `createUIField`. L’adaptateur rend les surfaces avec `Box`, les textes avec `Typography`, les actions avec `Button`/`IconButton`, les champs avec `InputBase`, `Checkbox`, `Radio`, `Select`, les curseurs avec `Slider` et la progression avec `LinearProgress`. Les protocoles natifs de valeurs, commandes, sélection et annulation restent aux contrôleurs du jeu. Les canvas d’animation, scènes, positions de bâtiments et ressources d’illustration sont conservés.

Les contrôles créés impérativement gardent leur délégation d’événements MUI et leur ripple quand ils sont insérés dans le DOM natif. Leur classe de composant ne disparaît pas quand un ancien contrôleur assigne `className`. Le pont des boutons conserve les changements de disponibilité : une action initialement désactivée peut être réactivée sans garder un état MUI obsolète. Les sources natives des sélecteurs restent cachées et ne sont pas présentées comme un second contrôle visible.

Le catalogue et le jeu partagent les finitions dorées et le curseur en relief dans `control-finish.mjs`. Les tailles de police fixes des propriétés `font-size` des feuilles d’écran ont été regroupées dans les rôles du thème. Les adaptations de positionnement restent dans `reference-layout.css` ; les commandes sont en bas en portrait et à droite en paysage. Les informations longues peuvent défiler dans leur panneau sans recouvrir les actions.

Les 27 compositions React métier restent disponibles pour les nouveaux écrans. La migration des anciens contrôleurs passe par l’adaptateur commun, afin de préserver leurs événements et la géométrie des personnages ; elle ne substitue pas les données de démonstration du catalogue aux données du moteur. Les shells natifs, le protocole `<dialog>`, les sources de sélecteurs et les rendus graphiques sont des frontières d’adaptation.

## Vérifications

- `material-screen-matrix-e2e.mjs` capture les états déclarés dans `material-screen-cases.mjs`. La matrice contrôle les actions, le texte, les cibles tactiles et les chevauchements en français et anglais sur Chromium et WebKit. Utiliser `UI_FORMAT=tablet` pour les deux orientations iPad.
- `material-real-prototypes-e2e.mjs` capture douze écrans avec une partie de test et une graine fixe. Le mode par défaut couvre quatre formats téléphone. `REAL_UI_FORMAT=tablet` couvre 820 × 1180 et 1180 × 820. `REAL_UI_BROWSER=webkit` utilise WebKit, et la valeur par défaut est Chromium. `REAL_UI_LANGUAGE=en` lance le jeu en anglais et vérifie l’attribut `lang` de l’interface. Le français est la valeur par défaut.
- `ui-native-controls-e2e.mjs` : champs, quantités, cases, changements de disponibilité, événement unique, ripple réel et progression du téléchargement.
- `ui-screen-adapters-e2e.mjs`, `army-upgrades-ui-e2e.mjs`, `material-menu-lifecycle-e2e.mjs` : commandes, annulation, focus, contrôles d’amélioration et cycles de vie.
- `heroes-design-system-e2e.mjs`, `game-components-e2e.mjs` et `game-components-boundaries-e2e.mjs` : bibliothèque, cas limites et interactions des compositions.
- `node --test tests/*.test.mjs` et hook de composants partagés. Les fichiers natifs non validés présents dans le workspace ne sont pas inclus dans ce changement UI.

Pour chaque comparaison, lancer l’aperçu avec `node docs/design-prototypes/material3/serve-real.mjs`. Exécuter `material-real-prototypes-e2e.mjs` avec `REAL_UI_REF=7e7633ea31754d40959fa16eceb2ac69b747164f` pour la référence, puis sans cette variable pour la version courante. Utiliser les mêmes valeurs de `REAL_UI_FORMAT`, `REAL_UI_BROWSER` et `REAL_UI_LANGUAGE` et deux dossiers `REAL_UI_CAPTURE_OUTPUT` distincts hors du dépôt. Relancer le serveur si le HTML de l’aperçu a changé depuis son démarrage.

Lancer ensuite `node scripts/build-ui-review.mjs` avec `UI_REVIEW_BEFORE` et `UI_REVIEW_AFTER` pointant sur ces dossiers. La revue exige 48 paires téléphone ou 24 paires iPad, avec le même moteur, la même graine et les mêmes héros de taverne. Elle signale les surfaces de personnage réduites de plus de deux pixels. Les images restent locales dans `HEROES_KIT_OUTPUT`.

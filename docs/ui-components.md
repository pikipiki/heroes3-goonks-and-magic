# Interface commune Heroes Goonk

## Bibliothèque de référence Heroes III

Le catalogue interactif se lance avec `node scripts/serve-design-system.mjs`, puis s’ouvre sur `http://127.0.0.1:8942/design-system.html`. L’onglet **Recrutement** compose les mêmes éléments dans un écran portrait/paysage. Le bundle de revue est généré dans `/tmp/heroes-design-system`, jamais chargé par le jeu publié.

L’onglet **Écrans** contient la revue de 58 modules et 185 variantes : composants nécessaires, disponibilité dans la bibliothèque et rendu natif à conserver. Le [rapport complet](ui-audit/component-needs.md) distingue désormais 40 familles de compositions disponibles, cinq familles de contrôles MUI et quatre familles de rendu natif à conserver. Les 27 compositions auparavant manquantes sont implémentées dans `src/components/game/game-components.mts` et présentées dans l’onglet **Compositions**. Leur [contrat d’utilisation](game-components.md) décrit les données, callbacks et validations. Les variantes et notes sont traduites en français/anglais. Il s’agit d’une revue des sources ; les 12 écrans capturés ne certifient pas les autres variantes visuellement.

Actualiser ce relevé avec `node scripts/audit-ui-components.mjs` après une modification des écrans concernés. La matrice déclarative est `docs/ui-audit/component-needs.mjs` ; le générateur vérifie chaque source, les identifiants et la traduction de chaque variante, puis produit les fichiers JSON et Markdown. Les nouveaux écrans absents du registre historique sont déclarés dans `additionalScreens`. Les règles du jeu, animations natives et gestionnaires de commande existants doivent être conservés lors de l’extraction des compositions.

Pour cette refonte, importer les compositions métier de `src/components/game/game-components.mts` (feuilles communes incluses), les primitives de composition de `src/components/game/heroes-kit.mts`, leur feuille `src/styles/heroes-kit.css` et les primitives de `src/components/material/components.mts`. Placer le nouvel écran sous `ThemeProvider` avec `heroesReferenceTheme`. Ne pas copier le CSS du catalogue dans un écran : enrichir la composition commune. Les gestionnaires, données, traductions et URL des assets sont fournis par l’appelant ; la bibliothèque ne commande pas le moteur et ne possède aucune sauvegarde.

| Composition | Réutilisation |
| --- | --- |
| `HeroesPanel`, `HeroesButton`, `HeroesClose` | Cadres, actions principales rouges, secondaires brunes, fermeture |
| `ScreenShell`, `ActionDock` | Contenu et commandes ; titre/actions à droite en paysage, commandes fixées en bas en portrait |
| `CreatureArt`, `EvolutionCard`, `ChoiceTile` | Recadrage d’atlas réel, évolutions, cartes de sorts/bâtiments/choix |
| `StatGrid`, `ResourceCost`, `ResourceStrip` | Caractéristiques et icônes des ressources ; or affiché en entier |
| `QuantityControl`, `PurchaseSummary` | Champ numérique et curseur synchronisés, stock, prix unitaire, total |
| `ArmySlot`, `HeroesDataTable` | Emplacements, troupes, tableaux avec en-têtes accessibles |
| `ConfirmDialog` | Titre, contenu et actions de confirmation localisées |
| `HeroesAccordion` | Accordéons MUI animés, titre et contenu accessibles |

Les sélecteurs, cases, radios circulaires, onglets, messages, infobulles, indicateurs de progression et badges sont les composants MUI réels exportés par la façade. Leur apparence est configurée dans `heroesReferenceTheme`. Les espacements utilisent une base de 8 px avec demi-pas de 4 px ; les cibles de bouton restent au moins 48 px. Le choix explicite du propriétaire conserve les boutons et cadres carrés, avec les textures et le relief Heroes III. Cela constitue une adaptation de Material, pas une certification de conformité intégrale.

Le catalogue utilise les trois évolutions Picpique réellement présentes dans `mod/goonk/Content/config/creatures.json`, leur traduction française et leurs illustrations HD. Stock/ressources sont des valeurs de démonstration identifiées ; les confirmations ne modifient aucune partie. L’illustration du catalogue est fixe : la lecture animée reste celle du moteur. Ni quatrième évolution inventée ni texte de remplissage de la référence ne sont ajoutés.

L’habillage a été confronté aux archives de l’installation originale fournie par le propriétaire (`vcmi-data/Data/H3bitmap.lod` et `H3sprite.lod`) : fonds `DIBOX128.PCX`/`DiBoxBck.pcx`, cadres `RECQ320.PCX` et bouton `IOKAY.DEF`. Le bouton original et celui de la copie de données du projet ont le même SHA-256 décompressé : `b5b00d52fbd25916c2eaaa51be22d8b8e6fd67166d6ed482974c91b450d3ceba`. Le choix visuel retenu conserve les coins décorés et textures du jeu, avec les boutons dorés adaptés : une bordure fine unique de 1 px, une ombre extérieure discrète et un survol ambré. La demande finale supprime les biseaux et les traits intérieurs ; les textes de boutons sont en graisse normale 400. La poignée du slider est en relief sur un rail gravé ; les icônes conservent les illustrations originales sans effet de relief ajouté, sans seconde collection d’images. Les cadres ornés sont une variante de panneau ; les panneaux internes restent plus sobres pour garder la hiérarchie.

Les transitions, ripple et animations d’ouverture restent ceux de MUI. Ne pas les supprimer pour corriger une couleur de survol ; fournir les couleurs et ombres des états dans le thème. Respecter `prefers-reduced-motion`. Le test du catalogue vérifie le ripple réel, l’ouverture de l’accordéon, les transitions de survol et l’absence de déplacement des boutons entre les états.

Construire le catalogue avec `node scripts/build-design-system.mts`. Les stories Storybook vérifient les compositions actives. Le parcours archivé `work/browser-tests/heroes-design-system-e2e.mjs` documente les captures Chromium et WebKit, en français et en anglais, aux dimensions 320×568, 360×640, 568×280, 640×360 et 1280×720. Il se rejoue sur sa révision historique, avec les commandes de cette révision. L’intégration des compositions actives aux fabriques passe par les adaptateurs MUI communs. Comparer les écrans avant et après chaque nouvelle variante.

Références vérifiées : [cibles tactiles Material](https://developer.android.com/develop/ui/compose/accessibility/api-defaults), [navigation et dispositions adaptatives](https://developer.android.com/design/ui/mobile/guides/layout-and-content/layout-and-nav-patterns).

L’interface utilise **React et les composants réels `@mui/material`**, avec un thème Heroes III centralisé dans `src/styles/theme.mts`. MUI adopte Material Design 2 par défaut : les rôles typographiques, cibles de 48 px et compositions adaptatives M3 sont définis dans ce thème et dans les composants de structure. Installer MUI ne constitue pas, à lui seul, une certification M3.

## Composants à réutiliser

Pour les nouveaux écrans React, importer les composants proposés par `src/components/material/components.mts` et les placer sous `ThemeProvider` avec `heroesTheme` : `Button`, `IconButton`, `Select`, `Menu`, `MenuItem`, `RadioGroup`, `Radio`, `Checkbox`, `TextField`, `Slider`, `Tabs`, `Stack`, `Toolbar`, `Typography`, `Card`, `Dialog`, `Alert`.

Configurer les couleurs, polices, formes, espacements et états **une fois dans le thème** (`spacing:8`, `shape.borderRadius:0`, `components.*`). Utiliser `theme.spacing()` / les propriétés `spacing`, `gap`, `p`, `m` ; ne pas créer une copie de bouton ou de sélecteur. Ajouter une composition réutilisable si un motif manque. Les exceptions de mise en page concernent les contraintes du jeu et doivent rester localisées.

`npm ci && npm run build:ui` compile React, Emotion et MUI en un module local partagé, sans CDN. Le build génère également `web/ui/tokens.css` depuis le même thème : les scènes CSS/canvas consomment les mêmes valeurs. Ne pas modifier ce fichier généré à la main. Le build public et les tests régénèrent le module ; le workflow installe les dépendances verrouillées.

Pour les fabriques existantes qui conservent le protocole natif, l’entrée est `web/ui/material-components.mjs` :

Cette façade étend `components.mjs`, dont le contrat WoG reste inchangé. La feuille `material-components.css` compose le socle natif et les adaptations MUI ; les compositions de disposition sont regroupées dans `screen-layouts.css`. Les panneaux natifs à modalité explicite utilisent la frontière commune `modal-boundary.mjs` pour le focus et l’isolation du fond.

Utiliser `renderMarkup` pour rafraîchir une fabrique. Lorsqu’une galerie native doit remplacer manuellement un sous-arbre, appeler `restoreMovedActions(ancienSousArbre)` avant de le retirer : des commandes de l’en-tête peuvent avoir été déplacées dans son menu. Le menu ne devient jamais propriétaire de ces commandes.

| Besoin | Adaptateur partagé |
| --- | --- |
| Rendu d’une fabrique existante | `renderMarkup` : rend de vrais `Button`, `IconButton`, `Toolbar`, `Typography`, `Paper`, `Stack` MUI et les champs reconnus, avant la pose des commandes |
| Écran et actions | `screenHeaderMarkup`, `actionDockMarkup`, `useScreenComponents`, `useActionDock` ; `{surface: 'plain'}` donne un fond sombre uni sans texture au bandeau de commandes |
| Navigation et dépendances | `renderMarkup` avec `data-ui-tabs` pour les vrais `Tabs` / `Tab` MUI, et `data-ui-stepper` pour `Stepper` / `StepButton` MUI ; les commandes natives restent déléguées |
| Menus | `createPopupMenu` : `Menu` MUI, mêmes boutons de commande |
| Sélecteurs | `createMaterialSelects` et `Select` React partagent le sélecteur adaptatif : vrais `Select` / `MenuItem` MUI ouverts vers le bas par défaut, puis vers le haut quand l’espace inférieur manque ; liste défilante bornée par l’espace disponible ; champ natif conservé comme pont de commande |
| Gestionnaire impératif existant | `setClickHandler` / `bindPress` ; éviter `.onclick`, que React peut réaffecter |
| Choix natifs WoG dans un groupe nommé | `radioChoicesMarkup` crée toujours un vrai `RadioGroup` MUI ; `labelledBy` relie sa légende et `iconSrc` ajoute le média associé dans une taille commune du thème ; pont natif conservé |
| Contexte d’achat | `usePurchaseContext` : ressources préchargées visibles, sans bouton à ouvrir ; le bandeau de modale réserve titre/fermeture puis ressources |
| Fiche et recrutement de créature | `useCreatureOverview` : mêmes zones animation, statistiques et description, avec variante achat ou consultation |
| Commandes de combat | `useBattleControls` : commandes principales et menu MUI des actions secondaires, mêmes gestionnaires natifs ; `createBattleLastSpell` : rappel du dernier lancement confirmé, sans modifier le canvas |
| Comparaison de royaumes | `useRadarChart` : `RadarChart` MUI X chargé uniquement à l’ouverture, deux séries maximum, rangs explicitement normalisés et valeurs inconnues exclues |
| Coût et caractéristiques | `resourceCostMarkup`, `statGridMarkup`, `creatureStatsMarkup` (mêmes libellés complets/abrégés sans icônes pour créatures et commandants) |
| Rangs et états compacts | `ratingMarkup` : Rating MUI en lecture seule, losanges dorés ; `chipMarkup` : Chip MUI pour les états |

Les champs de formulaire natifs dont le protocole reste impératif, les zones tactiles superposées au canvas et l’amorçage avant le chargement de React sont des adaptations particulières. Ils utilisent les tokens générés et restent dans l’audit de tailles, contrastes, défilement et appuis. Ne jamais annoncer qu’un champ natif est un composant MUI.

## Écrire un écran en React TypeScript

La liste des campagnes et le menu d’accueil servent de modèles. Un écran est entièrement en HTML ou entièrement en React.

| Rôle | Exemple |
| --- | --- |
| Composant de présentation : reçoit textes, données et actions par ses propriétés | `src/components/campaign/CampaignList/` |
| Conteneur : lit l’état, traduit et envoie les ordres nommés | `src/containers/campaign/CampaignCatalogueContainer/` |
| Page : assemble l’écran et sa mise en page | `src/pages/CampaignCataloguePage/` |
| État du moteur et langue, lus avec `useSyncExternalStore` | `src/hooks/`, `src/providers/ScreenServicesProvider/` |
| Schéma Zod de l’état de l’écran, dont le type est déduit | `src/browser/engine/campaign-schema.mts` |
| État propre à l’interface, sans donnée du moteur | `HomeState` dans `src/browser/home-screen.mts` |
| Montage depuis l’interface existante | `src/browser/campaign-catalogue.mts`, `src/main.tsx` |

- Chaque page reçoit ses services : la langue et l’envoi des ordres sont communs, l’état porte le type de l’écran. `useSource` lit cet état.
- `src/main.tsx` est l’entrée du paquet commun `web/ui/mui-runtime.mjs`. React n’est chargé qu’une fois. Les feuilles importées par les composants sont réunies dans `web/ui/mui-runtime.css`.
- Les textes sont dans `src/i18n/fr.json` et `src/i18n/en.json`, avec les mêmes clés. Un composant les lit au rendu avec `useTranslation`, par exemple `translate('campaign.title')`. TypeScript refuse une clé inconnue.
- React affiche un nouvel état juste après sa publication. Un test de composant publie dans `act()`. Un test de l’interface assemblée attend l’élément avec `findByRole`.
- Les tests `.test.tsx` et les stories sont dans le dossier du composant. Un test monte le composant avec `render()` de React Testing Library, le cherche avec `screen` et agit avec `userEvent.setup()`. La page est nettoyée après chaque test par `tests/quality/react-testing-setup.mts`. Il n’importe ni `src/main.tsx` ni un montage maison.

## Structure et règles

- En portrait, titre et croix en haut ; actions globales en bas. « Retour » n’est jamais dans l’en-tête.
- En paysage mobile, titre et croix partagent la colonne de droite avec les actions. Le contenu utilise la hauteur disponible.
- Une action principale clairement distinguée, une sortie de navigation et au besoin « Plus » pour les actions secondaires. Les boutons de fermeture ne valident jamais implicitement un achat ou une action obligatoire.
- Les filtres, onglets, cartes à choisir, contrôles de quantité et actions propres à une ligne restent près du contenu concerné. Ils ne sont pas des actions globales à déporter au bas de l’écran.
- Typographie partagée : titres 22/28 px (16/24 px en paysage), actions 14/20 px, libellés compacts 12/16 px, texte 16/24 ou 14/20 px. Aucune transition de taille, position ou police.
- Zone tactile d’au moins 48 × 48 pixels CSS ; grille d’espacements 4/8 ; état désactivé natif ; focus visible ; libellés accessibles dans la langue configurée.
- Texte principal à contraste 4,5:1 au minimum ; grands textes et éléments graphiques fonctionnels 3:1 ; couleurs fonctionnelles sous forme de rôles.
- Aucun mot français ou anglais ne doit être coupé : `word-break:normal`, `overflow-wrap:normal`, `hyphens:none`. Organiser le contenu pour laisser une largeur suffisante aux mots.
- Aucun titre coupé par des points de suspension. Le texte peut revenir à la ligne ; le contenu long défile dans sa propre zone, pas derrière les commandes.
- L’ouverture des menus est immédiate. Réduction des mouvements respectée. Une seule activation par geste, même après reconfiguration du DOM ou rotation.
- Un dialogue exigeant une réponse sans annulation ne reçoit pas une croix qui déclencherait une confirmation. Cette exception doit être déclarée dans son contrat.

Les écrans existants passent par les adaptateurs explicites de `contracts.mjs`. Ils conservent leurs références de boutons et leurs délégations d’événements. Pour un nouvel écran, utiliser les fabriques partagées directement ; enrichir la bibliothèque si un motif manque, plutôt que copier un autre écran.

## Vérification et hook

`node scripts/install-ui-hook.mjs` installe `.githooks/pre-commit` dans le répertoire de hooks Git existant, sans écraser les hooks Graphify. Le hook vérifie les fichiers **indexés** : un module d’interface nouveau ou modifié doit importer la bibliothèque commune. Cette vérification statique ne remplace pas la revue des composants ou les tests visuels.

Comparer visuellement les mêmes écrans avant/après avec les mêmes données et dimensions ; conserver les captures de revue hors du code publié. Toute modification d’interface doit être vérifiée en français et anglais, en portrait et paysage, sur Chromium et WebKit, y compris les petites hauteurs, les états vides/chargement/erreur/désactivé et les longs libellés. Les contrats d’écran et les tests de composants servent d’inventaire commun.

Références : [Material 3](https://m3.material.io/), [dialogues](https://m3.material.io/components/dialogs/guidelines), [accessibilité Android et cibles tactiles](https://developer.android.com/guide/topics/ui/accessibility/apps), [mise en page Material](https://m2.material.io/design/layout/understanding-layout.html).

Le hook vérifie aussi que la bibliothèque de référence et ses exemples utilisent MUI pour toutes les surfaces d’interface. Il refuse les contrôles HTML, les fabriques DOM impératives et leur remplacement par `Box component="button"`. Utiliser les vrais `Button`, `Input`, `Select`, `Dialog`, `List`, `Card`, `Stack` et `Box` MUI adaptés ; conserver uniquement les contenus graphiques/médias comme éléments sémantiques de `Box`.

## Adaptateurs du jeu et référence antérieure aux composants

Les fabriques natives passent désormais par le même rendu MUI pour les surfaces, textes, boutons, champs, curseurs et indicateurs de progression. Pour construire une action impérative, utiliser `createUIElement('button')`. Pour un champ impératif, `createUIField({type:'number', value:1})` retourne `{element,input}` : insérer `element` et brancher les commandes sur `input`. Le host transparent conserve la délégation d’événements React et la géométrie du panneau. Ne pas déplacer l’input hors de son host.

Le thème et le catalogue partagent `src/styles/control-finish.mts`. Les classes et canvas des scènes existantes restent leurs frontières de mise en page, pour préserver les tailles de personnages. La [validation de la migration](ui-refactor-validation.md) décrit les limites et la comparaison au commit antérieur aux composants. Le hook refuse aussi les nouvelles fabriques de boutons DOM dans les modules natifs modifiés.

Les contrats de modale déclarent `modal: true` ; un contenu alternatif déclare aussi `modalContent` pour rester dans la zone de lecture à gauche en paysage. Le titre et la croix appartiennent alors à la colonne de droite commune. Si la croix délègue à un bouton natif Retour, ce bouton reste attaché pour sa commande mais est masqué : une seule sortie visible. Les titres des cartes utilisent `ui-card-title`, relié au rôle compact du thème (`typography.h3` / `--ui-font-title-compact`), sans taille propre à un intitulé.

`useHeroSummary` compose la carte d’identité et les caractéristiques du héros. En paysage, il expose l’onglet courant et la fermeture dans le bandeau commun, et le commandant dans la carte d’identité. Les actions de ces contrôles MUI délèguent aux contrôles natifs actuels, sans déplacer leurs gestionnaires. `hero-layout.css` porte la géométrie de l’inventaire : silhouette et cases partagent le même cadre, les libellés réservent leur hauteur avant les images, et les descriptions sélectionnées défilent dans l’espace restant.

Les choix exclusifs de préparation (difficulté, taille et revenu) utilisent `RadioGroup`/`Radio` MUI, avec groupes et champs conservés pendant l’acquittement natif. Les filtres de construction conservent également leurs nœuds : seul le résultat change, dans un défilement distinct des filtres fixes. Les composants de fenêtre respectent toujours l’attribut `hidden`, même si un habillage déclare `display:grid`.

### Mobile phone compositions and native command ownership

`useRailChrome` keeps one close action beside the resource strip in landscape. It delegates to the current native screen action; the source remains connected and is hidden only visually. `useHeroNavigation` uses a real MUI Select for mutually exclusive hero sections and retains the native tab buttons as command bridges. `phone-composition.css` aligns these compositions with the shared typography and spacing tokens.

Recruitment batch confirmation and receipts use `createRecruitmentBatch`, a separately owned MUI footer. Do not lift React-owned children out of a rendered body and then remove their host: refresh the body and footer independently. Cancel both completion timers when a batch settles or closes; keep only small receipt fields in pending state.

Map generation is a final setup action after WoG settings. The explicit “Generate and start” action configures the native lobby, waits for acknowledged preferences and then starts the real generation. The loading-state composition disables irrelevant canvas controls and preserves the native loading illustration.

Button adapters must use `decorateButton` or `useChoiceTile` when adding presentation classes. `NativeButton` retains these classes as MUI props so focus and ripple updates cannot move a touch target during a gesture.

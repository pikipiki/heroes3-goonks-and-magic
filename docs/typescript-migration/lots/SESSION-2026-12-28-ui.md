# Lot 2 — migration de la bibliothèque UI

Codex, 28 décembre 2026. Préparation sur `migration/p05-ui-261228`, base
`19956cb87261929763a57fc0d79934d1294828c5`. Checkpoint préventif, compteur de contexte non exposé. 5 fichiers restent
sur 35 dans la branche empilée et 28 dans la publication du lot 1.
Dix-neuf nouveaux appels DeepSeek réglés depuis le début de la session.
Coût cumulé au tarif plafond : 0,072466092 USD. Aucune réservation restante pour ces vagues. La dernière vague a produit les candidats de
sélection vers le haut et d’onglets verticaux. Le candidat SplitButton a
été refusé par le contrôle d’imports au premier essai. Aucun nouvel appel
pendant la pause Safari.

## Lot 1

Le [relais précédent](SESSION-2026-12-28-conversion-35.md) consigne la
[qualification exacte](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52350997457).
Le [workflow Pages](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52358120600)
a publié et vérifié les fichiers servis sur `main`. Les sept catalogues
servent les mêmes octets. L’[essai Safari automatique](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52361778284)
a échoué. Appium a acquitté l’appui Towns à 19:09:52 UTC. La carte reste
affichée et Build n’apparaît pas avant l’expiration de la recherche. Le
rapport iPhone est l’artefact authentifié `18078733613`. Les validations du
lot 2 ont repris après la réussite du [parcours corrigé](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52367935774).
Les archives Pages `18065694087` et `18076342662` contiennent les mêmes
79 686 entrées avec les mêmes contenus. Le correctif du parcours est sur
`iphone/261228-town-open` à `7435389d` et en [PR 241](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/241).
Le parcours corrigé a atteint Build et passé les deux orientations du
premier appui sur le déploiement existant. Le relais Safari est dans ce
commit. Incorporer le correctif à la qualification commune du lot 2.

## Dock et façade

- Réutilisation des ports DeepSeek relus dans `fe057887` et `cecdf8c9`.
  Les blobs JavaScript d’origine sont identiques à ceux de ces candidats.
- `src/browser/ui/action-dock.mts` et `src/browser/ui/components.mts`
  produisent les modules servis aux deux URL `web/ui/` d’origine. Les
  déclarations remplacées sont retirées.
- La façade sans instruction exécutable relève du contrôle structurel.
  L’analyseur repris de `6c309025c` contrôle les AST de la source et de la
  sortie. L’identité des exports reste vérifiée dans Vitest.
- `pnpm --dir tests/quality run check:types` passe, émission comprise.
  69 tests ciblés passent. Le dock, l’analyseur de façades et le registre
  atteignent 100 % aux quatre mesures. Comparaisons visuelles, qualification
  complète, Pages et Safari du lot 2 restent à exécuter.

## Façade Material UI native

- La [première exécution](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52359680518)
  a refusé la lecture du blob du registre avant toute réservation. La
  [relance](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52359919910)
  a utilisé la lecture Git éprouvée et réglé une seule requête.
- Les réexports de valeurs du candidat sont conservés. Le contrôle
  d’imports refusait la forme des réexports de types seuls. Codex a
  corrigé ces imports, vérifié le même contrôle et complété les
  déclarations des signatures existantes. Le contrôle structurel accepte
  les réexports locaux de types dans la source TypeScript. Les réexports
  publics émis conservent exactement leurs noms, sources et ordre.
  Aucun appel de correction.
- Le résolveur de test conserve l’URL d’amorçage et résout la sortie
  générée. Le code de scène exige les nœuds déjà requis par le montage.
- Types stricts, 40 tests ciblés et 45 tests de registre et façade.
  100 % aux quatre mesures pour le résolveur, les contrôles de scène et
  l’analyseur de façades. Qualification commune du lot 2
  et publication à venir.

## Rendu natif

- [DeepSeek](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52361470258)
  a écrit le fichier entier. Codex a retiré un garde de classe qui aurait
  changé le traitement des docks SVG ou d’un autre document et a précisé
  les types des instantanés.
- Les deux caches restent initialisés à la première utilisation avec des
  variables à liaison `var`. Un appel à travers un cycle de modules peut
  précéder l’évaluation du module. Les ports préservent les nœuds natifs
  et la remise en place des commandes déplacées.
- 158 tests ciblés passent. Le module émis atteint 100 % aux quatre mesures.
  Un cas de contrat vérifie le nom accessible et l’état du bouton tonal.
  Le hook reconnaît l’import du runtime partagé dans ce seul adaptateur
  déjà existant. Ses 9 tests passent et le contrôle est à 100 %.
- Rendu visuel et qualification complète à grouper avec le reste du lot.

## Écrans natifs

- [DeepSeek](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52362503649)
  a proposé le port entier. Codex a retiré ses casts, conservé la lecture
  des contrôles de fermeture et les ordres d’observation, et réparti le
  module entre le cycle de vie et le bandeau natif. La WeakMap locale
  alimentée sans lecture a été retirée.
- La règle UI pour les adaptateurs natifs reconnaît les deux imports
  existants depuis le runtime MUI. Le correctif du rendu a été reporté
  de la sortie générée vers sa source `src/scripts/check-ui-components.mts`.
- Les types stricts et 559 tests ciblés passent. Le module, son adaptateur
  de bandeau et le hook sont à 100 % aux quatre mesures. Le parcours du
  moteur, les comparaisons et la publication du lot UI restent à vérifier.

## Finitions de contrôles

- [DeepSeek](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52364108465)
  a proposé le port entier de `control-finish.mjs`, sans changement de valeurs.
- Le module partagé est déplacé vers `src/styles/control-finish.mts`, à la
  même profondeur. Comparaison exacte des quatre exports, de l’ordre des
  propriétés et de l’URL calculée, avec succès.
- Types stricts, 20 tests ciblés et 100 % aux quatre mesures. La comparaison
  du rendu des contrôles reste à faire lors de la qualification commune.

## Façade, panneaux détachés et contrôles partagés

- La façade conserve les mêmes exports. Les panneaux détachés portent les
  contrats DOM existants. `UpwardSelect`, `VerticalTabs` et `SplitButton`
  proviennent des candidats DeepSeek relus et corrigés. Le sélecteur tient
  compte du style du menu même quand l’appelant omet son slot paper. Les
  onglets transportent le type de leur valeur et la fenêtre réutilise
  toujours la touche native existante.
- Les types UI passent. 15 tests ciblés passent et les quatre modules
  exécutables contrôlés atteignent 100 % aux quatre mesures. La façade est
  contrôlée par ses exports. Comparaisons visuelles et qualification restent
  à regrouper avec le reste du lot.
- Une nouvelle demande DeepSeek a été envoyée pour `rendered-nodes.mjs`,
  `radar-runtime.mjs` et `game-component-registry.mjs`. La branche privée
  `delegated/p05-ui-utilities-261228` limite la réservation à 0,95232 USD.

## Thème MUI partagé

- Le port DeepSeek a été réparti entre le thème, les règles de navigation,
  les actions et les surfaces dans `src/styles`. Les tokens, les propriétés
  du thème et les 78 résultats de callbacks comparés concordaient avant le
  retrait de deux déclarations `opacity` déjà fournies par les contrôles
  MUI. Le test Chromium et WebKit confirme les mêmes tailles, opacité,
  focus, activation clavier et clic pour la case et le bouton radio.
- 20 tests ciblés passent et le thème comme le contrôle de styles sont
  à 100 % aux quatre mesures. Types et absence de nouveaux masquages passent.
  La comparaison commune du rendu et la publication restent à faire.
- Les trois candidats d’utilitaires sont disponibles dans l’artefact
  `18082157317` du registre privé. L’appel aux trois compositions
  (`fitted-text`, `heroes-kit`, `game-components`) est lancé avec un budget
  réservé de 0,958464 USD au maximum. Aucun code de `services.jsx` ou de
  `runtime.mjs` n’est inclus dans les demandes.

## Utilitaires natifs

- Relus et corrigés à partir des candidats DeepSeek du lot
  `delegated/p05-ui-utilities-261228`, les ports conservent les attributs
  React issus du DOM, les nœuds natifs, le montage et démontage du radar et
  les valeurs du registre de composants.
- `@types/react-dom` 19.3.0 est épinglé pour typer les montages React existants.
  Le verrou ne change aucun paquet d’exécution. Le radar conserve son URL
  publique. Le registre conserve ses entrées et chemins jusqu’au déplacement
  des compositions qu’il référence.
- Types stricts, 64 tests ciblés et 100 % aux quatre mesures. Le parcours de
  revue visuelle reste groupé avec le lot 2.
- Les candidats de six compositions sont demandés dans les branches privées
  `delegated/p05-ui-compositions-261228` et `delegated/p05-ui-game-261228`.
  Le total des réservations de ces deux vagues est inférieur à 1,93 USD.

## Compositions, services et runtime

- Les six candidats DeepSeek ont été livrés dans les artefacts
  `18083666263` et `18081493918` du registre privé. Tous les appels sont
  réglés. `services.jsx` et le runtime sont convertis localement.
- Les composants de jeu ont été déplacés sous `src/components/game/` et
  découpés avec leurs types. Les textes conservent leurs valeurs françaises
  et anglaises dans les dictionnaires. Les sept anciennes sources sont
  retirées. Les 34 tests ciblés des compositions et la couverture à 100 %
  aux quatre mesures passent. Le port est sur `9ed30794` en PR 245.
- Le premier typage du runtime comptait 197 diagnostics, le deuxième 86
  et le troisième passe. La séparation isole montage, champs, navigation,
  nœuds, dialogues, menus et confirmations. Un test a repéré une perte
  d’identité des lignes lors d’un réordonnancement. La clé de
  réconciliation a été restaurée. Les 218 tests ciblés du runtime et des
  contrôles passent et les 16 fichiers exécutables mesurés sont à 100 %
  aux quatre mesures.
- `src/ui` est retiré. La façade et les contrôles MUI résident sous
  `src/components/material`, le runtime sous `src/providers/material`.
  Les imports des consommateurs changent de chemin. Les URL publiques de
  `web/ui/` sont conservées. Les 352 fichiers qui n’ont qu’un changement
  d’import ont été comparés mécaniquement à leur version initiale.

## Suite

Précontrôle puis qualification complète unique sur le code exact du lot 2,
publication Pages et Safari. Les PR 237 à 240 et 242 à 245 conservent les
revues par groupe. Le script Safari de la PR 241 est intégré au candidat
et identique au script de `7435389d`, testé sur le déploiement du lot 1.
La fusion du candidat conserve le relais du runtime après résolution du
conflit de documentation. Prochaine action, lancer le précontrôle exact.
Les cinq fichiers restants concernent les lots mobile et démarrage.


## Précontrôle du candidat

- Le candidat exact est `238b7aed`. Le précontrôle `52381648574` a
  validé Storybook, le cycle de vie, le moteur et les comparaisons ciblées
  de jeu et d’interface. Les suites et un groupe de couverture échouent.
- Les suites signalent notamment les anciennes empreintes de dépendances
  et de modules browser, et le montage isolé du hook ne charge pas Babel.
  Les huit tests des dépendances et du hook passent après correction.
- Le test de registre et l’audit des langues recherchaient `src/ui`. Ils
  suivent les sources déplacées. Rejeu du paquet de jeu et revue des
  liaisons historiques en cours avant de relancer le précontrôle.
- Prochaine action, terminer les témoins historiques et la couverture,
  puis qualifier le candidat corrigé. Il reste 5 fichiers sur 35 dans
  le candidat et 28 sur `main`.

Le site local a passé la vérification du paquet. Le témoin source127
sur ce paquet (`238b7aed`, moteur `904f99ba`) a retrouvé l’avertissement,
les 500 pièces d’or, les trois visites de délai et la séquence attendue.
Le rapport et le journal Chromium ont été mesurés. Les rapports historiques
restent liés à leurs cas et les sources déplacées à leurs fichiers exacts.
Les 12 assertions de liaison ERA et les 13 tests de registre et d’audit
passent. Les trois sondes WoG supplémentaires restent des contrôles ciblés.

## Deuxième précontrôle

`c11b7747` passe 981 tests unitaires actifs (55 ignorés par la suite). GitHub
`52383500022` a passé les contrôles visuels, gameplay, moteur, cycle de vie
et Storybook. La passe de règles d’écriture a relevé des écarts dans les
nouveaux fichiers. La branche locale en corrige la mise en forme, les noms
et les callbacks. Les textes concernés conservent leurs valeurs dans les
dictionnaires. Les composants React natifs concernés portent l’extension
`.tsx`. Aucun changement n’est publié. Prochaine action, terminer le lint
complet et rejouer les témoins, puis précontrôler le nouveau commit.

Les types de tous les projets, le lint complet, le rapprochement du registre,
les contrôles DOM, 168 tests ciblés et les 20 tests Node de liaison et de hook
passent. Le témoin Chromium source127 confirme le même résultat après les
corrections de style. Le paquet de jeu a passé la vérification d’intégrité.
Les sondes WoG supplémentaires ont révélé des sélecteurs hérités dans leur
lanceur, séparément du témoin source127 et des parcours de précontrôle verts.
Le nouveau commit part au précontrôle exact, puis à l’unique qualification
complète du lot. Les cinq fichiers restants concernent mobile et démarrage.

Le précontrôle `52387632916` sur `0fd15328` valide les suites, le rendu
ciblé, le gameplay, le cycle de vie et le moteur. Chromium a interrompu
l’import Storybook lors d’un rechargement du cache Vite. WebKit a passé
les deux stories. Le rapprochement de couverture n’a refusé que
`SaveRecoveryPanel`. Le contrôle du premier fichier importé garde ses
conditions dans une garde de type. Les trois tests des services passent
et le panneau retrouve 100 % aux quatre mesures. Le prochain précontrôle
porte ce seul changement de code avant la qualification du lot.

`7ad4fade` a passé toutes les suites, la mesure complète de couverture et
son rapprochement. Storybook a d’abord été interrompu pendant le
téléchargement de paquets Ubuntu, puis Chromium a reproduit la course de
rechargement de Vite en préparation. La configuration précharge désormais
les imports MUI de la façade. Les deux stories passent à cache neuf dans
Chromium et WebKit. Les cinq tests ciblés passent et la configuration
Storybook est couverte à 100 % aux quatre mesures. Précontrôler ce nouveau
commit, puis lancer la qualification complète sur ce code exact.

Le précontrôle `52391520787` passe sur `42d2ac17` avec 1 065 fichiers à
100 % aux quatre mesures. La qualification `52392742264` a comparé 40
écrans Storybook sans écart. Sa suite complète découvre tardivement
`@mui/material`, `@mui/material/utils` et `react-dom`. Leur préchargement
a passé les 688 interactions Storybook en local dans Chromium et WebKit.
La fixture du lecteur compilait le JSX sans le runtime automatique.
La reproduction locale échoue avec la configuration précédente, puis
passe dans les deux navigateurs après correction. Le scénario WoG anglais
a relevé un avertissement d’itinéraire du moteur et reste en vérification.
Prochaine action, précontrôler ce nouveau commit d’outillage, vérifier le
parcours WoG, puis qualifier exactement la révision destinée à Pages.
Il reste 5 fichiers sur 35 dans le candidat et 28 sur `main`.

## Qualification et publication UI

La [qualification exacte](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52396860977) est verte sur `4b72ffbf`. Le
rapprochement authentifié couvre 1 065 fichiers à 100 % aux quatre mesures.
Les 4 680 écrans, Storybook, le lecteur dans les deux navigateurs et le
scénario WoG Classic FR/EN passent. La première qualification avait révélé
deux écarts dans les outils de test et un avertissement ponctuel du moteur.
Le commit de publication ne change que les empreintes des preuves et le
relais après la qualification. Il reste 5 fichiers sur 35.

Vérifier Pages et Safari du commit de publication. Après leur succès,
reprendre la branche distante `migration/p04-complet-261228` avec les PR
247 et 248. Le port complet de `mobile.mjs` reste différé après trois
tentatives. Le démarrage attend sur `migration/p07-complet-261228`.

## Validation du site le 29 décembre

[GitHub Pages](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52400971086)
a publié `f8051f46` et vérifié les fichiers servis. [Safari iOS 26.2](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52404648965)
a passé le parcours complet et produit l’artefact `18098060649`. Towns et
Build s’ouvrent au premier appui. Le menu passe dans les deux orientations.
Il reste 5 fichiers sur 35 sur le site. Le prochain lot est en qualification
`52408411552` sur `a7dc665f`, branche `migration/p04-complet-261228`.
Ce relais est publié sur `relay/p05-ui-261229` sans nouvelle publication Pages.

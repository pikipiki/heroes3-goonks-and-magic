# Heroes Goonk

Heroes III dans le navigateur, avec le château Goonk, ses sept familles de peluches et leurs évolutions. Version 0.4.169, moteur VCMI 1.7.3 / Emscripten 4.0.23. Sources et provenance : `UPSTREAM.json` et `WOG-UPSTREAM.json`.

La version 0.4.169 ajoute six options WoG par nouvelle partie : commandants, expérience des troupes, transformations de la carte, deux constructions par jour, quatrièmes évolutions et huitièmes familles. Chaque choix peut conserver les règles de la carte ; les sauvegardes retiennent les réglages. [Détails et limites de référence](docs/wog-game-options.md).

La version 0.4.168 corrige trois interactions de combat du port WoG : la réduction magique du Triton abyssal précède les protections d’école ; un clone doté de la renaissance source conserve sa durée restante ; le drain des Squelettes rouges peut ensuite le soigner sans supprimer sa fragilité. Les règles des autres profils conservent leur branche existante. Les preuves, comparaisons avec le moteur précédent et limites de l’audit sont dans `outputs/wog-priorities-0.4.147/combat168/`. Cet audit ne certifie pas une équivalence intégrale de tout ERA.

## Jouer sur ce Mac

`npm start`, puis http://127.0.0.1:8765/. Si le port est occupé : `PORT=8766 npm start`.
Le mode tactile s’active sur téléphone ; `?mobile=1` permet de le vérifier sur ordinateur, `?mobile=0` conserve l’interface classique.

L’interface mobile utilise les véritables commandes du moteur :

- **Carte** : glisser pour explorer, pincer pour zoomer, toucher une destination puis **Marcher** pour confirmer. **Héros** et **Villes** remplacent les petites listes latérales. Le défilement automatique de souris est désactivé.
- **Château** : vue de la ville, logements disponibles et grands panneaux de construction/recrutement, avec coûts, prérequis et quantité à recruter. Une construction par jour reste imposée par le moteur.
- **Armées** : toucher une troupe puis sa destination pour déplacer/regrouper ; cocher **Scinder cette troupe** pour séparer une quantité précise vers une case libre.
- **Combat** : glisser/pincer et utiliser la petite vue d’ensemble. **Cibles** présente les unités et la magie ; choisir une cible puis **Confirmer**. Attendre et Défendre sont accessibles directement.
- **Plus** : recentrer, sauvegarder et terminer le tour après confirmation. **Charger une partie** reprend la sauvegarde locale.

En portrait, les commandes sont en bas et les panneaux occupent la largeur ; en paysage, les commandes passent à droite. Les dialogues secondaires natifs restent consultables dans la scène avec zoom/déplacement et Valider/Retour.

## Menu, son et codes de triche

Le bouton **☰ Menu du jeu** est disponible sur ordinateur et dans l’en-tête mobile, y compris pendant les combats. L’onglet **Son** coupe ou réactive à la fois la musique et les effets ; le choix est conservé sur cet appareil et les volumes précédents sont rétablis à la réactivation.

L’onglet **Codes de triche** présente les codes VCMI et leur effet avec un bouton Appliquer : or/ressources, déplacements illimités, carte révélée, sorts, niveau, chance, moral et construction complète. Les actions nécessitant un héros ou une ville demandent une sélection adaptée. Elles sont accessibles pendant ton tour sur la carte ou dans une ville, et respectent l’option du moteur autorisant les codes. Leur utilisation marque la partie comme trichée.

## Installation et Netlify

Après un clonage (pnpm 12.3.4) : `pnpm install --frozen-lockfile --ignore-scripts`, puis `pnpm --dir work/browser-tests install --frozen-lockfile --ignore-scripts`, puis `pnpm run prepare:web`. Le moteur web précompilé est inclus dans `outputs/vcmi-wasm-goonk-0.3.3-engine.tar.gz`, et les données du jeu sont intégrées par morceaux de 4 Mo vérifiés dans `game-data/`.
`pnpm run prepare:web` reconstitue automatiquement les données dans `work/game-data/homm3eng/home/web_user/.local/share/vcmi/`.

`pnpm run build:web` prépare `dist/` pour Netlify et GitHub Pages ; `node scripts/verify-site.mjs` vérifie les liens du moteur et les données hébergées. La configuration `netlify.toml` lance la préparation automatiquement. `node work/browser-tests/static-server.mjs` permet d’essayer ce dossier public sur le port 8767.

Le site public distribue le moteur, les données Heroes III, les mods Goonk/WoG et les cartes. Au premier lancement, les fichiers se synchronisent automatiquement dans le stockage privé du navigateur (OPFS), sans exiger d'import manuel.

Les données téléchargées portent une empreinte de contenu et sont vérifiées par morceaux de 4 Mo. Un redémarrage réutilise les fichiers inchangés ; une mise à jour télécharge les fichiers modifiés seulement. Les sauvegardes sont préservées. Le moteur compilé constitue toutefois un fichier unique : sa modification entraîne son rechargement.

## Publier sur Netlify ou GitHub Pages

`pnpm run package:web` prépare le dossier `dist/` et l’archive `outputs/heroes-goonk-netlify-pages.zip`. Elle contient le moteur complet, les données de base et les mods.

**Netlify, dépôt manuel** : décompresser l’archive ZIP, puis déposer le dossier obtenu (ou `dist/`) sur https://app.netlify.com/drop. Déposer le site compilé, pas le dossier de sources. Le fichier `_headers` inclus active les fonctions nécessaires au moteur. Pour les mises à jour, déposer le nouveau dossier compilé dans les déploiements du même site. Le site représente environ 536 Mo : la connexion GitHub ci-dessous est préférable pour un envoi fiable ; Netlify recommande plutôt Git ou son outil en ligne de commande pour les gros sites. Aucun fichier individuel ne dépasse 10 Mo.

**Netlify, depuis GitHub** : importer le dépôt dans Netlify. `netlify.toml` définit déjà la commande de compilation et `dist/` comme dossier à publier. Les prochains commits envoyés à la branche connectée déclenchent un nouveau déploiement.

**GitHub Pages** : la publication de ce dépôt est activée sur https://pikipiki.github.io/heroes3-goonks-and-magic/ et chaque envoi sur `main` lance automatiquement la construction puis le déploiement. Pour configurer une autre copie, envoyer ce dépôt dans un dépôt GitHub, puis ouvrir **Settings → Pages → Build and deployment → Source → GitHub Actions**. Dans **Actions**, sélectionner **Publish Heroes Goonk to GitHub Pages**, puis **Run workflow** sur `main`. Les prochains envois sur `main` déclenchent ensuite la publication automatiquement. Le workflow `.github/workflows/pages.yml` compile le site et publie uniquement `dist/` ; aucune clé secrète personnelle n’est nécessaire. GitHub peut demander une validation du déploiement selon les réglages de ton dépôt.

La même archive fonctionne à la racine d’un domaine et dans un chemin de projet, comme `https://ton-compte.github.io/heroes-goonk/`. Les liens sont relatifs. Sur GitHub Pages, le premier accès prépare un service worker limité au dossier du jeu, puis relance la page pour activer les threads WebAssembly. Sur Netlify, les en-têtes du serveur activent directement ces fonctions. Utiliser l’adresse HTTPS publiée. Si le navigateur bloque les service workers sur GitHub Pages, un message et un bouton Réessayer apparaissent.

Après un premier lancement connecté complet, le solo peut démarrer hors ligne sur le même site et dans le même navigateur. Le service worker conserve le moteur et l’interface, tandis que les données et sauvegardes restent dans le stockage local du jeu. À l’ouverture en ligne, le jeu vérifie si une mise à jour est prête. Il peut l’appliquer avant de démarrer si aucune autre fenêtre du jeu n’est ouverte. Si une autre fenêtre est ouverte, ferme-la puis relance le jeu pour appliquer la mise à jour. Si elle change des données, le premier lancement de cette version doit rester connecté le temps de les installer. Netlify et GitHub Pages disposent de stockages séparés. Les navigateurs, profils et sessions privées gardent également des installations distinctes. La gestion intégrée libère les données du jeu et son cache hors ligne dans le profil courant et conserve les sauvegardes. Ouvrir le jeu après cette suppression déclenche une nouvelle installation.

Validation locale des deux hébergements : `outputs/hosting-validation.json`. Serveur Netlify simulé : `node work/browser-tests/static-server.mjs`. Serveur GitHub Pages simulé sans en-têtes spéciaux : `PORT=8768 BASE_PATH=/heroes-goonk/ ISOLATION_HEADERS=0 node work/browser-tests/static-server.mjs`.

Références : [déploiement Netlify](https://docs.netlify.com/deploy/create-deploys/), [workflow GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages), [isolation WebAssembly](https://developer.mozilla.org/en-US/docs/Web/API/Window/crossOriginIsolated).

## Multijoueur web

Le bouton **Online** utilise le [relais Docker](https://github.com/pikipiki/heroes-goonk-relay) hébergé sur Render. L’adresse publique `GOONK_LOBBY_RELAY` est définie dans `netlify.toml` pour la production Netlify et dans les variables GitHub Actions pour GitHub Pages. Pour un autre déploiement, configurer une adresse `wss://<hôte>/lobby` et autoriser l’origine du site sur le relais. Sans cette variable, le bouton reste masqué sur mobile.

Dans un nouveau salon privé, l’hôte ouvre **Choose scenario** et choisit une carte avec assez de places humaines pour la capacité du salon. Il invite ensuite les autres joueurs par leur pseudo dans **Invite Players** et démarre la partie. Les invités ouvrent leur invitation et confirment leur entrée dans le salon.

L’hôte peut régler le chronomètre avant le départ. Les options vont d’une à dix minutes, avec un mode sans limite. La dernière sauvegarde automatique en ligne est conservée dans le navigateur de l’hôte pendant ses tours. Pour reprendre après fermeture, l’hôte ouvre un nouveau salon privé en mode **Load game**, choisit **Last online save**, invite l’autre joueur puis lance **Resume game**.

Active **Turn notifications** dans les réglages du jeu pour recevoir une notification système au début de ton tour si le client reçoit encore les événements en arrière-plan. Sur iPhone, ouvre le jeu depuis l’écran d’accueil et accorde l’autorisation depuis ce bouton.

### Moteur dédié en développement

Pour une nouvelle partie dédiée qui attend une carte, l’hôte ouvre **Hosted match** sous **Online** sur mobile, saisit son code de place, puis choisit un scénario compatible avec les places du serveur. Après une première connexion réussie, **Reprendre la partie** dans ce même écran retrouve la dernière partie dédiée sur cet appareil. Les parties déjà sauvegardées reprennent sur leur carte d’origine. Quand le service de création est configuré, **Créer une partie dédiée** permet à l’hôte de choisir le nombre de joueurs, la carte et les châteaux de départ, puis de copier les codes des places. Le bouton **Reprendre la partie** propose les accès mémorisés sur cet appareil, avec la carte et le nombre de joueurs. Les nouvelles parties dédiées sont supprimées après 21 jours sans progression sauvegardée.

Le Dockerfile natif compile `vcmiserver` et `vcmilobby` sans client graphique. Construire l’image depuis la racine du dépôt.

```sh
docker build -f work/vcmi-wasm/docker/BuildGoonkServer.dockerfile \
  -t heroes-goonk-native work/vcmi-wasm
docker run --rm heroes-goonk-native --version
```

Pour tester le chargement sans ouvrir de port, monter les répertoires qui contiennent chacun un dossier `vcmi`. Placer les cartes et mods de la même version que le client dans le premier, et les données Heroes III dans le second. Le profil VCMI de test doit activer le même ensemble de mods que le client.

```sh
docker run --rm \
  --mount "type=bind,src=${GOONK_DATA_ROOT},dst=/game,readonly" \
  --mount "type=bind,src=${H3_DATA_ROOT},dst=/base,readonly" \
  --mount "type=bind,src=${GOONK_CONFIG_ROOT},dst=/config,readonly" \
  -e XDG_DATA_DIRS=/game:/base -e XDG_CONFIG_HOME=/config \
  heroes-goonk-native --dummy-run
```

Le serveur peut produire un point de reprise à chaque début de tour humain avec `--turn-checkpoint`. Le superviseur du dépôt relais sait transférer ces points de reprise vers R2. L’attribution des places à la reconnexion, le démarrage depuis la sauvegarde restaurée et l’envoi Web Push restent à raccorder avant d’ouvrir le service aux joueurs.

## Wake of Gods

WoG **9.1.82**, branche officielle `vcmi-1.7`, est inclus dans `mod/wake-of-gods/`. La 9.1.83 vise VCMI 1.8 et ne convient pas au moteur 1.7.3 actuel. La provenance exacte figure dans `WOG-UPSTREAM.json`.
Le dossier voisin `Third-Upgrade-Mod-Full` contient un mod ERA, incompatible avec ce moteur. Le port WoG pour VCMI apporte ses créatures, commandants, artefacts et autres sous-mods compatibles ; il ne remplace pas intégralement le moteur Windows ERA ni tous ses scripts ERM. Les sous-mods déclarés désactivés par défaut restent désactivés.

L’[inventaire de compatibilité actuel](docs/era-compatibility.md) remplace les anciens bilans pour connaître les éléments recensés et leurs preuves. Il distingue l’activation, les adaptations partielles, les programmes hors moteur et les règles dont la correspondance reste à vérifier. Les 109 scripts TUM, leurs 484 déclencheurs, les propriétés CFG, les lignes d’expérience et les objets source sont détaillés dans un JSON et un CSV reproductibles. Régénération : `pnpm run audit:compatibility` ; contrôle : `pnpm run audit:compatibility -- --check`.

## Sources et compilation

`mod/goonk/` contient le mod, `maps/000-Goonk.vmap` la carte, `web/` l’interface tactile et le cache, `scripts/` la préparation du site. `work/vcmi-wasm/client/MobileBridge.cpp` publie l’état du moteur et transmet les commandes tactiles sur son fil principal. Les coûts, déplacements, recrutements et résultats de combat restent gérés par VCMI.

`pnpm run build:mod` régénère les ressources du mod ; `pnpm test` vérifie le cache, la géométrie et les limites de recrutement. Les scénarios navigateur sont dans `work/browser-tests/mobile-*-e2e.mjs` et `mobile-combat-finish.mjs` ; ils nécessitent Chrome avec débogage sur 9223 et le serveur sur 8766.

Le moteur se compile avec Emscripten 4.0.23, CMake/Ninja et ses dépendances SDL2, Boost, zlib et FuzzyLite, en natif sur macOS (Apple Silicon) ou Linux, sans Docker ni machine virtuelle :

1. `bash scripts/wasm-native/setup.sh` installe emsdk 4.0.23 dans `work/toolchain/emsdk` (dossier ignoré par Git, environnement global inchangé).
2. `bash scripts/wasm-native/build-engine.sh` configure `work/vcmi-wasm/emscripten` en MinSizeRel au premier passage, compile Boost 1.86.0, oneTBB 2022.0.0, minizip-ng 4.1.0 et libsquish, puis `html5`. Les passages suivants sont incrémentaux. `VCMI_WASM_JOBS` fixe le parallélisme (4 par défaut, `b2` compris) ; le script repasse en 2 tâches si la mémoire libre tombe sous 15 %.
3. `node scripts/wasm-native/pack-engine.mjs` range `work/vcmi-wasm/emscripten/html5` dans l'archive du moteur lue par `pnpm run prepare:web`.

FuzzyLite est fourni à la révision `13b3122f5c353c0389ed4e66041d548c44ec9df6`, afin de conserver les sources nécessaires à la compilation. Les sources VCMI conservent leur licence GPL ; les licences des dépendances sont dans leurs dossiers.

## Vérifications et limites

Voir `outputs/mobile-e2e.json`, `outputs/mobile-battle-e2e.json` et les captures `outputs/mobile-*.png`. Les essais portent sur une véritable partie de la carte Goonk dans Chrome, avec WoG activé, en fenêtres 390×844 et 844×390 : déplacement, construction, recrutement, séparation/regroupement, combat, victoire, déplacement après combat et sauvegarde/reprise.

Il reste à valider sur des téléphones physiques, notamment Safari/iPhone : mémoire WebAssembly, stockage disponible, chargement initial et gestes multitactiles réels. Une campagne entière n’a pas été terminée. Le décor de siège conserve encore celui du Château classique. Les anciennes sauvegardes gardent les bâtiments déjà construits ; commencer une nouvelle partie pour retrouver la progression de construction.

## Réduction des blocages intermittents (0.3.2)

Les notifications du moteur vers l’interface sont désormais asynchrones, avec une seule notification en attente et une détection des changements. La musique et les effets ne sont plus remis à zéro à répétition lorsque le son est coupé. Les sauvegardes locales sont synchronisées en file, avec regroupement des rafales ; le moteur ne recopie plus chaque sauvegarde entière pour un service cloud inutilisé et n’attend plus les traitements du navigateur sous son verrou d’interface.

Ces changements suppriment des sources de blocage identifiées dans le code. Le gel aléatoire de plusieurs secondes rapporté par le joueur n’a pas été reproduit à l’arrêt pendant les essais locaux ; cela ne prouve pas que toutes ses causes ont été éliminées. Les rapports de mesure sont dans `outputs/freeze-profile-*.json`.

## Souris sur Mac (0.3.3)

Le déplacement du curseur WebAssembly est appliqué après regroupement des événements, sous le verrou de la frame, plutôt que de bloquer le navigateur à chaque événement brut. La prise du verrou de rendu est désormais non bloquante sur le Web, pour supprimer la course après la vérification préalable de disponibilité. La variante native conserve son comportement habituel.

## Jeu intégré pour les tests (0.3.4)

À la demande du propriétaire, les données de son installation Heroes III sont versionnées dans `game-data/` : 418 fichiers (environ 335 Mio), stockés en morceaux de 4 Mio avec leurs empreintes. Le site de 536 Mio inclut les données, les cartes et musiques, le moteur et les mods. Le premier chargement est automatique et les lancements suivants réutilisent le stockage du navigateur. `pnpm run pack:game-data` permet de régénérer les morceaux depuis l’installation locale ; les sauvegardes et configurations personnelles sont exclues.

## Badge Netlify (0.3.5)

La construction autorise les scripts livrés avec le jeu et leurs modules, sur le domaine Netlify et sous le chemin GitHub Pages du projet. Les scripts ajoutés par l’hébergeur, dont `/.netlify/scripts/hud`, ne sont pas autorisés. La politique est fournie dans les pages et dans les en-têtes Netlify ; les workers et la compilation WebAssembly restent autorisés. Pour un nouveau domaine, adapter `scriptBases` dans `scripts/build-site.mjs`.

Netlify permet aussi de désactiver ce badge dans **Project configuration → General → Powered by Netlify badge → Off**, y compris sur une offre gratuite : [documentation officielle](https://docs.netlify.com/manage/projects/powered-by-netlify-badge/). Aucun accès au compte Netlify n’était disponible pour changer ce réglage ; la correction publiée est dans le site.

Validation navigateur : `netlify-badge-e2e.mjs` vérifie le composant Netlify réel avec puis sans protection ; `badge-game-e2e.mjs` vérifie le démarrage WebAssembly et une nouvelle partie Goonk. Ces scénarios utilisent Chrome sur le port 9224 et le serveur statique sur 8767 ; construire avec `GOONK_TEST_ORIGIN=http://127.0.0.1:8767 npm run build:web` pour cet essai local. La construction publiée n’autorise pas cette adresse locale.

## Chargement parallèle et progression (0.3.6)

Les 5 446 fichiers ne sont plus téléchargés un par un : huit fichiers au maximum sont transférés en parallèle, avec lecture progressive des réponses. Les morceaux de chaque fichier restent séquentiels et vérifiés par SHA-256 ; les écritures et les points de sauvegarde sont ordonnés. Les fichiers déjà validés sont conservés après une interruption et réutilisés au prochain lancement. Le site conserve les liens relatifs compatibles GitHub Pages.

Le chargement affiche le pourcentage total calculé en octets (y compris les fichiers déjà présents), les volumes reçus, la vitesse globale, le nombre de fichiers restants et le nom, la progression et la vitesse de chacun des fichiers actifs. Les phases de vérification et d’enregistrement sont indiquées séparément ; 100 % n’est affiché qu’après enregistrement. Les vitesses sont mesurées sur une fenêtre récente, en octets reçus par le navigateur, et peuvent différer du débit radio ou des octets compressés sur le réseau.

`work/browser-tests/loading-e2e.mjs` teste une installation réelle, les deux orientations, le lancement d’une partie et le cache au second chargement. Avec une latence artificielle de 40 ms par requête sur le serveur local, le chargement complet testé prend environ 37 secondes ; ce chiffre ne prédit pas la vitesse d’un téléphone ou de Netlify.

## Petits fichiers regroupés (0.3.7)

Les 4 580 fichiers de mod de 64 Kio ou moins sont regroupés en **26 lots d’au plus 2 Mio** pour l’installation. Cela remplace 4 580 requêtes par 26, sans modifier les fichiers du moteur, leurs empreintes, ni invalider les données déjà présentes. Les URL individuelles des images sont conservées pour les portraits et les cartes de l’interface ; les lots ajoutent environ 50 Mio au site hébergé, sans doubler le téléchargement du joueur. Le cache de lots libère chaque tampon dès que ses fichiers nécessaires sont extraits. L’interface indique « Extraction du lot » lorsque les octets sont déjà disponibles, plutôt qu’une fausse vitesse réseau.

Le test complet avec la même latence locale de 40 ms par requête passe d’environ 37 à **19 secondes** avec ces lots ; le temps réel dépend du serveur et de l’appareil. Les erreurs réseau transitoires et certaines réponses temporaires du serveur déclenchent au maximum deux nouvelles tentatives. Les erreurs permanentes et les fichiers altérés restent signalés. Les tests vérifient aussi l’extraction des lots, les empreintes et la conservation des fichiers déjà validés après une interruption.

## Carte noire sur Safari mobile (0.3.8)

L’interface tactile copie le canevas WebGL du moteur dans un canevas 2D à chaque image. WebKit efface par défaut le tampon après présentation ; notre test a reproduit une copie transparente/noire, même lorsque la source était hors écran, alors que Chrome conservait cette source hors écran. Le canevas du moteur utilise désormais `preserveDrawingBuffer: true` en mode tactile, avant sa première création de contexte, et reste dans le viewport derrière l’interface. Les contextes de bureau et les canevas 2D conservent leurs options. Aucune modification du moteur compilé n’est nécessaire.

`work/browser-tests/mobile-render-e2e.mjs` vérifie le contenu réel des pixels après présentation dans Chromium et WebKit, avec une source visible et hors écran. `one-on-one-e2e.mjs` lance la carte originale « 1 on 1 » dans Chromium, vérifie que la carte contient des pixels visibles en portrait et paysage, puis déplace le héros. Une partie native complète dans WebKit n’a pas pu être validée ici : son essai a échoué pendant la préparation du stockage avec une erreur transitoire, avant le démarrage du moteur. Le téléphone physique reste à confirmer.

Référence du comportement : [spécification WebGL — tampon après présentation](https://registry.khronos.org/webgl/specs/1.0/).

## Recrutement natif animé sur mobile (0.3.9)

Le panneau de choix ouvre désormais la vraie fenêtre `CRecruitmentWindow` de VCMI : décor, fond de faction, créatures animées, variantes, coûts et commandes du jeu. Des commandes tactiles ajoutent la saisie de quantité, un curseur, « Tout », « Recruter » et « Annuler », en portrait et paysage. Le moteur reste responsable des limites de stock, du prix et des places disponibles.

Les achats passent par le même chemin que la fenêtre habituelle et arrivent dans `town->getUpperArmy()` (garnison ou héros en garnison). L’ancien panneau ciblait le héros visiteur lorsqu’il existait, ce qui différait du comportement natif et pouvait rendre les recrues difficiles à retrouver. Le message mobile de confirmation attend désormais la modification de l’armée ; il ne se contente plus d’annoncer l’envoi d’une demande.

Le moteur a été recompilé avec `ninja -j32 html5` ; la construction publique utilise `outputs/vcmi-wasm-goonk-0.3.9-engine.tar.gz`. Le test `native-recruitment-e2e.mjs` vérifie un achat de deux créatures classiques et de deux Paingpaing : variation exacte de l’or, du stock et de la garnison, animation réelle sur plusieurs images, orientations, quantité nulle désactivée et annulation sans achat. Voir `outputs/native-recruitment-e2e.json` et `outputs/recruit-*.png`. Ces tests utilisent Chromium en format téléphone ; le téléphone physique reste à confirmer.

## Recrutement direct, thème Heroes III et rotation (0.3.10)

Le bouton « Recruter » ouvre immédiatement la fenêtre native animée du premier logement, sans panneau de noms intermédiaire. Une rangée défilante permet de choisir les autres créatures et la croix de l’en-tête ferme le recrutement. Les logements sans stock restent consultables ; l’achat reste limité par le moteur. Les commandes réutilisent le moteur 0.3.9.

L’interface tactile et le menu utilisent désormais les textures `DIBOXBCK.PCX` et le cadre `TPRCRT.PCX` extraits des données Heroes III du propriétaire : `web/h3-theme/`, régénérables avec `work/browser-tests/extract-h3-theme.mjs`. Les boutons sont rectangulaires, à bordure dorée et fond brun/rouge, avec une police à empattements. Les commandes du dialogue natif conservent leurs graphismes et animations du jeu.

À l’ouverture/fermeture d’un panneau, lors d’une rotation, d’un changement de viewport ou de la perte de focus, les captures de pointeur et les gestes en attente sont libérés. Le fond devient inerte pendant un panneau ; sa croix a son propre gestionnaire et une cible de 48 px. La hauteur d’en-tête est mesurée, y compris la zone de sécurité, et le titre ne se réduit plus pour laisser le contenu déborder. La cause exacte sur l’iPhone du signalement n’a pas pu être observée physiquement.

`mobile-rotation-e2e.mjs` vérifie la fermeture après paysage → portrait et après interruption d’un pointeur maintenu, dans Chromium et WebKit. `native-recruitment-e2e.mjs` vérifie l’accès direct, les images animées, le changement de créature, l’achat et la croix après rotation dans une vraie partie.

## Combat tactile sans zoom répété et navigation (0.3.11)

Le combat affiche désormais le canevas natif complet (800 × 600), y compris la file d’initiative en haut. Le cadrage ne zoome plus à l’entrée, au changement d’unité ou au choix d’une cible. En portrait, le champ complet est suivi d’un panneau de commandes ; en paysage, ce panneau se place à droite. Les cartes d’unités affichent des extraits animés de la scène native et permettent de viser précisément un allié ou un adversaire avant confirmation. « Magie » donne accès aux sorts du héros et aux capacités de la créature.

Pour un déplacement, un toucher du terrain sélectionne le centre d’un hexagone ; une loupe et six grandes flèches ajustent la case sans agrandir ou déplacer le champ principal. Le moteur conserve la validation des déplacements et des attaques. Les commandes natives hors de la grille restent cliquables. Les anciens boutons de zoom et la mini-carte sont masqués pendant le combat, puisque le champ complet reste visible.

Sur la carte, « ◎ Héros » recentre directement sur le héros sélectionné et rétablit la vue normale. Le signe du déplacement envoyé au moteur est inversé : le décor suit désormais le doigt, au lieu de partir dans l’autre sens. Le test réel compare les pixels avant/après un glissement pour vérifier ce sens, puis recentre et démarre un combat.

Tests : `battle-ux-e2e.mjs` joue un combat Goonk réel, vérifie le cadrage, les centres de cases, le choix de cible, la loupe, les orientations et une attaque confirmée. `battle-layout-e2e.mjs` vérifie les pixels des bords supérieur et inférieur et les commandes de précision sous Chromium et WebKit. Les essais complets de moteur restent exécutés sous Chromium ; l’iPhone physique reste à confirmer. Les captures sont dans `outputs/battle-new-*.png`.

## Vue tactique mobile et sauvegarde périodique (0.4.0)

Le combat tactile s’ouvre sur un plateau adapté : votre armée en bas et l’adversaire en haut en portrait ; plateau à gauche et commandes à droite en paysage, y compris les petits écrans. Les figurines restent droites. Chaque unité animée est extraite séparément par le moteur dans un atlas transparent, sans découper ses voisins dans la scène. Leur taille est limitée à la case. Les cases accessibles et les obstacles viennent du moteur ; toucher une case ou une cible prépare l’action, puis « Confirmer » l’exécute. Le bouton « Classique » retrouve la scène native complète. Les zones de sécurité latérales sont respectées en paysage.

La vue tactique conserve les poses animées natives des créatures et les règles du combat. Elle simplifie le décor et place les unités sur leurs cases logiques ; les déplacements continus, projectiles et effets globaux de sorts restent visibles dans la vue classique.

Une sauvegarde silencieuse `Goonk-auto` est demandée toutes les 10 secondes pendant votre tour sur la carte ou dans une ville, avec une seule écriture à la fois. Son statut confirme la persistance locale effective. Le moteur ne sait pas reprendre un combat en cours : la sauvegarde y est différée, puis relancée dès le retour sur la carte. Le premier état jouable est également sauvegardé. Les noms de fichiers sélectionnés dans le chargement mobile sont désormais résolus depuis leur chemin natif, ce qui permet de reprendre cette sauvegarde après rechargement.

Validation : moteur WebAssembly recompilé avec `ninja -j32 html5`, archive `outputs/vcmi-wasm-goonk-0.4.0-engine.tar.gz`, 33 tests automatiques. `tactical-e2e.mjs` termine un vrai combat Goonk, observe plusieurs images animées distinctes et deux écritures espacées d’environ 10 secondes, vérifie le report pendant le combat, puis recharge le point de contrôle après la victoire avec les mêmes points de déplacement. `tactical-layout-e2e.mjs` vérifie les cibles tactiles, les limites de l’écran et les changements d’orientation sous Chromium et WebKit ; `battle-layout-e2e.mjs` vérifie le cadrage classique. Le moteur complet a été testé sous Chromium ; aucun essai sur iPhone physique n’est revendiqué.

## Ville panoramique et commandes Heroes III (0.4.1)

La ville occupe maintenant la zone de jeu disponible, avec un panorama que l’on fait glisser au doigt, sans déformer son dessin. « Vue entière » permet de retrouver le château complet ; l’aperçu affiche la partie visible et permet d’atteindre directement une autre zone. Les clics sont reconvertis dans les coordonnées du moteur. En paysage, la ville reste accompagnée d’une barre d’actions latérale ; la rangée des logements reste visible dans les deux orientations.

Le grand panneau qui répétait le nom et les actions de la ville est remplacé par une bande de recrues défilante. Chaque logement montre sa créature et son stock et ouvre le recrutement natif animé. Les quatre commandes restent Construire, Recruter, Armées et Carte. Les emojis sont remplacés par les icônes de l’hôtel de ville, du fort, des armées et de validation extraites des données originales. Les boutons utilisent les contours et textures normaux/enfoncés des boutons Heroes III, adaptés à des cibles tactiles d’au moins 44 px. L’extraction reproductible est dans `work/browser-tests/extract-h3-controls.mjs` ; l’atlas CPRSMALL restitue les portraits des créatures classiques qui manquaient dans le panneau mobile.

Validation : 34 tests automatiques, essais de panorama, de construction et d’accès au recrutement dans le vrai moteur, achats de recrues avec vérification de l’or et de la garnison, fermeture après rotation. `town-layout-e2e.mjs` vérifie l’espace occupé, les coordonnées des clics et les commandes à 390 × 844, 844 × 390 et 568 × 320 sous Chromium et WebKit. Les captures réelles et rapports sont dans `outputs/town-*`. L’essai sur iPhone physique reste à effectuer.

## Retour au vrai combat Heroes III sur mobile (0.4.2)

Le plateau abstrait de la version 0.4.0 est retiré. Le combat affiche directement la scène originale du moteur : terrain, obstacles, héros, créatures à leur taille native relative, déplacements, attaques, projectiles et effets de sorts. Les unités ne sont plus replacées dans des cases reconstruites. Le cadre des commandes de bureau en bas est remplacé par les actions tactiles ; la perspective du champ reste celle de Heroes III.

En portrait, une caméra rapprochée utilise la hauteur disponible et suit l’unité active ou la cible choisie dans la liste. Une partie du champ est alors hors écran : le glissement, l’aperçu cliquable et « Vue entière » donnent accès aux deux armées. En paysage, le champ complet est affiché par défaut ; « Rapprocher » reste disponible. Les changements de cadrage conservent les proportions des images et les clics sont reconvertis en coordonnées natives. Un grand portrait animé montre l’unité active ou la cible ; choisir une case vide garde le portrait de l’unité active.

Les réglages mobiles masquent par défaut la grille permanente, les plages de déplacement du moteur, les grandes fiches de héros et la file d’initiative VCMI. Les cases accessibles ne sont indiquées que lorsqu’on prépare un déplacement. Les réglages du combat restent accessibles dans « Magie » → « Options du combat », ainsi que les commandes natives de fuite et de reddition. Les préférences de son et les autres réglages sont conservés.

Le test avec les créatures classiques a révélé une inversion rouge/bleu dans l’atlas des portraits : les blitters DEF utilisent la disposition ARGB du moteur. Les portraits sont désormais dessinés en ARGB puis convertis en RGBA uniquement avant l’envoi au navigateur. Le moteur a été recompilé avec `ninja -j32 html5` et l’archive publiée est `outputs/vcmi-wasm-goonk-0.4.2-engine.tar.gz`.

Validation : 32 tests automatiques ; `native-battle-layout-e2e.mjs` contrôle les proportions, les limites d’écran, les clics et les grands portraits sous Chromium et WebKit à trois tailles de téléphone. `native-battle-e2e.mjs` observe plusieurs images animées, termine un combat Goonk réel et recharge la sauvegarde après la victoire. `native-classic-battle-e2e.mjs` vérifie une Harpie classique, ses couleurs et un déplacement réel ; seule la carte en mémoire de ce navigateur de test reçoit cette armée, la carte publiée reste intacte. Ces scripts remplacent les anciens essais de plateau abstrait et de cadrage classique. Captures et rapports : `outputs/native-battle-*` et `outputs/native-classic-*`. Le moteur complet a été testé sous Chromium, sans prétendre à un essai sur iPhone physique.

## Bouton de vue et grille de combat (0.4.3)

Le libellé du bouton de cadrage n’est plus réécrit pendant chaque image du combat. Le bouton a son propre gestionnaire d’appui : activation au relâchement, capture de pointeur et dédoublonnage du clic de compatibilité ; clavier et technologies d’assistance gardent leur accès. Son en-tête passe explicitement devant la scène. Une cible préparée est conservée lors du passage entre vue entière et rapprochée.

La grille est désormais visible en permanence par-dessus le terrain natif : contours fins et transparents, sans tuiles opaques. Elle reprend les centres et la géométrie des hexagones du moteur ; les lignes proches des créatures sont omises pour préserver leur dessin. Les cases accessibles restent mises en évidence lorsqu’on prépare un déplacement. Quand aucun stack actif n’est encore publié à l’ouverture du combat, la caméra cherche une créature amie plutôt que de rester au centre d’un terrain vide.

Validation : 36 tests automatiques, appui maintenu pendant 220 ms et stabilité du libellé pendant le rendu continu sous Chromium et WebKit, vérification des coordonnées en vue entière et des commandes en portrait/paysage. Le test dans le vrai moteur vérifie le passage à la vue entière, le retour au cadrage rapproché et un déplacement de Harpie. Captures : `outputs/combat-grid-whole.png` et `outputs/native-classic-*.png`. Les vérifications navigateur ne remplacent pas un essai sur iPhone physique.

## Placement tactique et magie (0.4.4)

La barre mobile distingue maintenant la phase de placement du combat normal. Pendant le placement, elle propose « Combattre », « Placer », « Troupes » et « Suivante ». « Combattre » termine la phase via le mécanisme natif VCMI. La magie, l’attente et la défense restent indisponibles jusqu’au premier tour de combat ; le moteur vérifie lui aussi cette règle avant d’émettre une action. La transition attend l’état effectif du serveur pour éviter qu’une action arrive avant la fin du placement. Le saut de l’introduction ne termine pas le placement. Les boutons mobiles conservent leurs éléments lorsque leurs états changent, pour préserver les appuis pendant les mises à jour du combat.

Le panneau explique « Placement des troupes » plutôt que d’afficher un faux tour adverse. Le menu de magie indique le mana, la présence du grimoire et la disponibilité réelle du héros ou du pouvoir de la créature. Un héros sans grimoire reçoit une explication et son bouton de sort reste désactivé. Les autres réglages du combat restent accessibles depuis ce menu pendant le combat normal.

Le moteur WebAssembly a été recompilé avec `ninja -j32 html5` ; le site utilise `outputs/vcmi-wasm-goonk-0.4.4-engine.tar.gz`. Validation : 39 tests automatiques et contrôles d’interface sous Chromium/WebKit. Le test `tactics-magic-e2e.mjs` donne Tactique expert et un grimoire au héros uniquement dans la carte en mémoire de son navigateur, vérifie le blocage des commandes incompatibles, le changement et le repositionnement d’une troupe, la fin du placement puis un vrai sort avec baisse du mana et des effectifs ennemis, sans erreur serveur. La carte publiée n’est pas modifiée par ce test. Captures et rapport : `outputs/tactics-*`.

## Goonks XL, retraite et sons (0.4.5)

La commande « Retraite » est directement visible à côté de Déplacer et Magie, en portrait comme en paysage. Elle utilise le raccourci natif et sa confirmation, avec les règles du moteur (tour actif et fuite autorisée). Elle reste bloquée pendant le placement tactique et les animations. Annuler la confirmation conserve le combat ; la valider mène au résultat puis à la carte.

La carte « Goonks », dans `maps/001-Goonks.vmap`, mesure 144 × 144 cases : rouge humain uniquement, bleu ordinateur uniquement, difficulté normale. Elle est présélectionnée pour une nouvelle aventure mobile, avec la faction Goonk. Le sélecteur Château permet de changer de faction avant le lancement ; les deux villes de départ sont des villes aléatoires liées à leur propriétaire, donc leur apparence et leurs logements suivent réellement la faction choisie. Les villes commencent avec un fort et leurs bâtiments de départ, puis se développent normalement. La carte comporte six villes neutres, quatorze mines, des gardes Goonks, des ressources, des bois et des rochers. Les dotations des deux côtés sont identiques et les objectifs disposent d’une approche accessible. Le générateur reproductible est `python3 scripts/build-goonks-map.py`. Les scripts de publication incluent désormais toutes les cartes `.vmap` de `maps/`.

Sept bruitages ElevenLabs Sound Effects v2 sont intégrés au moteur audio natif : nez, lance, flèche électrique, pet de Bubu (premier audio proposé), vomi, caillou et feu. Les évolutions utilisent les mêmes effets adaptés à leur type d’attaque. Les WAV mono PCM 22 050 Hz durent moins de 1,3 seconde ; les fichiers et leur provenance sont dans `mod/goonk/Content/Sounds/goonk/` et `mod/goonk/sound-effects.json`. Les boutons couper/rétablir le son fonctionnent avec ces effets. Le générateur de créatures conserve ces associations et copie les sons.

Validation : 44 tests automatiques, compilation WebAssembly `ninja -j32 html5`, vérification du site, démarrage réel XL et accès au recrutement Goonk, démarrage avec la faction Castle et recrutement Pikeman, passage réel au jour 2 après le tour IA, annulation de retraite après rotation puis retraite complète. Un autre test effectue un vrai tir de Bubu, vérifie le chargement du WAV et le mute/unmute sans erreur audio. Les contrôles Chromium/WebKit couvrent le bouton Retraite en 390 × 844, 844 × 390 et 568 × 320. Les tests ne constituent pas une partie XL entière terminée ni un essai sur iPhone physique. Rapports : `outputs/goonks-xl-e2e.json`, `outputs/goonk-sound-e2e.json`.

## Identifier et libérer le stockage (0.4.6)

Le menu affiche le nom Heroes Goonk et une rubrique « Stockage du jeu ». Elle montre un encadré HEROES GOONK, le domaine de la page à rechercher dans les données des sites du navigateur, la taille des fichiers du jeu et celle des sauvegardes. Les fichiers sont dans le stockage privé du navigateur pour ce site, pas dans un dossier Téléchargements ; le chemin Linux du moteur est un chemin virtuel et n’est pas présenté comme un dossier réel du téléphone. Les indications couvrent Safari iPhone/iPad, Chrome Android, Chrome/Edge PC et Safari Mac, avec des liens d’aide Apple/Google. Effacer toutes les données du site dans le navigateur efface aussi ses sauvegardes ; le menu l’indique.

La page indépendante `storage.html`, accessible avec « Quitter le jeu et gérer le stockage », propose de supprimer les fichiers Data/Maps/Mp3/Mods avec confirmation, en conservant Saves, les réglages et les autres données. Elle ne lance pas le moteur ni le téléchargement, et invalide uniquement l’index des fichiers installés pour les retélécharger à la prochaine ouverture du jeu. Un verrou partagé pendant une session de jeu et exclusif pendant le nettoyage bloque la suppression si un autre onglet compatible joue encore. Le bouton de sortie vers la gestion est bloqué en combat ou dans une fenêtre du jeu. Les pages de jeu restaurées depuis le cache de navigation se rechargent pour remonter correctement les fichiers. Si l’API de stockage ou les verrous sont indisponibles, la page explique de passer par les réglages du navigateur. Netlify et GitHub Pages ont des stockages séparés.

Validation : 49 tests automatiques ; nettoyage réel de six fichiers factices de moins de 100 octets dans un profil Chromium neuf et isolé, avec vérification préalable du stockage vide, annulation, refus si un autre onglet est actif, conservation octet pour octet d’une sauvegarde et des réglages, conservation du choix du son. WebKit en contexte privé refuse l’OPFS dans cet environnement : le scénario vérifie alors l’identification visible, les instructions et la suppression désactivée, sans prétendre avoir testé un nettoyage Safari/iPhone réel. Le test avec le vrai moteur vérifie aussi le démarrage d’une partie 1 contre 1, le rendu portrait/paysage et le déplacement du héros. Rapports : `outputs/storage-e2e.json` et `outputs/one-on-one-e2e.json`.

## Commandes de carte directement accessibles (0.4.7)

La carte mobile affiche désormais six commandes sans menu Plus : Marcher, Héros, Villes, Armée, Sauvegarder et Terminer le tour. Le recentrage sur le héros reste directement accessible en haut de la carte. En portrait, les commandes occupent deux rangées de trois ; en paysage mobile, elles occupent trois rangées de deux dans une barre latérale adaptée. Aucun défilement de cette barre n’est nécessaire sur les formats vérifiés. Les notifications se placent au-dessus ou à côté des commandes selon l’orientation.

Terminer le tour ouvre sa confirmation depuis la carte ; Annuler ne transmet aucune commande, et Oui, terminer laisse jouer l’ordinateur. La confirmation vérifie encore que le joueur a la main, même si l’état du jeu a changé pendant l’affichage. Sauvegarder et Armée sont également accessibles en un appui, avec désactivation selon l’état de la partie. La sauvegarde utilise la fenêtre de confirmation native du moteur.

Validation : 49 tests automatiques, contrôles Chromium/WebKit des six cibles tactiles en 320 × 568, 390 × 844, 844 × 390 et 568 × 320 ; accès Armée, sauvegarde, recentrage, confirmation/annulation et refus d’une confirmation devenue périmée. Le test dans le vrai moteur démarre Goonks, ouvre l’armée, enregistre une sauvegarde, conserve le jour après annulation, puis passe réellement du jour 1 au jour 2 après confirmation et tour IA. Rapports : `outputs/map-actions-layout-e2e.json` et `outputs/map-actions-native-e2e.json`.

## Ville Goonk illustrée en portrait (0.4.8)

En portrait mobile, la ville Goonk utilise une illustration verticale originale et des bâtiments indépendants répartis sur ses terrasses. Le décor couvre toute la scène sans bande vide et les bâtiments restent entièrement visibles. Seuls les bâtiments réellement construits sont affichés ; les améliorations remplacent leur variante de base au même emplacement. Les logements conservent leurs couleurs et leur aspect d’origine. Les zones tactiles mesurent au moins 44 pixels ; le survol ou le focus montre un contour et le nom du bâtiment. Les éléments tactiles sont conservés pendant les mises à jour pour préserver les appuis.

Chaque bâtiment appelle directement `CCastleBuildings::buildingClicked` via la commande mobile 39, après validation native du propriétaire, du tour et de l’existence de la construction. Les fenêtres du moteur (recrutement animé, hôtel de ville, etc.) restent les vraies fenêtres de VCMI. La façade mobile ne construit et ne recrute rien à la place du moteur. « Vue classique » permet de revoir le panorama ; « Vue portrait » rétablit l’illustration. La rotation vers le paysage conserve la vue native, puis le retour en portrait rétablit la composition verticale. Les autres factions conservent leur vue native.

Le nouveau décor est `web/town/portrait-v2.webp` (environ 556 Ko), créé avec l’outil image_gen intégré puis optimisé pour le téléchargement. Son prompt est dans `web/town/portrait-v2.prompt.txt`. Le paysage natif existant et les illustrations des autres factions restent inchangés. Le moteur utilise l’archive recompilée `outputs/vcmi-wasm-goonk-0.4.8-engine.tar.gz`.

Validation : 52 tests automatiques ; compilation `ninja -j32 html5` ; ville complète et cibles tactiles sous Chromium/WebKit en 320 × 568, 390 × 844 et 430 × 932, coins de la scène effectivement peints, contours, appui maintenu pendant les mises à jour, aller-retour classique et rotation. Le vrai moteur vérifie le recrutement Paingpaing depuis le bâtiment, l’ouverture de l’hôtel de ville, le refus d’une construction inexistante, la construction du logement de niveau 2 et son apparition dans le décor, le changement d’orientation. Le scénario de ville classique vérifie aussi le défilement, le recrutement et la fermeture après rotation. Aucun essai sur iPhone physique n’est revendiqué. Rapports : `outputs/town-portrait-native-e2e.json`, `outputs/town-portrait-layout-e2e.json`, `outputs/town-e2e.json`.

## Ressources illustrées (0.4.9)

L’en-tête mobile affiche les sept icônes originales Heroes III et leurs quantités : bois, mercure, minerai, soufre, cristaux, gemmes et or, dans l’ordre du moteur. En portrait, elles occupent une rangée compacte sous le nom ; en paysage elles partagent la première rangée. Les points de déplacement du héros restent séparés. Le combat conserve son en-tête consacré à l’unité active. Les nombres utilisent un format français compact (20k, 19,3k, 1M) sans arrondir le budget disponible à la hausse. Le nombre exact reste dans le libellé accessible et l’infobulle. Seule la présentation est abrégée : les achats et calculs du moteur utilisent toujours les valeurs exactes.

Les images proviennent de SMALRES.DEF, extrait avec `node work/browser-tests/extract-h3-resources.mjs`. Les nœuds des icônes restent en place lors des mises à jour des quantités. Les vues portrait Goonk se basent sur l’orientation de l’écran, afin de rester accessibles lorsque l’en-tête réduit la hauteur disponible.

Validation : 54 tests automatiques ; affichage et chargement des sept icônes, valeurs extrêmes, formats k/M, absence de débordement et mise à jour sans remplacement des images sous Chromium/WebKit en 320 × 568, 390 × 844, 430 × 932, 568 × 320 et 844 × 390. La ville Goonk complète est également contrôlée avec la nouvelle barre. Le scénario dans le vrai moteur vérifie les icônes, une construction et la diminution du montant d’or affiché, ainsi que le recrutement et la rotation. Rapports : `outputs/resource-header-e2e.json`, `outputs/town-portrait-native-e2e.json`.

## Château Goonk Retina sur la carte (0.4.10)

La vue mobile reçoit désormais un véritable framebuffer 1600 × 1200 pour 800 × 600 coordonnées logiques. Le château dispose d’une texture `Content/Sprites2x/goonk/map-town-v2.png` de 384 × 320 pixels, produite directement depuis l’illustration originale de 1536 × 1024, avec le même ancrage et la même emprise que la version 192 × 160. Les détails ne sont donc plus limités au petit sprite agrandi. Le moteur conserve la composition des cases : héros, drapeaux, obstacles et brouillard restent dans leur ordre normal. Le panoramique de ville et les autres illustrations ne sont pas remplacés.

Les textures existantes utilisent un agrandissement simple sur mobile pour éviter le coût du filtre xBRZ ; les textures HD sont chargées directement. Les couches optionnelles absentes (ombre/couleur du joueur) des PNG sans palette ne sont plus générées à partir de leur image entière, ce qui évite de teinter tout le château en rouge. Les préférences vidéo enregistrées ne sont pas réécrites. Le téléchargement supplémentaire du château est d’environ 205 Ko et utilise le cache habituel.

Génération : `node work/browser-tests/build-map-castle-hd.mjs` (également appelée lors de la reconstruction du mod). Moteur recompilé avec `ninja -j32 html5`, archive `outputs/vcmi-wasm-goonk-0.4.10-engine.tar.gz`. Le scénario `map-castle-hd-e2e.mjs` vérifie dans le vrai moteur le framebuffer Retina, les couleurs des toits, le zoom, les deux orientations et le recrutement natif. Rapport : `outputs/map-castle-hd-e2e.json`. Les 54 tests automatiques passent ; les scénarios natifs de déplacement et de combat classique passent également, ainsi que les contrôles de cadrage et de commandes sous Chromium/WebKit. Les essais navigateur ne constituent pas un essai sur iPhone physique.

## Bâtiments HD et fermeture tactile de la taverne (0.4.11)

Les bâtiments Goonks, leurs améliorations, les contours et les cartes de construction disposent de textures à résolution double dans `Content/Sprites2x/goonk`. Elles sont produites depuis l’atlas original, avec les mêmes dimensions logiques, ancrages et emplacements. Le panorama natif utilise aussi le décor original en 1600 × 748. La vue portrait et les cartes mobiles préfèrent ces ressources HD, avec repli sur les textures standard si une ressource HD n’existe pas. La construction progressive et les couleurs des logements restent celles du mod.

La taverne expose au mobile la position réelle de son bouton d’annulation. Sa cible tactile est agrandie à au moins 44 × 44 pixels et suit le cadrage, le zoom et les changements d’orientation. Une croix de fermeture reste accessible dans l’en-tête. Ces deux commandes, ainsi que Retour dans la taverne, utilisent une annulation native dédiée qui ne peut pas valider une action ou fermer la ville située derrière ; les commandes retardées après fermeture sont ignorées. Le cadre d’origine Heroes III est conservé. L’appui précis sur le bouton d’origine fonctionnait dans l’essai initial sur navigateur ; le nouveau chemin évite de dépendre d’une petite cible et du routage des gestes sur le canvas.

Génération : `node work/browser-tests/build-town-hd.mjs`, également appelée lors de la reconstruction du mod. Compilation `ninja -j32 html5`, archive `outputs/vcmi-wasm-goonk-0.4.11-engine.tar.gz`. Les 56 tests automatiques passent. Dans le vrai moteur, `town-hd-native-e2e.mjs` vérifie les bâtiments et cartes HD, le recrutement, la fermeture en touchant le bord agrandi du bouton en trois tailles d’écran, la rotation et l’appui maintenu, puis le refus d’une annulation périmée. Les scénarios Chromium/WebKit contrôlent les bâtiments réellement dessinés en HD, les contours et les zones tactiles de fermeture en portrait/paysage. Rapports : `outputs/town-hd-native-e2e.json`, `outputs/tavern-touch-layout-e2e.json`, `outputs/town-portrait-layout-e2e.json`. Aucun essai sur iPhone physique n’est revendiqué.

## Carte mobile après rotation (0.4.12)

Le moteur tactile conserve sa source Retina 1600 × 1200 pendant les rotations : le navigateur recadre uniquement la vue mobile. Les notifications DOM de redimensionnement et les événements SDL de taille/restauration ne reconstruisent plus les textures du moteur mobile. Les redimensionnements réellement nécessaires sur les autres présentations restent possibles ; une demande aux dimensions déjà courantes devient une opération sans effet.

Les notifications de rotation, de barre d’adresse et de hauteur d’en-tête sont regroupées avant de traiter la géométrie finale. Les notifications tardives aux dimensions identiques n’annulent plus un nouvel appui sur la carte. Les échantillons de glissement sont additionnés en coordonnées logiques et envoyés au plus une fois par image ; les échantillons non envoyés sont annulés lors d’une réinitialisation de geste.

Validation : 58 tests automatiques et compilation `ninja -j32 html5`. Le scénario natif `map-rotation-native-e2e.mjs` effectue huit aller-retours portrait/paysage, dont quatre pendant un glissement, vérifie que la rotation ne déplace pas le héros, sollicite 120 notifications de redimensionnement, ouvre et referme réellement la ville, puis choisit un trajet au toucher et déplace réellement le héros en portrait. La mémoire WebAssembly reste à 512 Mo dans ce scénario et la source reste 1600 × 1200. Le scénario Chromium/WebKit vérifie que le rendu continue, que les notifications tardives ne mangent pas un appui et que Marcher reste accessible. Rapports : `outputs/map-rotation-native-e2e.json`, `outputs/map-rotation-layout-e2e.json`. Le moteur utilise `outputs/vcmi-wasm-goonk-0.4.12-engine.tar.gz`. Ces contrôles navigateur ne constituent pas un essai sur iPhone physique.

## Reprise du son sur mobile (0.4.13)

Le navigateur peut suspendre ou interrompre son AudioContext après une interruption ou un changement d’orientation alors que les volumes du moteur restent positifs. `web/audio-recovery.mjs` reprend le contexte SDL existant depuis les gestes de l’utilisateur et au retour au premier plan ; il ne crée pas de deuxième circuit audio. Les écouteurs restent actifs après la première interaction. Une ancienne demande de reprise qui attend l’autorisation de lecture ne bloque pas les essais suivants au toucher. Le choix « son coupé » reste prioritaire.

Le menu Son indique l’état du circuit audio et propose « Rétablir le son », avec le bruit de bouton natif comme confirmation lorsque les effets sont actifs. Réactiver un moteur silencieux alors que ses deux volumes sont nuls restaure les valeurs disponibles ; si elles sont toutes deux nulles, la demande explicite rétablit 75 %. Les volumes déjà actifs et les réglages séparés musique/effets sont conservés. Les boutons restent les mêmes éléments pendant les mises à jour, et les anciens états du moteur ne renversent plus une demande muet/réactivation encore en attente de confirmation.

Validation : 63 tests automatiques, compilation `ninja -j32 html5`, archive `outputs/vcmi-wasm-goonk-0.4.13-engine.tar.gz`. Le test natif suspend volontairement l’audio, effectue un aller-retour d’orientation et vérifie sa reprise au toucher, puis mesure un signal sonore réel dans le circuit SDL. Il contrôle également la restauration depuis deux volumes initialement nuls, la conservation du même contexte audio, le mode muet et sa désactivation. Les contrôles Chromium/WebKit utilisent un vrai AudioContext pour la reprise au geste, les réponses natives tardives simulées, la stabilité des boutons et la préférence muet mémorisée. Rapports : `outputs/audio-native-e2e.json`, `outputs/audio-menu-layout-e2e.json`. La mesure du signal logiciel ne constitue pas une écoute sur iPhone physique.

### Reprise après retour dans l’application (0.4.14)

Un simple retour au premier plan conserve le moteur et la partie en mémoire. Le retour depuis le cache de navigation ne recharge plus systématiquement la page ; le verrou de stockage est repris. Une suppression ou modification des données du jeu pendant cette absence exige encore un rechargement.

Après un vrai redémarrage de la page, la sauvegarde locale compatible la plus récente est sélectionnée puis chargée automatiquement, avec un indicateur de progression et sans double commande de démarrage. Une sauvegarde vide ou dont le moteur ne peut pas lire l’en-tête est ignorée. Le bouton « Choisir une autre partie » permet de reprendre la main avant le lancement du chargement.

La sauvegarde périodique reste à 10 secondes ; un dernier enregistrement est aussi demandé au passage en arrière-plan si l’état du moteur le permet. Le navigateur peut suspendre ce dernier enregistrement : seule une sauvegarde dont la persistance est confirmée peut être reprise. Les combats en cours ne sont pas enregistrables et les sauvegardes restent propres au domaine du site.

### Audio et animations des Goonks (0.4.15)

La réactivation du son et « Rétablir le son » reconnectent la sortie SDL et remplacent un processeur audio bloqué, en conservant le même AudioContext et le callback du mixeur. Une confirmation sonore est jouée après réactivation. L’Audio Session est réglée sur `playback` lorsque la plateforme le permet ; les navigateurs sans cette API restent compatibles et le choix muet est préservé. Un signal du véritable moteur a été mesuré après une déconnexion volontaire sous Chrome ; le remplacement du processeur et les gestes sont aussi vérifiés sous WebKit. Ces essais ne remplacent pas une écoute sur un iPhone physique.

Les fonds natifs des créatures mesurent désormais 100×120 et 100×130 pixels, avec des sources 2×. Les contours de lignes et de colonnes des planches sont détectés dans leurs espaces transparents pour éviter de couper un personnage ou de récupérer son voisin. Les quatorze unités disposent de douze poses de marche et de dix à douze poses d’attaque distinctes ; les cellules montrant uniquement un projectile sont remplacées par une pose corporelle, car le moteur dessine déjà le projectile. Les cycles d’attente utilisent une respiration progressive. La vitesse d’attente en combat passe de 2,4 à 30 images/s ; les aperçus Goonks avancent toutes les 33 ms. Le rendu mobile suit désormais requestAnimationFrame au lieu d’une limite à 25 images/s. Il ne s’agit pas d’une promesse de 60 poses distinctes par seconde sur tous les appareils.

Les quatre planches originales ont été créées avec l’outil intégré `image_gen` et sont conservées dans `outputs/goonk-art/*-v3.png`. Les prompts sont dans `outputs/goonk-art/animation-v3-prompts.json`. `work/browser-tests/build-goonk-poses.mjs` réalise leur découpage reproductible en animations natives, sans interpolation entre deux silhouettes différentes.

### Transferts d’armées sans fermer le panneau (0.4.16)

Le panneau « Organiser les armées » reste ouvert après un déplacement, un regroupement ou une séparation de troupe. Les cases sont actualisées après confirmation du moteur, en conservant le défilement et le focus sur la destination. Les commandes de transfert sont temporairement désactivées pendant cette confirmation pour éviter une deuxième action sur des quantités périmées. Les sauvegardes seules ne reconstruisent pas le panneau et leur notification n’intercepte plus les touches. La croix permet toujours de fermer volontairement le panneau.

### Un seul bouton Son (0.4.17)

Dans le menu, l’onglet général s’appelle « Réglages ». Il contient un unique interrupteur « Son activé / Son coupé », avec un état accessible et mémorisé. La commande « Rétablir le son » est supprimée : sa réparation de la sortie audio est exécutée automatiquement lors de la réactivation. Le contrôle attend la confirmation du moteur avant d’accepter une nouvelle action.

### Vue d’ensemble de la carte d’aventure (0.4.18)

La mini-carte native est visible dans la vue mobile de la carte d’aventure, en portrait et en paysage. Elle représente le monde complet au niveau actuellement affiché, avec les terrains explorés, les couleurs du joueur et le brouillard de guerre d’origine. Un cadre doré indique la portion réellement visible après le recadrage ou le zoom mobile. Les cartes rectangulaires gardent leurs proportions.

Toucher la mini-carte recentre la caméra via le véritable composant natif ; cette action ne crée pas de trajet et ne dépense aucun point de déplacement du héros. Les flèches du clavier fonctionnent aussi lorsque la mini-carte a le focus. Les boutons de zoom et de recentrage restent séparés de cet aperçu, y compris sur un écran de 320 pixels de large. La compilation WebAssembly, 78 tests unitaires et un scénario natif XL en 390×844, 844×390 et 320×568 ont été vérifiés.

### Toucher le château et cohérence des images locales (0.4.19)

En vue mobile, toucher les murs ou le toit de son château ouvre sa ville sans déplacer le héros. Un appui long prépare un trajet vers l’entrée ; « Marcher » confirme le déplacement. Des touchers répétés sur un trajet ne font plus partir le héros automatiquement. Une commande de carte retardée est ignorée si une fenêtre de ville s’est ouverte entre-temps.

Le serveur de développement synchronise les sources des mods au démarrage. Les anciens aperçus locaux pouvaient conserver les animations précédant la correction des morceaux d’autres personnages. Les 861 images référencées par les quatorze animations Goonks ont été contrôlées et un combat natif a été lancé avec les données actuelles. Une partie déjà ouverte garde ses images en mémoire : il faut recharger sa page pour charger la version mise à jour, sans supprimer ses sauvegardes.

La compilation WebAssembly et les 78 tests unitaires de la version ont été vérifiés, ainsi que l’ouverture de la ville sur 390×844, 844×390 et 320×568 (après déplacement de la carte lorsque ses commandes couvrent le château), la préparation du trajet sans dépense de points, puis l’arrivée du héros après confirmation.

## Évolutions TUM pour VCMI

`mod/third-upgrades/` contient **Wrath of the Creators 1.1.12**, avec les évolutions des neuf villes, les nouveaux bâtiments, les unités neutres et le sous-mod de compatibilité WoG. Il est chargé avec WoG et ses créatures de niveau 8 dans les versions locale et publiée. Les correctifs HotA et Tides of War restent désactivés en l’absence de ces extensions.

`mod/tum-era/` ajoute **Blood Dragon → Red Bones Dragon**, avec l’animation de combat, l’animation de carte et les deux portraits originaux extraits de TUM Full 3.5.0. Ses statistiques viennent de `Crtraits.txt` : 400 PV, vitesse 18, attaque 30, défense 27, dégâts 40–75, coût 6 000 or et 3 mercure. Il dispose des capacités natives du Blood Dragon WoG, de 50 PV de régénération et de l’absence de riposte. Le quatrième logement de Necropolis permet le recrutement et l’amélioration ; il réutilise le visuel et l’icône du Dragon Vault avancé. Sur mobile, **Construire → Plan complet et évolutions TUM** donne accès à tous les niveaux du plan natif, avec zoom tactile. Son prix de construction (30 000 or, 10 bois, 10 minerai, 20 mercure) est un choix d’adaptation local.

Les trois sources sont disponibles dans les dépôts voisins `Third-Upgrade-Mod-Full`, `third-upgrades` et `tow-tum`. Le dernier est une variante autonome qui redéfinit les mêmes villes : il n’est pas chargé simultanément. Les révisions exactes, la provenance des ressources et les limites sont dans `TUM-UPSTREAM.json`. L’import initial peut être reproduit avec `node scripts/import-tum.mjs /chemin/vers/les/depots` après installation des dépendances de `work/browser-tests` ; le script refuse d’écraser une importation existante.

Cette intégration ne constitue pas un port complet de TUM 3.5 : les autres quatrièmes évolutions propres à ERA, les effets d’impact ERM et ses mécanismes Windows restent à adapter. Les capacités de peur, vieillissement et vol de vie suivent le comportement du port WoG VCMI. Commencer une nouvelle partie pour obtenir les nouvelles définitions ; les anciennes sauvegardes conservent leur liste de mods et leurs créatures.

Validation TUM : 81 tests passent sur l’instantané du commit ; construction et vérification du site réussies. Le scénario `work/browser-tests/tum-native-e2e.mjs` démarre une partie Necropolis, ouvre le plan natif et recrute un Red Bones Dragon dans la garnison. Il utilise le code de construction complète pour atteindre le quatrième logement : une progression normale sur plusieurs jours et toutes les capacités en combat restent à vérifier. Rapport : `outputs/tum-native-e2e.json`.

### Fragments dans les anciens sprites Goonks

Certaines anciennes images conservées après le remplacement des animations v3 contenaient encore des morceaux de la case voisine : par exemple `fire-royal-breathe-0.png` portait les bandes violettes au-dessus de la tête et un second personnage à droite. Le nettoyage s’applique maintenant aussi aux 539 images référencées par les animations antérieures ; 490 fichiers ont changé. Les couleurs sous les pixels entièrement transparents sont effacées également. La taille du canevas et la position du personnage restent inchangées. Le générateur applique ce nettoyage pour éviter une régression.

Un test vérifie la suppression des fragments et du RGB invisible sans déplacer la créature. Les 81 tests unitaires de la version passent. Un combat natif a aussi été joué avec les anciennes définitions d’animation et les formes évoluées pour vérifier directement ces références de compatibilité. Une page déjà ouverte conserve ses images : recharger la page applique les nouveaux fichiers sans effacer les sauvegardes.

### Repères immédiats et commandes d’équipe en haut (0.4.20)

La vue mobile montre immédiatement la troupe active avec un anneau doré au sol et une étiquette à côté d’elle. Les cases de destination autorisées sont mises en évidence et comptées sans toucher le terrain ni activer « Déplacer ». Le moteur fournit la portée : le placement tactique utilise ses emplacements autorisés, puis le combat utilise la portée réelle, avec les obstacles et les portes franchissables. Les cases occupées ne sont pas proposées comme destinations ; le dessin protège les corps des créatures. La caméra retrouve la nouvelle troupe lorsqu’on change d’unité ou que le premier tour commence, sans préparer un déplacement.

« Retraite » et « Autocombat » se trouvent dans les commandes d’équipe en haut, sur deux rangées en portrait et une rangée en paysage. Les actions du bas concernent la créature. L’autocombat est celui du moteur ; le bouton permet de reprendre la main pendant le mode animé, même lorsque l’IA contrôle les actions des troupes. Les demandes répétées d’activation sont idempotentes et les commandes manuelles sont désactivées pendant ce mode. Le réglage natif de résolution rapide est conservé. La retraite respecte les permissions du combat et conserve sa confirmation.

Vérifications : compilation `ninja -j32 html5`, 88 tests unitaires, combats natifs avec et sans placement, changement de troupe, premier tour, rotations et écrans de 390×844, 844×390 et 320×568. Le scénario vérifie l’affichage des cases et de l’anneau sans aucune interaction préalable avec le champ de bataille, la présence et la taille tactile des deux commandes en haut, l’annulation de la retraite, l’activation/arrêt de l’IA, puis une bataille menée jusqu’au résultat final en autocombat.

## Bridge ERA natif

Le développement du bridge est décrit dans `ERA-BRIDGE.md`. Il réutilise les données TUM et les services natifs VCMI ; la compatibilité complète avec ERA 3.5 reste explicitement incomplète et les opérations sans adaptateur vérifié sont rejetées. L’audit détaillé est dans `outputs/era-bridge-audit.json`.

### Combat portrait : terrain complet et vue rapprochée

En portrait, une vue stratégique affiche en permanence tout le champ de bataille natif. Toucher une zone y recentre la vue rapprochée du dessous sans préparer de déplacement ; toucher une troupe permet de l’examiner ou de préparer une cible. Le cadre pointillé situe le cadrage rapproché sur la carte entière. Les flèches du clavier déplacent aussi ce cadrage lorsque la vue stratégique a le focus.

La vue du dessous conserve les animations, sorts, projectiles et décors natifs, avec des hexagones d’au moins 44 pixels CSS de large. Toucher une case autorisée ou une cible prépare l’action ; la confirmation reste nécessaire. Une rotation conserve la cible choisie. Les commandes de la créature sont regroupées en bas et le panneau de détails est compact ; en paysage, la présentation native habituelle est conservée.

Validation : 124 tests unitaires sur la version isolée du changement, combat natif avec déplacement confirmé, choix de cible, ouverture/fermeture de la magie, orientations 390×844 et 844×390, petit écran 320×568, puis autocombat jusqu’au résultat et retour sur la carte. Les gestes et performances sur téléphone physique restent à confirmer.

### Cycles Goonks comparés aux animations Heroes III (0.4.21)

Les fichiers `H3sprite.lod` et `CRANIM.TXT` fournis ont servi à comparer neuf créatures : lancier, hallebardier, gnoll, ogre, orc, archer, cyclope, mage et beholder. `work/browser-tests/audit-native-animation.mjs` reproduit la mesure des groupes et des durées ; `h3-animation-reference.json` en conserve le résultat. Les dessins Goonks existants sont conservés.

Le groupe de réaction au survol/repos utilisait des images de marche, avec une fréquence de réaction supérieure à celle des unités natives. Il utilise maintenant des poses stationnaires. Les cycles de marche, attente, rotation, démarrage/arrêt, mêlée et tir sont affectés séparément. Le déplacement visuel de Bubu et Glouglou reprend le rythme plus lourd de l’ogre ; Picpique suit le lancier puis le hallebardier. Les attaques à distance suivent une préparation, une émission du projectile et une récupération distinctes : Bobope utilise les 17 temps du lancer du cyclope et son émission à la septième image. Certaines poses sont maintenues pour le rythme ; cela ne représente pas 17 nouveaux dessins. Les statistiques de vitesse tactique sont conservées.

Le raccourci qui imposait 33 ms à toutes les animations d’aperçu Goonks est supprimé : elles utilisent les 100 ms des autres créatures. Le générateur conserve ces profils lors d’une reconstruction. La cadence mesurée dans les aperçus natifs est de 100,3 ms pour Paingpaing, 100,1 ms pour Bobope et 100,5 ms pour le gnoll original. Le déplacement de Bobope a montré 14 images distinctes pendant ses différentes phases, puis un combat de tirs a été joué jusqu’au résultat. Compilation `ninja -j32 html5`, 125 tests et vérification du site statique réussis. Les services natifs ERA déjà présents sont conservés dans le nouveau moteur.

### Caméra de combat et repères d’action (0.4.23)

Dans la vue rapprochée, la caméra suit les positions animées transmises par le moteur pendant les déplacements. Les attaques et sorts cadrent leurs cibles réelles, y compris celles de l’adversaire et les alliés touchés. Le cadrage s’élargit progressivement pour plusieurs cibles. La carte complète indique l’attaquant, les cibles, les cases touchées des troupes et le trajet natif. Elle reste visible en portrait.

Explorer une zone suspend le suivi ; « Revenir à l’action » le reprend. Une nouvelle action native reprend aussi le suivi. Le livre des sorts et les dialogues de combat conservent le choix de vue ; une nouvelle bataille commence toujours en vue entière. Le réglage de réduction des animations supprime les transitions de caméra.

Le moteur est livré dans `outputs/vcmi-wasm-goonk-camera-follow-engine.tar.gz`. La compilation isolée utilise `ninja -j32 html5`. Vérifications : 137 tests unitaires, scénarios tactiles Chrome/WebKit, construction et vérification du site, puis bataille native avec sort de zone. Le téléphone physique reste à confirmer.

Les commandes du combat sont agrandies à 52–56 pixels de haut (48 pixels pour certaines commandes sur les plus petits écrans), espacées et protégées contre les clics de compatibilité retardés qui pourraient atteindre un bouton voisin après un changement de vue. Un glissement, un changement d’écran ou un toucher commencé sur une commande désactivée n’active pas une autre action.

La grille utilise les dimensions natives réelles des créatures et des cadavres. Les cases qui recouvriraient leur corps ne sont pas dessinées, et les repères tactiques au sol sont retirés pendant les animations et l’autocombat. Les scénarios `battle-accessibility-e2e.mjs` vérifient les boutons, la navigation au clavier, les rotations et l’absence de pixels de grille sur un corps, sous Chrome et WebKit.

La reprise après changement d’onglet évite également une attente bloquante sur le verrou de l’interface : les événements SDL de focus/visibilité sont différés si un worker détient ce verrou, puis traités dans l’ordre, par lots de 64 au maximum par image. Les callbacks ne reprennent pas ce verrou une seconde fois sur Emscripten. Le comportement des autres plateformes reste inchangé.

Le test natif `browser-event-queue.test.mjs` reproduit le cas où un worker attend le navigateur en conservant le verrou. `background-resume-e2e.mjs` simule perte de visibilité, suspension et reprise dans une vraie partie, y compris sur le résultat de combat ; il vérifie les nouveaux états du moteur et le retour à la carte avec Valider, sans rechargement. Une validation physique Safari/iPhone reste nécessaire.


## Mémoire mobile et données lues à la demande

Les données installées restent sur OPFS. Au démarrage, le moteur récupère des
snapshots `File` des ressources de plus de 4 Kio, puis ne lit que les blocs demandés
par VCMI. Le cache LRU commun est limité à 16 Mio, avec des blocs de 64 Kio :
les archives LOD/SND et les images ne sont plus toutes recopiées dans MEMFS.
Les petits fichiers de 4 Kio ou moins restent chargés pour éviter de multiplier
les lectures synchrones de minuscules métadonnées (environ 3,5 Mio au total).
La lecture native étant synchrone, les défauts de cache lisent de petits fragments
Blob locaux par XHR synchrone ; aucune requête réseau n'est faite pendant ces
lectures. Les URL temporaires sont révoquées immédiatement. Les sauvegardes et
les réglages restent inscriptibles ; modifier une ressource matérialise uniquement
ce fichier, sans rendre le reste du catalogue résident. La troncature ne charge
pas l'ancien contenu. La vérification de l'installation et le fonctionnement hors
ligne restent assurés par OPFS.

La présentation tactile utilise une source fixe de 800 × 600 et une échelle native
1, sans textures HD ni suréchantillonnage xBRZ dans le moteur. L'interface HTML
reste adaptée à la densité de l'écran. L'espace initial WebAssembly passe de
512 à 256 Mio et peut toujours croître par pas de 32 Mio. Cette réservation
n'est pas une mesure de la mémoire physique résidente du navigateur.

Le moteur est `outputs/vcmi-wasm-goonk-mobile-memory-engine.tar.gz`.
`engine-build.json` identifie le WASM publié par son SHA-256 ; la version native
`vcmiWebMemoryVersion()` vaut 1 et est contrôlée au démarrage et par `verify:web`.
Le cache des images exportées libère désormais ses surfaces via `SDL_FreeSurface`.
Les imports des modules et du worker OPFS portent la version du moteur pour
éviter de mélanger un ancien worker en cache avec une nouvelle version du jeu.

Après `npm run prepare:web && npm run build:web && npm run verify:web`, le scénario
`work/browser-tests/mobile-memory-e2e.mjs` peut cibler une version locale ou publiée
avec `GAME_URL`. Il vérifie trois constructions normales sur trois jours, une ville entièrement bâtie,
sept achats réels, vingt cycles de recrutement, trois tailles d'écran et le
rechargement de la sauvegarde. Il produit les mesures mémoire, les tâches longues,
un profil CPU et une capture dans `GOONK_REPORT_DIR`. `GOONK_CPU_THROTTLE=4`
ralentit le thread navigateur via CDP pour compléter la simulation mobile.
Ces essais ne remplacent pas une mesure sur un téléphone physique.


### Version 0.4.24 — mobile towns, armies and spellbook

English is the default; Settings provides an English/French selector. Native game text applies on the next opening. The native engine archive for this version is `outputs/vcmi-wasm-goonk-0.4.24-engine.tar.gz`, including the OPFS memory improvements described above.

Town shortcuts span the screen: Build, Recruitment Hall, Mage Guild and Marketplace. Native animated creature previews fill recruitment and inspection views; original and modded army portraits use the native icon atlas as a fallback. Recruit All asks for confirmation and respects available resources and army slots. Landscape towns and the optional dual combat view use the available screen area; the whole battlefield remains the default.

Combat uses one confirmation action for movement, melee, ranged attacks and spell targets. Magic opens the native spellbook through accessible spell rows, five school filters and previous/next pages. The bridge retains native validation. Game date/week information, equipment, direct access to a single owned town, campaigns and vertical custom-map settings are available. Rotation cancels unfinished taps rather than redirecting them to newly positioned buttons. Saving avoids hero movement, and its notification lasts at most 250 ms unless saving fails. Returning to a live tab retains the running game.

Validation: `ninja -j32 html5`, `npm test` (272 passed, 16 optional host checks skipped), `npm run verify:web`. `work/browser-tests/mobile-upgrade-e2e.mjs` checks Chromium and WebKit layouts, direct spellbook access, portraits, bulk-recruit confirmation and language switching. `mobile-upgrade-native-e2e.mjs` runs the real engine: animated previews, recruitment, building-window cycles, a cast spell, a completed fight and tab resume. Configure `CHROME_PATH`, `WEBKIT_PATH`, `GOONK_TEST_ORIGIN` and optionally `GOONK_REPORT_DIR`; a local build must allow that test origin. `GOONK_WINDOW_CYCLES` defaults to 30. After warmup, the measured JS heap stabilized during 30 building/recruitment cycles, with a constant 288 MiB WASM buffer and stable canvas count. This is a bounded regression check, not a claim that every leak or frame stall is eliminated. A generated four-player/two-human map and the 21 original campaign entries/scenario selection were also checked. No complete campaign or physical iPhone test is claimed.


### Version 0.4.25 — rotation and touch targets

Pointer actions now require a completed press/release pair in the same viewport geometry. This includes Safari touch compatibility clicks with `detail=0`, which previously escaped the temporary suppression after rotation. Keyboard activation stays available. Menus, direct controls and combat controls reject gestures started before a viewport change, including a landscape/portrait round trip that restores the original button coordinates. Duplicate resize events do not cancel a new gesture. Canvas input uses the current displayed rectangle and accepts input only after that geometry has been painted.

Regression checks: `tests/touch-geometry.test.mjs`, `tests/mobile-press.test.mjs` and `work/browser-tests/rotation-targets-e2e.mjs`. The latter reproduces the old misdirected army activation, then checks physical button-center taps at 390×844, 844×390 and 568×320 under Chromium/WebKit. Use `CHROME_PATH`, `WEBKIT_PATH` and `GOONK_TEST_ORIGIN` as for the 0.4.24 browser checks. The WebAssembly binary remains the verified 0.4.24 engine.


### Version 0.4.26 — action feedback

The map's Castle centering action no longer starts a loader: it changes only the camera, not the game fields previously used as acknowledgements. Spellbook paging/filtering and zero-cost recruitment now acknowledge their loading controls through the actual page/school/army state. `tests/action-feedback.test.mjs` covers these cases.

A fresh native stress run performed three normal construction days, seven creature purchases, twenty recruitment-window cycles, rotation and saved-game recovery. It did not reproduce a spontaneous restart; WASM memory remained at 256 MiB, the asset cache at or below 16 MiB and ordinary VFS data below 4 MiB. This desktop-browser run does not establish the cause of a reported phone restart or rule out phone memory pressure.


### Version 0.4.27 — bounded menu opening and incremental map catalogue

The hidden native mobile selector seeds only the bundled Goonk maps. The mobile bridge publishes the remaining map headers in append-only batches of at most four per tick (or an 8 ms budget), keeping indices stable while more maps arrive. Desktop native selection retains its full list. Connection screens and native information/error dialogs are now represented explicitly instead of remaining behind the mobile home screen. Duplicate new/load/campaign requests are ignored while a join/lobby/dialog is already open.

A menu launch disables competing actions and shows progress. After 25 seconds without a successful opening, it stops the spinner and offers an explicit fresh-runtime retry, retaining saves and cached game files. It does not reload automatically. Session-recovery openings have the same bounded wait; campaign retries preserve their destination.

Validation: `ninja -j32 html5`, 286 unit checks passed, 16 optional host checks skipped, and `verify:web`. `work/browser-tests/menu-launch-e2e.mjs` covers stalled opening, duplicate requests, explicit retry and native-error presentation in Chromium/WebKit. `menu-launch-native-e2e.mjs` observes the real partial catalogue, stable IDs, a started game, saved-game loading and opening one of the 21 original campaigns. Initial options were available after roughly 0.4–0.5 s on the test Mac, with 4 of 357 maps catalogued; this is not a phone performance guarantee. Both scripts accept the browser/origin environment variables used by the other browser scenarios; the native scenario also accepts `GOONK_REPORT_DIR`. The engine archive is `outputs/vcmi-wasm-goonk-0.4.27-engine.tar.gz`.


### Version 0.4.34 — catalogue creature details no longer freeze the engine

The mobile bridge now excludes the synthetic stack owned by a catalogue preview from live-army refresh and paid-upgrade handling. Previously, refreshing such a preview could retain its temporary stack after the original window was destroyed, causing a WebAssembly out-of-bounds trap and leaving all native commands unresponsive. This was reproduced with the affected iPhone save; the X/Back touch targets themselves received the correct input. Real army stacks still support consecutive paid upgrades without closing the details window.

Validation: `ninja -j32 html5`, 293 unit checks passed (16 optional host checks skipped), and the native creature-close scenario, including catalogue windows held open across multiple state publications. A private copy of the affected save passed fifteen Vermin catalogue open/close cycles in Chromium. No user save is included in the repository. Physical iPhone validation is recorded separately after publication.

### Version 0.4.36 — evolution-family recruitment and legendary Goonks

The recruitment hall now keeps every form of a creature family on the same horizontal row. The family list scrolls vertically; the selected creature, its native animated preview, quantity controls and recruitment action remain in a separate panel below in portrait and to the right in landscape. Small portraits use transparent native silhouettes. Unbuilt forms stay visible with their required dwelling; forms share their family's stock. Recruitment waits for a stock/army acknowledgement and prevents duplicate purchases. The engine validates ownership, the dwelling, stock and garrison space; existing server checks still control resources and final purchases.

All seven Goonk families now have three forms, with seven additional native upgrade buildings, paid upgrades and English/French descriptions. Their final forms use new imperial, crystal, storm, toxic-armour, alchemical and archmage designs rather than palette swaps. Each final form has its own walk, attack, idle, hurt, death, map sprite and transparent icons. Animation construction isolates a single creature per frame and never crossfades two bodies; the anatomy specification is at most two arms and two feet. The 21 canonical poses were visually reviewed in `outputs/goonk-three-grades-contact-0.4.36.png`. Design sources/specifications are in `outputs/goonk-art/exalted-*.png` and `exalted-designs.json`; they were generated with the built-in Imagegen tool.

Validation: `ninja -j32 html5`; 305 unit checks passed, 16 optional host checks skipped; production `verify:web`. The real engine scenario `work/browser-tests/goonk-third-native-e2e.mjs` checks all seven base → royal → final paid chains with exact resource spending and no automatic close, then native gallery selection and final-form recruitment. `recruitment-families-e2e.mjs` checks Chromium/WebKit at portrait/landscape widths down to 320 pixels, including six-form modded families, pending purchases, locked dwellings and non-overlapping controls. The prior catalogue X/Back regression scenario remains part of native validation. An existing private save also loaded successfully after the content update; no private save is tracked. These bounded tests do not claim a complete campaign or a physical-iPhone validation of this new layout.

### Version 0.4.38 — nine original towns: final TUM evolutions

The original nine towns now connect their existing WoG level-eight troops to their final TUM evolutions. Their fourth dwellings use source prices, native building57 and the extracted building77 icons. Paid upgrades retain the creature-details window; recruitment uses the current evolution-family interface. The release preserves the published56 artifacts and28 object configurations, and the latest Goonk artwork.

Validation: `ninja -j32 html5`;377 Node tests passed,22 optional host checks skipped. All nine real WebAssembly town cases verify exact construction and upgrade spending, recruitment, catalogue safety, and save/reload of the final troop, count, resources and XP0. Their120 warning records are identical across cases and retained in `outputs/native-evidence/towns038/`; this is not a warning-free claim. An initial Rampart test-fixture prerequisite omission was corrected without changing production requirements. The separately recorded earned-XP regression now also covers upgrade/recruitment/save-load with nonzero XP and effective rank bonuses. This is a bounded stabilization release, not complete TUM ERA3.5 support.

### Earned stack XP persistence regression

Two real WebAssembly cases close the remaining nonzero-XP check, without changing gameplay code or production experience profiles. With normal source profiles, earned XP per creature is200, then150 after the paid upgrade and100 after recruiting one untrained creature;save/load preserves total XP300 and the live creature details. A separate fixture-only accelerated profile checks100→75→50XP and ranks10→8→6;health650,attack/defense51,damage81 and speed22 are identical after reloading. The25% upgrade loss and recruitment dilution are intentional source behavior.

Both cases have zero detected JS/native errors. `ninja -j32 html5` passed and the published WASM hash remained unchanged. See `outputs/native-evidence/earned-xp-persistence/report.json` and the reusable `work/browser-tests/tum-earned-xp-upgrade-e2e.md`. The test fixture handles legitimate morale extra actions and Castle-stables arrival messages. Evidence records its bounded scope and distinguishes the original executed harness from reporting/context-safety cleanup in the reusable one. This is not an assertion of complete ERA compatibility.


Les trois voies expérimentales ont été retirées des nouvelles parties. Leur prototype reste archivé ; seules les définitions nécessaires aux sauvegardes de la version 0.4.46 sont conservées. Voir [la note de retrait](HERO-PATHS.md).

### Mobile review — 0.4.128

Adventure commands now share one bottom row in portrait and landscape. The hero army uses upright recruitment-style cards, complete wrapping tabs, and opens the animated creature sheet from Details or a portrait tap, returning to the hero afterward. The native bridge now accepts this opening while the hero window is active.

The battle action screen owns the highlighted route and destination. The following camera has no tactical overlays or touch orders; it follows movement and frames the hit targets for shots and spells. The floating active-creature label is removed while the cyan ring remains on the action screen. Landscape combat retains 44px touch targets and gives the active creature more of the available panel height.

The document no longer uses a fixed body around the independently anchored app, avoiding an extra fixed compositor layer during iOS wake/rotation. Correctly oriented visual viewport dimensions are used directly, including Safari toolbar changes. Recovery timers from an earlier wake or orientation are cancelled when a new recovery starts. Browser checks cover phone/iPad rotations in Chromium and WebKit; a physical iPhone lock/wake remains to be confirmed. Verification: `npm test`, `ninja -j32 html5`, `build:web`, `verify:web`, and `work/browser-tests/mobile-review-regression-e2e.mjs`. `hero-army-details-native-e2e.mjs` verifies native Details, changing animation frames, return to the hero, and portrait taps using an in-memory fixture; the public bundle was served locally with its deployment-domain CSP bypassed for this native check.

### Navigation privée et fluidité — 0.4.129

Le cache temporaire déduplique les préchargements d’une même archive et soustrait l’ancienne entrée avant de la remplacer. Les serveurs qui répondent avec l’archive entière à une requête Range ne provoquent plus de double comptage, d’évictions répétées ni d’échec lorsque le cache devient vide. Le compteur de chargement cesse aussi ses mises à jour DOM dès que le jeu est prêt.

Les aperçus du recrutement et des fiches de créatures passent par un petit atlas RGBA produit par le moteur, avec un seul transfert en attente et une cadence limitée à environ 12 Hz. L’interface ne relit plus le grand canvas WebGL pour chaque image d’animation. Le hall conserve au maximum huit anciens aperçus décodés, détachés et désactivés jusqu’à leur réutilisation ; ils sont libérés à la fermeture du hall. Les portraits statiques et les éléments inchangés de la sélection ne sont plus repeints ou reconstruits inutilement. Le tampon SDL web utilise 4096 échantillons, soit environ 85–93 ms selon la fréquence de sortie.

Les commandes tactiles qui quittent la carte (ville, héros, sauvegarde et fin de tour) attendent la fin des animations et un bref délai de stabilisation du traitement réseau. Une action en attente est coalescée et Annuler l’abandonne. Cela évite de cacher la carte alors que le client attend encore une animation de déplacement ou de disparition après combat.

Le scénario `work/browser-tests/private-freeze-profile-e2e.mjs` utilise un contexte isolé et force l’indisponibilité d’OPFS pour reproduire le chemin temporaire utilisé par certains navigateurs privés. Il sert le paquet public localement avec sa CSP de domaine publiée contournée uniquement pour le test. Les mesures couvrent un lancement à froid, la carte, le château, 72 sélections, une animation réelle, les fiches, le combat, les constructions, la guilde, le marché, un achat, les réouvertures, la reprise audio, les rotations, la sauvegarde temporaire et le tour suivant. Les profils Chromium peuvent ralentir le processeur avec `CPU_RATE=2` ; WebKit rapporte les intervalles d’images, car son API Long Tasks n’est pas disponible. Les intervalles des callbacks audio doivent être comparés à la durée du tampon, et ne constituent pas une mesure acoustique sur téléphone.

Les premiers chargements d’images et certains redimensionnements peuvent encore produire une pointe ponctuelle ; ces essais de bureau ne garantissent pas zéro pause sur chaque iPhone. Les rapports de validation sont dans `outputs/private-performance-0.4.129/`. Aucun outil de profilage du scénario n’est intégré au site publié.

### Paysage et équipement — 0.4.130

Le combat représente la destination par un seul segment entre le point de départ et le point final, sans tracer les cases intermédiaires du chemin calculé. La caméra de suivi conserve son affichage sans annotations tactiques.

Téléphone et iPad en paysage partagent désormais une colonne de commandes à droite, avec la carte et le champ de bataille sur toute la hauteur disponible. Les fiches, recrutement, grimoire, guilde, marché, taverne et échange placent leurs commandes dans cette même colonne ; les campagnes et le menu de réglages utilisent aussi le côté droit. Les panneaux de listes conservent leur défilement interne lorsque leur contenu le nécessite. L’équipement porté adapte ses 19 emplacements à la hauteur restante en portrait comme en paysage, sans défilement vertical et avec des cibles d’au moins 44 pixels.

Validation : 468 tests Node réussis, 22 contrôles optionnels ignorés ; `prepare:web`, `build:web`, `verify:web`. `landscape-controls-e2e.mjs` vérifie 13 écrans dans Chromium et WebKit à 844×390, 568×320, 1024×768 et 1180×820. Les scénarios équipement, grimoire, recrutement et revue mobile vérifient également les interactions, les rotations et les emplacements visibles. La compilation du moteur 0.4.129 est réutilisée sans changement C++ ; les adaptations de cette version concernent l’interface web. Ces vérifications sur navigateurs de bureau ne constituent pas une validation matérielle iPhone/iPad.

### Revue UX Heroes III — 0.4.131

Les panneaux de construction et de recrutement hebdomadaire occupent toute la surface de jeu en paysage, avec un en-tête séparé du contenu et des colonnes lisibles. Les fiches de créatures partagent la largeur entre animation, statistiques et capacités au lieu de comprimer les textes dans une petite barre latérale. La ville expose le hall, la guilde et le marché ; la taverne possède une icône de héros distincte du fort, dans les deux orientations. Les rangées de placement en combat sont complètes, l’étiquette « Destination » est retirée et les niveaux de guilde utilisent une grille compacte 3 + 2.

La carte garde toute la hauteur en paysage. Les raccourcis de centrage se trouvent en haut à gauche, et la minicarte dispose d’une zone à droite qui ne recouvre pas la grande carte. Le retour depuis la fiche classique du héros restaure la fiche mobile ; fermer normalement son grimoire conserve aussi la fiche. Lancer un sort d’aventure referme la fiche pour rendre son ciblage sur la carte accessible. Scuttle Boat signale l’absence de bateau visible à portée sans consommer de mana. Les ressources originales fournies dans `/Volumes/Crucial X92/h3` ont été vérifiées pour ce sort ; les observations et leurs limites figurent dans `outputs/mobile-review-0.4.131/scuttle-boat-reference.md`.

Le catalogue anglais couvre les libellés de combat restants et les « PV » intégrés aux statistiques deviennent « HP ». Le choix facultatif du français est conservé. Validation : 471 tests réussis et 22 contrôles optionnels ignorés, `ninja -j32 html5`, `prepare:web`, `build:web`, `verify:web`, scénarios Chromium/WebKit de contenu, recrutement, équipement, grimoire et rotations. Le scénario natif `mobile-review-spells-native-e2e.mjs` couvre retour classique, fermeture du grimoire, absence de bateau et ciblage réel avec coût exact 500 → 494 mana. Il vérifie aussi la pleine hauteur et l’absence de recouvrement de la carte à 932×430. Les contrôles visuels sont bornés aux formats testés et ne remplacent pas une validation matérielle iPhone/iPad.

### Reprise mobile et dialogues — 0.4.132

Toutes les pages tactiles partagent un cadre qui respecte les zones de sécurité de l’iPhone, y compris leurs panneaux positionnés absolument. La reprise après veille privilégie l’orientation physique sur les informations Safari périmées, suit l’origine de la fenêtre visible et recalcule encore la géométrie à 1,5 et 2,5 secondes. La ville remplit sa zone dès l’ouverture, sans bouton de zoom flottant. Les en-têtes du héros, du recrutement, du grimoire, de la guilde et de la taverne alignent le menu avec leur contenu. Le menu de triche occupe toute la fenêtre en paysage ; ses commandes utilisent plusieurs colonnes.

La taverne présente deux cartes complètes. Les récompenses, niveaux du héros et compétences du commandant utilisent des composants tactiles lisibles et une seule confirmation. Les choix proviennent du moteur et les clics appellent ses contrôles natifs : aucune attribution locale de ressource ou de compétence. Les illustrations de ces dialogues sont copiées à leur mise à jour, sans lecture WebGL à chaque animation. Le choix du scénario distingue le chargement, la sélection automatique, l’attente de modification et une sélection manuelle nécessaire.

Le téléchargement des données du moteur est borné, vérifie la taille reçue et réessaie une fois. Un échec persistant ou une initialisation trop longue affiche une action de reprise ; un échec d’import du moteur est également remonté. Le démarrage temporaire indique le volume téléchargé au lieu de conserver seulement une animation indéterminée.

Validation : 476 tests Node réussis, 22 contrôles optionnels ignorés, `ninja -j32 html5`, `prepare:web`, `build:web`, `verify:web`. Les scénarios `mobile-content-review-e2e.mjs` et `mobile-wake-review-e2e.mjs` passent dans Chromium et WebKit de 568×320 à 1180×820, avec un contrôle portrait et des marges iPhone simulées. `mobile-dialogs-native-e2e.mjs` vérifie sur le moteur réel le démarrage après une première requête interrompue, les choix héros/commandant, la récompense créditée et l’action de reprise après un échec réseau persistant. Le profil WebKit en mémoire temporaire vérifie les sélections répétées du hall sans requête réseau synchrone pendant ces sélections. Ces contrôles ne constituent pas un test matériel de veille sur iPhone/iPad.

Limite du profil de performance : une première exécution a relevé une pause isolée de 168 ms pendant les sélections, sans accès réseau synchrone ni lecture GPU. Elle ne s’est pas reproduite dans la seconde exécution (maximums de 24, 25 et 57 ms dans les trois phases de sélection). L’ouverture initiale du hall a atteint 226 ms ; ces mesures ne permettent donc pas d’affirmer que toute micro-pause est supprimée.

### Finitions Heroes III sur mobile — 0.4.133

Les écrans d’accueil et de préparation utilisent réellement la largeur du panneau principal en paysage. Les états « Built / To build » sont regroupés séparément des catégories de bâtiments. Les commandes du marché suivent son titre et son bouton Exchange ; l’organisation des armées place titre, retour, sélection et scission dans une colonne latérale, en préservant les portraits complets. Le hall remplace la croix par un Back mis en évidence, prend la place du recrutement des héros dans les commandes de ville, et les onglets anglais emploient Army. La ville démarre en vue entière et possède un bouton de zoom dans sa colonne de commandes ; les bandes de cadrage sont conservées.

Les récompenses, confirmations et compétences utilisent le cadre bleu et or et les surfaces texturées de Heroes III. Leurs choix ont des proportions compactes et des icônes fixes ; les longues descriptions défilent sans déplacer la grille. La fiche du commandant présente ses statistiques et ses six compétences avec un accès à la vue classique pour conserver les interactions natives.

La minicarte provient désormais de son propre rendu CPU natif, sans lecture du framebuffer principal. Elle conserve le dernier terrain connu pendant le bouclier du tour adverse et respecte le brouillard de guerre. Son cadre suit la surface carrée utile, et la grande carte exclut sa bordure native. Les ressources disposent d’une rangée entière, avec des quantités compactes non tronquées, dont l’or. Le panneau de combat à six actions laisse davantage de hauteur aux statistiques du commandant.

Validation : 477 tests Node réussis, 22 contrôles optionnels ignorés ; `ninja -j32 html5`, `prepare:web`, `build:web`, `verify:web`. `mobile-visual-refinement-e2e.mjs` et `mobile-wake-review-e2e.mjs` contrôlent l’accueil, la préparation, le marché, la construction, les armées, les retours, les montants élevés, les statistiques de combat et la stabilité des icônes de 568×320 à 1180×820 et en portrait, dans Chromium et WebKit. `mobile-refinement-native-e2e.mjs` vérifie la minicarte, la fiche du commandant et ses deux présentations, les sélections de compétences et les récompenses sur le moteur réel. Les contrôles de format ne remplacent pas une validation matérielle iPhone/iPad.

### Ville, ciblage et reprise mobile — 0.4.134

Les mises en page mobiles suivent désormais les dimensions mesurées du conteneur de jeu. Le retour de veille ne réutilise plus les anciens décalages `visualViewport.pageTop/pageLeft` sans clavier actif ; une hauteur obsolète est bornée par les dimensions de mise en page concordantes. Les règles paysage/portrait se basent sur ce conteneur, y compris pour les fiches, dialogues et commandes de combat.

La ville remplace Map par Back en bas des commandes, place son zoom sur la scène et expose la forge (Buy Ballista pour Castle). Après construction confirmée par le moteur, le panneau se ferme, la vue rejoint le nouveau bâtiment et un cadre rouge le signale jusqu’au clic ou au retour. La scène remplit la hauteur disponible en portrait. Le raccourci Recruits ouvre le hall du château possédé ; plusieurs châteaux imposent une sélection explicite. Les fiches de recrutement occupent toute la hauteur à gauche et indiquent les rangs Base, Upgraded, Advanced et Ultimate lorsqu’ils existent. Les niveaux de guilde impossibles pour la faction sont omis.

La forge et la guilde des voleurs utilisent des écrans adaptés avec textures et cadres Heroes III. Prix, achat et renseignements proviennent des callbacks natifs ; les informations inconnues restent masquées. Le choix des cibles ajoute une carte du combat et des repères sélectionnables, sans confirmer automatiquement l’action. Un commandant qui ne peut lancer que Cure affiche une explication lorsqu’aucune cible légale n’existe ; les effets néfastes dissipables restent pris en compte même à pleine santé. Les ouvertures de dialogues attendent leur première présentation stabilisée.

Validation : 478 tests Node réussis, 22 contrôles optionnels ignorés ; compilation `ninja -j32 html5`, préparation, construction et vérification du site. Les tests de contenu et de reprise passent dans Chromium et WebKit de 568×320 à 1180×820 et en portrait. `mobile-services-native-e2e.mjs` vérifie sur le moteur réel le hall du château, la forge, les classements autorisés, la construction surlignée, le soin sans cible et la carte de ciblage ; WebKit vérifie aussi l’achat de la balliste à 2500 pièces d’or. La validation physique du verrouillage/réveil sur iPhone/iPad reste à effectuer : l’émulation WebKit ne reproduit pas toute la gestion système de Safari.

### Retours, aperçus et formats Android — 0.4.135

Les villes utilisent leurs décors et sprites de bâtiments existants pour remplir la scène entière dans les deux orientations, sans étirer les bâtiments ni conserver les bandes de cadrage noires de la vue native. Une construction confirmée revient en vue entière et reçoit un contour rouge suivant l’alpha du sprite ; ce contour disparaît au clic ou au retour. Back occupe la case voisine de la machine de guerre. Les boutons de retour des pages mobiles portent le libellé Back et un cadre épais bleu sombre. Recruits 7d revient au tableau de stocks et de croissance hebdomadaire, avec choix du château dans le tableau.

La hauteur visible suit aussi les unités de viewport dynamiques du navigateur. Les rangées de commandes et les totaux du recrutement sont recalées pour les vues courtes avec barre d’URL Android. Le ciblage remplace temporairement les commandes du combat par les listes Enemies/Allies et Back, en conservant le véritable champ de bataille interactif. Les noms et indications reviennent à la ligne dans leurs boutons. Les raccourcis Magic et Commander spell ne sont plus dupliqués dans la fiche ; son texte peut défiler. La caméra de suivi peut être déplacée au doigt avant une action et reste dirigée par le moteur pendant l’action.

Chaque aperçu CPU porte l’identité de sa fenêtre native. Le navigateur attend l’aperçu correspondant avant de présenter la fiche ; un changement de dimensions réinitialise sa version de peinture et conserve la dernière image valide. Un changement de fenêtre natif bloque la copie de son framebuffer dans l’ancienne présentation jusqu’au snapshot correspondant. Les messages de visite reçoivent aussi l’illustration réelle de l’objet depuis son animation native.

Validation : 478 tests Node réussis, 22 contrôles optionnels ignorés ; `ninja -j32 html5`, `prepare:web`, `build:web`, `verify:web`. Chromium et WebKit vérifient les interfaces jusqu’à 844×280 et 568×320, les retours de veille simulés, la croissance hebdomadaire, l’achat natif de la balliste, la construction surlignée et le ciblage intégré. Le test natif échantillonne l’animation des détails pendant plus de deux secondes sans image vide. Les neuf villes natives sont contrôlées avant/après construction complète en portrait, paysage et hauteur Android réduite. Les tests du navigateur ne constituent pas une validation matérielle du verrouillage/réveil iOS.

### Essai de combat vertical en portrait — 0.4.136

Sur mobile et iPad en portrait, le champ de bataille utilise par défaut un damier vertical : les alliés sont en bas et les ennemis en haut. Le bouton « Classic view » permet de retrouver la présentation précédente ; « Vertical view » réactive l’essai. En paysage et sur ordinateur, la présentation classique est conservée.

Le moteur fournit les couches de terrain et d’effets ainsi que les images animées de toutes les unités effectivement présentes, commandants compris. Les créatures restent debout : on ne fait pas tourner leur illustration avec le sol. Les déplacements, attaques, sorts, morts et cases disponibles restent calculés par le moteur. L’essai fonctionne donc avec les adversaires rencontrés dans une partie ordinaire, sans imposer un catalogue d’ennemis. Aucun nouveau bandeau ne réduit la hauteur du damier.

Il s’agit d’un essai de présentation utilisant les animations existantes : les créatures conservent leurs poses latérales et les décors utilisent leur projection d’origine. Ce n’est pas une refonte graphique avec de nouvelles animations de face et de dos. Les couches supplémentaires sont exportées uniquement pendant le combat vertical et leur cadence est limitée par le transfert d’animations déjà en place.

Vérifications de cet essai : `ninja -j32 html5`, 479 tests unitaires réussis (22 tests conditionnels ignorés), construction et vérification du site ; scénario natif Chromium et WebKit avec effet de Magic Arrow, animation visible du champ, déplacement confirmé depuis une case verticale, formats 320×568 / 390×740 / 768×1024 et retour au paysage. Les fixtures de test restent en mémoire et ne sont pas intégrées aux cartes publiées.


### Mobile review 0.4.137 — general corrections

Battle results use a responsive Heroes III panel with native losses and one confirmation. Resource amounts have their own row; dates omit the redundant /7. Back controls use a gold bevel and fill their available cell. Army transfer controls sit under the receiving army; short landscape rosters scroll without shrinking portraits. Long battle descriptions scroll. Visited artwork is centered on its visible pixels. Blacksmith dialogs explain an already-owned machine. Contextual battle orders use native legality, preserving flying movement, resurrection, healing and physical attacks.

French native Heroes III strings come from [VCMI French translation](https://github.com/vcmi-mods/french-translation), revision `2c0ea59933da028bfe6c418d7797a4b3dae03d7f` (Fabrice TIERCELIN and contributors; original French game translation). Loaded only in French. Third Upgrade and TUM ERA creature names have dedicated French catalogs. English remains the default.


### Arbre du commandant et lieux à choix — 0.4.141

La fiche du commandant propose **Arbre de spécialisation** : six compétences, quinze combinaisons, rangs actuels, prérequis Maître et états verrouillé, prêt à apprendre et acquis. Le filtre par compétence montre ses cinq connexions. Pendant une montée de niveau, les boutons choisissent le contrôle natif correspondant ; la confirmation native reste nécessaire. Rangs, prérequis, effets, choix autorisés et capacités apprises viennent du moteur chargé, sans recopier les tables WoG dans le navigateur. Le téléphone et l’iPad disposent d’un contenu défilant et de confirmations fixes, en bas en portrait et à droite en paysage. La fiche et l’équipement classiques restent accessibles.

Trois nouveaux objets configurables sont déclarés dans le mod Goonk et présents dans les nouvelles parties des deux cartes Goonk ; les trois lieux sont symétriques dans le duel XL et disponibles pour le générateur aléatoire :

- **Réserve des voyageurs** : choisir 1 500 or, 1 000 expérience ou 15 mana, sans dépasser le maximum. Le choix mana est absent à pleine réserve. Une seule récompense consomme le lieu.
- **Académie Goonk** : payer 1 000 or pour +1 Attaque, Défense ou Puissance magique. Un entraînement par héros et par académie.
- **Atelier des machines** : un projet permanent par héros, commun à tous les ateliers. Pour 1 500 or et une baliste possédée, +25 % de bonus aux dégâts de tir et +50 % aux PV de base de la baliste ; pour 1 500 or et une tente possédée, +50 à sa puissance de soin et contrôle manuel ; pour 1 000 or, +50 % aux PV de base des baliste, tente, chariot à munitions et catapulte. Les machines restent à acheter séparément.

Les offres payantes sont filtrées selon l’or et les machines possédées ; annuler ne paie rien. Les libellés détaillés suivent l’ordre des récompenses filtrées par le moteur. Les paiements, récompenses, bonus permanents et limites de revisite utilisent les services VCMI existants, avec leur sérialisation normale. Le bonus de tir s’ajoute aux modificateurs natifs, notamment Tir à l’arc ; il ne multiplie pas leur total. Un marqueur natif permanent de valeur nulle permet au mode de visite `bonus` de reconnaître le projet sur le héros, même si ses bonus effectifs sont limités aux machines. Les règles et données du bridge ERA/TUM ne sont pas modifiées. Ces ajouts sont des adaptations Goonk inspirées de WoG, pas un port annoncé des scripts Enhanced War Machines. Les sauvegardes existantes conservent leur carte ; les nouveaux lieux nécessitent une nouvelle partie.

Validation : compilation `ninja -j32 html5`, 493 tests Node réussis et 22 contrôles optionnels ignorés ; préparation, construction et vérification du site. L’arbre est contrôlé dans Chromium et WebKit sur sept formats téléphone/iPad, en portrait et paysage. Le moteur réel vérifie les rangs et les quinze connexions, le déblocage et l’apprentissage d’une combinaison Maître, le rejet des choix interdits, les récompenses exclusives, l’annulation, les coûts exacts, les entraînements, la limite entre ateliers, la sauvegarde/reprise et les PV effectifs des trois projets en combat. La tente améliorée soigne effectivement un allié blessé. Le scénario natif existant de minicarte, taverne, compétences, récompenses et reprise de chargement passe aussi. Les avertissements de données déjà décrits pour les mods restent présents ; ces vérifications ne constituent pas une validation exhaustive de tous les combats, ni un essai sur appareil iPhone/iPad physique. Résultats bornés : `outputs/commander-adventures-0.4.141/validation.json`.


### Tour d’émeraude, bannières et spécialistes — 0.4.143

La **Tour d’émeraude** propose les sept familles Goonk et trois projets permanents : +15 % aux PV de base, +10 % de bonus aux dégâts physiques, ou −20 % de dégâts magiques. Chaque projet coûte 3 000 or et 3 gemmes. Une seule amélioration par héros, toutes tours confondues ; elle concerne toute la famille et ses évolutions. Choisir une carte ne paie rien : le moteur valide le paiement à la confirmation.

Le **Marchand de bannières** vend trois objets de troupe à 2 000 or : Assaut (+3 Attaque), Garde (+3 Défense) et Protection (−20 % de dégâts magiques). Dans **Héros → Armée → Équipement des troupes**, choisir une troupe puis équiper, remplacer ou retirer un objet. Une troupe porte un seul objet ; le retrait le rend au sac. Les bannières WoG existantes sont compatibles : leurs effets restent natifs, leurs noms et descriptions sont précisés. Le moteur contrôle la place disponible et la légalité de chaque échange.

Les **spécialistes Goonk** renforcent chacune des sept familles avec un bonus propre, en plus de la spécialité native de vitesse et d’Attaque/Défense liée au niveau. Le gardien existant gagne +15 % aux PV de Paingpaing. Six nouveaux gardiens, un ingénieur (+25 % aux PV des machines, Artillerie et Premiers soins) et un arcaniste (+15 % aux sorts de dégâts, Sagesse et Sorcellerie) rejoignent les candidats recrutables dans les villes Goonk. L’arcaniste connaît Flèche magique et Guérison ; les machines de l’ingénieur s’achètent séparément.

Les nouvelles pages gardent leur sélection, leurs éléments et leur défilement entre les mises à jour. Confirmation fixe en bas en portrait, à droite en paysage ; contenu défilant, commandes tactiles d’au moins 44 px. Les lieux sont placés sur les deux cartes, avec une disposition symétrique sur la grande carte. Une **nouvelle partie** est nécessaire pour obtenir les nouveaux lieux sur une carte déjà sauvegardée.

Validation : compilation WebAssembly `ninja -j32 html5`, 497 tests Node réussis (22 optionnels ignorés), site construit et vérifié. Chromium et WebKit : sept formats de 320×568 à 1180×820, confirmations accessibles, absence de débordement et aucun remplacement des éléments sur quarante mises à jour identiques. Le moteur réel vérifie les achats, annulations, bonus ciblés, équipement WoG et Goonk, remplacement, rejet d’un ancien identifiant d’objet et sauvegarde/rechargement. Les scénarios existants du commandant, des lieux à choix, des machines et des dialogues restent vérifiés. Résultats détaillés : `outputs/goonk-progression-0.4.143/validation.json`. Ces essais ne remplacent pas une validation exhaustive de chaque combinaison ERA/TUM ou un essai sur appareil iPad physique.

### Port fidèle WoG/TUM : premier lot des priorités — 0.4.145

Ce lot poursuit les sept chantiers demandés, en conservant désactivés les effets dont le contrat ERA n’est pas complet. Il ne représente pas un port intégral de TUM 3.5.

- **Artefacts** : quatre objets donnent les catalogues originaux de sorts de niveaux 1 à 4 ; la Dague rituelle convertit ses cinq familles d’origine au début du jour uniquement lorsqu’elle est équipée ; les deux boucliers de paladin lancent leur sort global avec la puissance source fixe de 50, sans consommer de mana et en protégeant l’armée propriétaire. Les Goonks peuvent porter les mêmes objets ou en recevoir les bonus, selon les conditions natives. Aucune conversion de Goonk n’est inventée.
- **Exploration** : neuf banques supplémentaires (36, 39, 40, 42, 46, 54, 55, 58, 60) utilisent leurs gardes, emplacements, récompenses et ressources d’origine. Elles rejoignent le contenu disponible pour les cartes et leur génération ; leur activation ne les place pas automatiquement sur une carte déjà sauvegardée.
- **Neutres** : deux étapes originales, Dragon topaze puis Dragon améthyste, avec graphismes, sons, statistiques et progression d’expérience. Leur chaîne payante au Fort des collines rejoint le Dragon de cristal natif existant ; les étapes Émeraude et Saphir restent désactivées. Les ajustements spécifiques du Ruby Crystal Dragon ERA ne sont pas annoncés comme portés par cette chaîne partielle.
- **Spécialistes de familles** : en combat, ajout des formules `niveau / 7 + 1` en Attaque/Défense, `niveau / diviseur du rang` aux dégâts minimum et maximum, et `niveau + 9` pour cent aux PV. Les diviseurs des rangs 1 à 7 sont 16, 15, 13, 12, 10, 7, 5. La progression native et les bonus Goonk existants sont conservés ; les nouveaux bonus ne sont pas écrits sur les troupes de la carte. La variante originale des spécialistes de machines reste exclue. La fiche du héros présente les bonus actuels en combat.
- **Nécromancie** : table source 56/57/220, puis 329/261/222 avec la Cape du roi mort-vivant : Squelette, Guerrier squelette, Chevalier squelette ; Goules, Spectres, Rois liches avec la cape. Pourcentages, place disponible, calcul et attribution restent gérés par les services natifs.
- **Huitième créature par faction** : les neuf familles originales et leurs dépendances sont inventoriées, avec les obligations non résolues ; aucune unité de remplacement ni aucun recrutement incomplet n’est activé.
- **Options et événements ERA** : le compilateur strict reconnaît les quatre blocs d’initialisation des options de roster d’origine. Il exige des choix explicites, les neuf villes, des identités résolues et un roster contigu ; les autres événements, instructions et écritures mémoire sont rejetés. Ce sous-ensemble ne constitue pas un interpréteur ERM et n’ajoute pas de réglage de partie dont les bâtiments ou créatures seraient incomplets.

Les essais des spécialistes couvrent les formes de base et évoluées à deux niveaux, ainsi qu’un témoin non spécialisé. Les six résultats de nécromancie, les coûts des deux étapes au Fort des collines, les sept nouveaux artefacts et les neuf banques sont contrôlés dans le vrai moteur. Les bannières, la Tour d’émeraude et leur sauvegarde/reprise sont rejouées. La fiche des spécialistes est contrôlée en français sur sept tailles dans Chromium et WebKit, avec maintien des éléments lors des mises à jour ; le bouton Retour français de l’en-tête est corrigé pour ne pas déborder.

Résultats et limites : `outputs/wog-priorities-0.4.145/validation.json` et `remaining-source.json`. Les avertissements hérités des mods, notamment les doublons de données et vidéos de taverne manquantes, ne sont pas assimilés à une validation exhaustive de toutes les combinaisons ERA.


### Port WoG/TUM et cartes jouables — 0.4.155

Ce point vérifié active 96 artefacts source, 44 identités de créatures ERA et 267 profils d’expérience. La chaîne Topaze → Améthyste → Rubis → Émeraude → Saphir est complète, avec paiements au Fort, revenus quotidiens et effets de combat contrôlés. Les spécialistes des machines conservent leurs règles originales. L’Anneau du regard du serpent hypnotise les troupes admissibles pendant 50 tours jouables ; ses seuils utilisent la maîtrise réelle du héros et le calcul 32 bits original, avec contrôles des immunités et du côté porteur. Seize des dix-huit acteurs des huitièmes familles sont validés ; le recrutement global reste désactivé tant que le Conflux 355/356 n’est pas terminé.

Les deux nouvelles cartes **Goonks — Trésors de WoG** et sa variante à deux joueurs intègrent chacune quatorze banques par royaume et deux Forts des collines. Les accès, empreintes et chemins depuis les villes ont été vérifiés ; les objectifs fonctionnels existants sont conservés. Choisir ces cartes et commencer une nouvelle partie pour disposer de leurs lieux. Les anciennes sauvegardes gardent leur carte.

Atma conserve les ajustements lors des gains de caractéristiques, des transferts et des sauvegardes. **Héros → Rééquilibrer** est une action explicite. Les artefacts d’interférence affichent la puissance originale puis effective dans le grimoire. Le Bouclier cramoisi utilise son identité WoG existante et rend la riposte originale contre les troupes qui la bloquent. Les listes de sorts restent lisibles sur petit téléphone en portrait et paysage ; les mises à jour identiques préservent les éléments et le défilement.

La règle demandée pour le port est appliquée : comportement vérifiable reproduit, valeurs indéfinies remplacées par une valeur stable documentée. Le second passage non défini du tir en chaîne 352 utilise zéro. L’initialisation des objets Atma présents dès le départ est une adaptation explicite, faute de preuve du cycle d’équipement Win32 initial. Les détails et les limites figurent dans `outputs/wog-priorities-0.4.147/validation.json` et dans les revues par fonctionnalité. Le nom 147 désigne le début de cette série de preuves ; chaque rapport garde l’empreinte du moteur effectivement testé.

Ce point ne revendique pas une compatibilité ERA complète : quatorze artefacts restent désactivés, les dépendances du Conflux et les écarts de combat déjà identifiés restent en cours. Les scripts ERM sont inventoriés ; aucun interpréteur arbitraire de mémoire Windows n’est ajouté.

### Anneau d’oubli et accès hors ville — 0.4.156

L’Anneau d’oubli est activé après 16 contrôles natifs : Résurrection, Animation des morts, Sacrifice, Nécromancie, cadavres occupés sur une ou deux cases, clones, pertes et second combat après rangement dans le sac. Le port suit le comportement effectif du script original ; son commentaire non implémenté sur le Drain de vie ne devient pas une interdiction nouvelle. Le catalogue atteint 97 artefacts source actifs sur 110.

Le raccourci des machines de guerre ne consulte la ville que lorsque le héros visite réellement une ville qui lui appartient. Cette version conserve le moteur publié comme base et ne contient aucun port Conflux ou autre mécanisme encore en validation.

### Artefacts, résistance et recrutement — 0.4.157

Le catalogue atteint 106 artefacts source actifs sur110. L’Orbe du Chaos238 respecte le multiplicateur original, les protections et l’arrondi de la chaîne d’éclairs (21 groupes natifs). Le Casque de la reine hydre259 conserve les exclusions et la riposte originales (17 contrôles). Les Bottes du voyageur260 distinguent le joueur humain et l’IA, sur terre et en mer (18 groupes). Les six objets227–230/232/236 invoquent les demi-liches286 et les oiseaux vermillon294 ; leurs contrôles natifs couvrent les invocations, le sac, le camp adverse et les effets associés. Les demandes de puissance0 sont normalisées à1 par le héros natif ; le fallback interne zéro est couvert séparément par le test du service.

Le dragon féerique original134 suit son ciblage, ses charges et ses tirages de résistance originaux. Ses29 contrôles incluent la Sorcellerie et une vraie Protection contre l’air. Les15 profils originaux de réduction magique utilisent désormais l’ordre de calcul WoG ; neuf contrôles sur les données effectivement migrées vérifient les rangs gagnés, les réductions, les Goonks et les bannières.

Le recrutement conserve le neuvième stock du Portail de l’invocation quand une ville possède huit familles. Les témoins natifs vérifient les anciens huit emplacements puis les neuf, sur petit écran et iPad dans les deux orientations. Les textes identiques ne sont plus réassignés à chaque état ; aucun élément du panneau n’est retiré au repos.

Conflux355/356, le recrutement global de la huitième famille, les quatre artefacts266/275/276/278 et les contrats source encore incomplets restent désactivés. Chaque preuve garde l’empreinte de son moteur ; cette version ne prétend pas reproduire tout ERA.

La compilation vérifiée utilise Emscripten4.0.23 dans un volume Linux, sans en-têtes précompilés et avec des pools de compilation adaptés à la mémoire. La commande finale reste `ninja -j32 html5`. Le build applique le [correctif officiel Boost QVM](https://github.com/boostorg/qvm/commit/c4b9c063a076644575fe9a685c02cd4c10d24405) aux deux appels incompatibles de Boost1.86.

Les dragonneaux féeriques343 et rouille344 sont activés avec leurs ressources originales. Les cinq dragonneaux341–345 évoluent au prochain tour journalier de leur propriétaire à partir du rang10 ; quantité et bannière sont conservées, puis l’expérience est remise à0. Neuf contrôles natifs vérifient aussi la garnison du héros, l’exclusion de l’armée de ville, Reborn, l’ordre des conversions d’artefacts et les sauvegardes.


### Conflux, yeux de dragon et progression — 0.4.159

Le catalogue atteint 108 artefacts source sur 110 et 50 identités de créatures ERA, avec 273 profils d’expérience. Les Yeux 275/276 conservent leurs conversions originales, leurs conditions d’équipement et leurs effets sur les dégâts, y compris Bénédiction et Malédiction. Les profils originaux de l’Imp42 et du Familier43 utilisent leurs statistiques, haine personnelle et rangs d’expérience ; le bridge expose leur vol effectif après le déblocage. Le Familier restitue le mana selon l’état réel après le sort, y compris les changements de camp et les pertes, en conservant les règles existantes des Goonks.

Les acteurs Conflux355/356 sont activés après leurs contrôles de sorts, expérience, canalisation et objets associés. Les sorts du Mage après une riposte normale utilisent le camp et la quantité actifs d’origine ; ils ne sont pas ajoutés à la première riposte anticipée. La réflexion physique du Bouclier de feu contourne les réductions magiques originales `g%`, sans modifier les règles ordinaires des Goonks.

Les neuf constructions et recrutements de huitième famille passent les contrôles natifs de paiement, amélioration, croissance sur deux semaines et sauvegarde. Les neuf recrutements sont activés après un contrôle de migration d’une vraie sauvegarde à sept niveaux : stocks, variantes, armées, ressources et bâtiments conservés, réserve du Portail déplacée sans changement de quantité, Goonk inchangé et rechargement idempotent. L’interface dédiée utilise des cibles tactiles d’au moins44px sur téléphone et iPad dans les deux orientations, préserve ses éléments au repos et laisse revenir les noms longs à la ligne. Le moteur évite d’animer un décor de ville inexistant ; les mises à jour de l’armée et des stocks continuent après la construction.

Les quinze premiers contrôles de la Corne266/Fangarm263 passent ; leurs cas de fin de combat restent à valider. Ces contenus, l’artefact278 et les acteurs339/346/347 restent désactivés. Les adaptateurs optionnels compilés n’activent aucun contenu par eux-mêmes. Ce point conserve les corrections d’autocombat et de recrutement mobile de la version158 et ne revendique pas un port complet de WoG/ERA.

Les six groupes finaux de non-régression de cette version utilisent les données installées : neuf recrutements complets, progression et bannières, accès aux machines en ville, deux cartes WoG, trois machines avec vrais tirs et soins en autocombat, puis chaîne du Dragon féerique avec protection et tirages sérialisés. Six contrôles de terrain vérifient les invocations neutres, les élémentaires et Paingpaing ; trois contrôles confirment l’arrondi d’Astral. Le correctif lit le terrain de bataille au lieu de considérer les invocations et machines comme étant sur un terrain « aucun ». Leurs bonus légitimes de terrain sont conservés. Preuves et limites : `outputs/wog-priorities-0.4.147/checkpoint159-validation.json`.

### Corne des Abysses — 0.4.160

La Corne266 et le Fangarm263 sont activés après 55 contrôles natifs : invocation, maximum de points de vie courant, Hypnose avancée, spécialité d’Astral, rangs, ripostes finies, pertes et attribution après la nécromancie. Un contrôle supplémentaire sur les données installées vérifie les commandants, la victoire et le rechargement sans duplication. Le catalogue atteint 109 artefacts source sur 110, 51 identités ERA et 274 profils d’expérience.

Le moteur conserve les requêtes positives de résistance inférieure à 1 % pour le mur355 et les sorts féeriques134/356. Aucun nouvel écran n’est ajouté. Les interfaces tactiles existantes sont conservées. L’artefact278, les acteurs339/346/347 et les scripts encore incomplets restent désactivés ; la compatibilité complète WoG/ERA n’est pas revendiquée. Preuves et limites : `outputs/wog-priorities-0.4.147/checkpoint160-validation.json`.

### Dragon sulfureux — 0.4.161

Le Dragon sulfureux339 est activé avec ses données et ressources originales : souffle, acide, réduction permanente de défense, poison, vieillissement, faible chance de paralysie, résistance Toxic15, rangs et régénération à 50 %, haine des Gorgones et apport maximal d’un soufre par jour. Les 37 contrôles natifs couvrent notamment les sept rangs utiles, la durée des statuts sur 100 tours, les ripostes, les cibles vivantes et mécaniques, les bannières et les Goonks. Un combat supplémentaire utilise les données installées sans réinjection, mesure l’acide35 et conserve les Bubu.

Cette publication de données réutilise le moteur validé de la version160. Elle atteint 52 identités ERA et 275 profils d’expérience, avec 109 artefacts source. Les dragons346/347, l’artefact278 et les scripts incomplets restent désactivés. Preuves : `outputs/wog-priorities-0.4.147/checkpoint161-validation.json`.

### Dragons primordiaux et Œil prismatique — 0.4.162

Les Dragons de feu et de glace originaux346/347 sont actifs, avec leurs caractéristiques et profils d’expérience, dix charges de sort, incantations automatiques, Mur de feu et compteur de tours supplémentaires. Les contrôles couvrent les actions Attendre/Défendre, la morale naturelle, les clones, la réutilisation d’un emplacement, les ripostes et la sauvegarde de la progression. La peur et la transformation en Necross Dragon réutilisent les mécanismes génériques déjà vérifiés, avec leurs identités et paramètres d’origine contrôlés.

L’Œil prismatique278 s’assemble depuis ses quatre vrais composants, apporte les deux bonus originaux de5 et réalise les cinq évolutions quotidiennes. Son équipement tactile conserve une place libre dans la catégorie Divers, y compris pour un objet combiné dont les autres composants trouvent leurs emplacements natifs. Ses composants internes ne deviennent pas de faux objets manipulables. Les héros qui possèdent déjà l’Œil assemblé démarrent correctement depuis une carte. L’assemblage reste permanent conformément à l’interface source. Les contrôles téléphone/iPad couvrent portrait/paysage, sauvegarde, bannières et absence de reconstruction du panneau sur des états identiques.

Les exemplaires équipés des Œils273à277 cumulent leurs bonus conformément à l’original, sur la carte comme en combat.

Astral utilise le niveau source des créatures originales pour l’hypnose de Fangarm ; les niveaux natifs des Goonks sont conservés. Dix témoins réels vérifient les seuils. Les commandes de combat attendent la fin des animations. Six combats avec les données installées vérifient29 fichiers par cas, sans réinjecter les définitions des dragons. Une sauvegarde native161 conserve ses sept troupes entraînées, leurs bannières et ses neuf villesT8 après chargement avec les nouvelles données, y compris lorsque les indices des créatures changent.

Le travail continue sur la migration fidèle des sorts d’expérience :37 lignes et six fournisseurs préalables doivent conserver leur ordre et leurs règles. Leurs prototypes restent désactivés. Les limites et empreintes de chaque moteur figurent dans `outputs/wog-priorities-0.4.147/checkpoint162-validation.json`.

Le moteur fusionné de la version0.4.164 conserve les règles WoG validées et les correctifs natifs récents des aperçus mobiles. La compilation `ninja -j32 html5`, les45 tests ciblés, le chargement d’une sauvegarde0.4.161 et les contrôles des objets combinés passent. Les portraits animés sont vérifiés dans quatre formats téléphone/iPad, sans reconstruction sur30 états identiques ; les interfaces compactes et les neuf bâtiments de huitième niveau passent sous Chromium et WebKit. Voir `outputs/wog-priorities-0.4.147/checkpoint164-engine-merge-validation.json`. Les37 lignes de sorts d’expérience et leurs six fournisseurs restent en cours de port.

La version0.4.165 introduit la défense WoG dans les combats contenant une libellule chaotique : le bonus de **Défendre** est capturé avant le démarrage de l’action, reste fixe lorsqu’un sort bénéfique est dissipé, puis disparaît à la première activation du tour suivant. Les combats sans cette règle gardent leur comportement natif. Les contrôles incluent une posture défensive sur Bubu, le Dragon de glace347 et les anciennes sauvegardes avec bannières et villes. Les remplacements fidèles de Faiblesse et Dissipation restent en cours de validation ; ce lot ne les active pas. Les preuves figurent dans `outputs/wog-priorities-0.4.147/checkpoint165-validation.json`.


### Sorts d’expérience complets — 0.4.166

Les 43 lignes du périmètre source vérifié sont actives sur 36 identités : 40 utilisent le nouveau port et trois conservent leur service existant, sans double incantation. Le port couvre les malus temporaires, Faiblesse, Hypnose, Soins, Dissipation, dégâts directs et en chaîne, obstacles et invocations élémentaires. Il conserve l’ordre des 14 emplacements originaux, les maîtrises, les tirages et le contexte de la créature active lors des ripostes. Les anciennes copies de sorts sont retirées précisément : 15 lignes CSV et 34 membres JSON, sans normaliser les autres données. Les profils164/165 retrouvent leurs seuils originaux ; les275 autres profils restent identiques.

La Libellule chaotique241 reçoit sa définition source complète, ses100 ripostes finies, sa Dissipation directe puis sa Faiblesse basique. Les capacités innées partagées et les fournisseurs déjà présents restent distincts. Le moteur corrige aussi la suppression d’un bonus passé par référence, la durée de vie des listes de bonus et la fin d’animation des invocations. La caméra mobile rend le contrôle après les sorts automatiques et les obstacles ; le grimoire grise les invocations interdites par l’état natif.

Les preuves comprennent60 scénarios natifs,36 comparaisons au rang0, dix victoires réelles pour les profils164/165 et cinq combats sur le moteur public sans réactivation de test. Une sauvegarde de test0.4.161 conserve ses sept troupes, leur expérience et leurs bannières, ses ressources et ses neuf villesT8 sous le moteur final. Le Dragon de glace347 passe aussi une nouvelle sauvegarde/recharge et un second combat. Téléphone et iPad sont contrôlés en portrait et paysage, avec commandes d’au moins44px et éléments DOM stables pendant les mises à jour.

Les exceptions aux valeurs extrêmes Win32 sont documentées : les invocations dont le compte signé déborde vers une valeur non positive ne créent pas de troupe invalide, et un soin négatif est rejeté avant mutation. Le rythme visuel du ralentissement reste celui des réglages VCMI/Goonk. Ce lot termine les sorts d’expérience du périmètre épinglé ; il ne constitue pas un interpréteur de tous les scripts ERM. Preuves et empreintes : `outputs/wog-priorities-0.4.147/checkpoint166-validation.json` et `source-xp-complete166/`.

### Exploration WoG — 0.4.167

Les102 programmes de remplacement au premier jour, les six banques manquantes et les45 résultats de la Grotte mystérieuse utilisent leurs identités et règles source. La Grotte comprend le Bâtisseur, les occupants des bâtiments, la récupération du Graal, les neuf factions reconstruites, les visites à distance et les bonus temporaires. Son panneau tactile distingue coûts, matériaux et pertes lors d’une mise en ruine ; les mises à jour identiques conservent le défilement et les éléments DOM.

Les deux cartes Trésors de WoG conservent leurs objectifs. Chaque royaume reçoit29 repaires, une Grotte, un fort, des Ailes d’ange gardées et33 lieux de recrutement donnant accès aux44 nouvelles créatures par leurs évolutions d’origine. Cinq autres habitations suivent les probabilités de transformation originales. Le port ajoute séparément6 lignes d’expérience de banques et17 d’habitations, sans réattribuer les43 lignes déjà publiées. Les capacités déclarées mais dormantes dans la source ne reçoivent pas d’activation inventée.

La reprise mobile conserve les noms et les rôles humains/IA d’une sauvegarde locale, y compris les parties hotseat. Les fiches de combat distinguent deux troupes de la même créature et affichent leurs effets propres. Périmètre, adaptations et preuves : [port aventure](docs/wog-adventure-port.md) et `outputs/wog-priorities-0.4.147/adventure167/`.

### Garnisons et mines : interface mobile

L’écran « Laisser des gardes » des garnisons et des mines possédées utilise désormais une vue tactile inspirée du panneau Armées du château : bannières de créatures, effectifs sur les portraits, destinations mises en évidence et quantité de transfert. Le titre, la fermeture et la confirmation occupent une colonne à droite en paysage. Les listes peuvent défiler verticalement, avec des cases plus larges sur les petits téléphones. Les échanges de troupes entre héros et les récompenses de campagne bénéficient aussi de cette présentation.

Vérification : compilation `ninja -j32 html5`, 744 tests Node réussis (34 optionnels ignorés), construction et vérification du site. Chromium et WebKit contrôlent quatorze dispositions de garnison/récompense entre 320×568 et 1180×820, le défilement tactile et les confirmations uniques. Le moteur réel contrôle une garnison ordinaire et une mine possédée sans campagne spéciale, le dépôt partiel, la reprise des troupes, six formats téléphone/iPad et la fermeture. Ces essais ne constituent pas un test sur appareil physique. Moteur : `outputs/vcmi-wasm-goonk-0.4.200-mobile-ui-engine.tar.gz`.

### Résultat de combat et livre de sorts mobile

Le résultat de combat garde des portraits de pertes de44px, y compris lorsqu’une seule créature meurt. La liste des pertes défile dans son panneau et la confirmation reste accessible, avec une seule action visible. Le style de cet écran et le conteneur adaptatif font partie des styles de base ; les feuilles de style prennent aussi une clé de version pour éviter les anciennes mises en page en cache.

En combat, le livre présente tous les sorts de l’école choisie dans une liste défilante, sans pagination ni boutons de page. Le moteur retrouve le sort demandé au moment du lancement, même au-delà de l’ancienne première page. Les filtres, le coût en mana et la réutilisation restent disponibles. Le livre hors combat conserve son fonctionnement.

Validation : `ninja -j32 html5`, 746 tests Node réussis et34 optionnels ignorés, construction et vérification du site. Chromium et WebKit vérifient six formats de320×568 à1024×768, zéro/une/plusieurs pertes, l’absence d’un style facultatif, une confirmation unique,40 sorts défilants et le dernier sort réutilisé. Un geste tactile réel fait défiler la liste. Le moteur réel vérifie le lancement d’un sort au-delà de l’ancienne première page, la consommation de mana, un résultat avec une perte de1 et le retour à la carte. Ces contrôles ne remplacent pas un essai sur iPhone physique. Moteur : `outputs/vcmi-wasm-goonk-0.4.203-combat-ui-engine.tar.gz`.

### Mémoire au démarrage du combat sur mobile

Le cache des données temporaires est limité à 64 Mio au lieu de 448 Mio. Le cache OPFS conserve désormais les blocs et les fichiers entiers, y compris l’audio préchargé, dans une seule limite LRU de 16 Mio. Les préchargements de fichiers entiers sont dédupliqués et sérialisés ; un fichier trop gros ne provoque plus d’allocation complète spéculative.

Avec les sept troupes Goonk de la carte de test, WebKit mesure 459 660 715 octets de données cachées avant correction et 66 069 042 après, soit environ 375 Mio économisés à l’entrée en combat. Ces mesures portent sur le cache ; le moteur, les images et l’audio utilisent aussi de la mémoire. Le moteur WebAssembly reste à 256 Mio dans cet essai. WebKit et Chromium atteignent un tour jouable et exécutent la première action avec un appui tactile réel pour entrer en combat. Le rechargement signalé sur l’iPhone physique reste à confirmer sur cet appareil après mise à jour.

Validation : 18 contrôles ciblés des caches, 751 tests Node réussis et 34 optionnels ignorés, construction et vérification du site. Comparaison et périmètre : `outputs/battle-entry-memory/validation.json`. Essai natif reproductible après construction : `node work/browser-tests/battle-entry-memory-native-e2e.mjs --webkit --fresh-code` (ou sans `--webkit` pour Chromium). `--site-root=<dossier>` permet une copie stable du site pendant un autre build. Les mesures injectées par ce test restent hors du code web publié.

### Surfaces graphiques du combat : campagne de stress

Le pont mobile réutilise le canevas de l’atlas des troupes et les buffers ImageData des troupes, du sol et des effets. Une nouvelle allocation intervient lorsque les dimensions changent. Le témoin de l’ancien moteur créait 12 canevas par seconde pendant un combat immobile ; le correctif en crée 0 pendant les pauses mesurées. Cette réduction évite une accumulation de surfaces en attente de libération par le navigateur, une autre source de pression mémoire sur iPhone.

La matrice vérifiée termine 20 combats dans 4 parties continues : WebKit et Chromium, sept troupes classiques ou sept Goonks, densité d’écran 3, 100 changements de vue et 116 rotations. Les sorts Flèche magique, Hâte, Boule de feu, Prière et Élémentaire d’eau couvrent dégâts, soutien, zone, invocation et annulation du ciblage. Aucun rechargement de page ni erreur JavaScript dans ces 20 combats. La mémoire WebAssembly reste à 256 Mio pour les sessions WebKit et classiques, et à 288 Mio dans la session Chromium/Goonks. Un blocage exploratoire distinct de reconnexion après fermeture d’une partie reste relevé.

Compilation `ninja -j32 html5`, 751 tests Node réussis (34 optionnels ignorés), site construit/vérifié et combat de contrôle sur le paquet final. Résultats par combat, compteurs et limites : `outputs/combat-stress-surfaces/`. Ce lot ne couvre pas toutes les cartes, sièges ou combinaisons de créatures/sorts, et ne remplace pas l’essai sur l’iPhone physique. Reproduction après construction : `node work/browser-tests/combat-stress-20-native-e2e.mjs --dpr=3` ; `--site-root=<copie du site>` isole les essais des autres builds. Moteur : `outputs/vcmi-wasm-goonk-0.4.206-battle-surfaces-engine.tar.gz`.

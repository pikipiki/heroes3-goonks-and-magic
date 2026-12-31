# Reprise de la migration le 29 décembre 2026

Base `08b83da7`, vérifiée par Pages `52418512363` et Safari `52421150808`.
Relais précédent `86d468bd`. La décision courante réintègre au périmètre le
worker Pages maintenu par le projet et reprend le port mobile par morceaux.
Le brouillon à 137 erreurs est préservé dans `/private/tmp/goonk-261228-mobile`.
La décision la plus récente lève les plafonds de dépenses et d’envois.
Le registre compte les envois, huit à la fois, et deux corrections par fichier.
Le seuil courant d’ouverture des vagues est de huit réussites sur 20.
Si DeepSeek ne répond plus ou si le solde est vide, poursuivre directement.
La publication du serveur du relais requiert un accord distinct.

## Reprise de l’objectif P04 à P10

L’étape 0 du plan optimisé utilise `c169a061` comme point de reprise mobile.
`origin/main` était à `08b83da7`. Les 50 sources, 96 outils, 1 131 tests
et 15 prototypes JavaScript actifs correspondent à l’inventaire combiné.
Les 1 034 archives JavaScript, 28 sorties de scripts et MiniLZ4 restent
gelés. La sélection des lots se construit avec `scope-reconcile.mjs
--javascript-scope`. La découverte Node garde les 318 fichiers racine et
inclut désormais les futurs `.test.mts`. La normalisation exacte de la
commande Node maintient les empreintes des preuves du gestionnaire de paquets.
La matrice des parcours reconnaît les deux sélecteurs et distingue le
sélecteur historique, qui exécute seulement les tests JavaScript.
L’ancien et le nouveau sélecteur ont exécuté chacun 1 036 tests, avec
991 réussites, 42 sauts et les trois mêmes échecs du port mobile en cours
(source127, bannières de ville et contrat paysage). Rejouer ces preuves
dans le lot A. Les 3 tests de la migration du gestionnaire passent.

La qualification authentifie le donneur contre le déploiement. Elle
reconstruit le paquet candidat et compare ses deux empreintes lorsque les
pilotes et dépendances des captures et parcours sont inchangés. Safari
réutilise une preuve issue d’une exécution réussie du même pilote sur un
paquet Pages intégralement identique, lié à une publication réussie.

Le lanceur de l’ancien pilote est arrêté. Les trois vagues déjà parties ont
abouti, y compris [la troisième](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52431933587).
Conserver leurs reçus et candidats pour la reprise. La passe mécanique
précède tout nouvel appel au modèle. Aucune nouvelle vague de l’ancien
pilote n’est en cours.
La transition du registre vers l’absence de plafonds a conservé ses
1 264 événements, ses 644 envois et ses montants, sans réservation ouverte.
Les 60 tests du harnais public et les 33 tests privés du registre passent,
ainsi que le [classificateur GitHub après transition](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52432980502).
Les trois artefacts payés sont conservés avec leur empreinte GitHub vérifiée.

L’objectif inclut les contrôles et la mise en ligne du périmètre publiable.
Le port mobile continue pendant le pilote P09. Le workflow `classify`
épinglait un lecteur antérieur aux plafonds historiques de 50 USD et à la
transition vers huit réservations. Le [workflow corrigé](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52431010681)
relit le registre existant. Avant le pilote, les 624 envois et l’intégralité
des montants historiques étaient présents, sans réservation en attente.
Le premier envoi de l’[essai de 20 fichiers](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52431096193)
est lancé. Le journal de suivi et les artefacts vérifiés sont dans
`/private/tmp/goonk-p09-pilot-261229`. Les plafonds historiques du registre
doivent encore être retirés de la politique des nouveaux envois, en
conservant les transitions antérieures. Le pilote applique la limite de
huit envois simultanés. La première vague a livré son artefact. La
[deuxième vague](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52431469854)
est lancée. Le contrôle TypeScript préservera les imports d’exécution
`web/` en les résolvant vers les types de `src/browser` avec `rootDirs`.

Prochaine action, terminer le typage des transitions d’écran et de la
coordination restante dans `web/mobile.mjs`, puis déplacer l’entrée vers
TypeScript. Le worker sera ensuite publié seul.

## Montage mobile, point de contrôle

`mobile-state-update` possède les transitions d’écran, les accusés de
déplacement et l’ordre de rafraîchissement. `mobile-shell-mount` monte les
panneaux, `mobile-battle-selection` décide et transmet les actions de ciblage,
et `mobile-chrome` coordonne les ressources, le calendrier et les menus.
Le contrat natif du paysage vérifie le montage de la coque et la langue
d’origine. Les deux témoins natifs ERA doivent encore être rejoués sur la
version achevée. Tous les fichiers d’archives et leurs empreintes sont préservés.
Les 303 tests ciblés passent. Le contrat de ciblage distingue l’identifiant
requis d’un sort de celui d’une action ordinaire. Les 61 tests ciblés après
cette précision passent, avec 100 % aux quatre mesures pour le ciblage.
Le lanceur des parcours reconnaît une entrée `.mts` après le remplacement du
fichier `.mjs` et résout les chemins symboliques de macOS à son lancement.
`mobile-navigation` possède le rendu des commandes, la restauration du
défilement des héros et la sélection de cibles. Les 285 tests mobiles
passent avec 100 % aux quatre mesures pour ce module. `mobile-combat-orders`
coordonne le combat automatique, la reprise après une visée et les ordres
d’attente ou de défense. Les références DOM et les surfaces canvas font
partie du montage typé de la coque. Les 296 tests ciblés passent et ces deux
modules atteignent 100 % aux quatre mesures. Le montage utilise encore son
point d’entrée historique. Le brouillon actualisé dans
`/private/tmp/goonk-mobile-entry-261229.d3Pzzs` réutilise les annotations de
l’ancien port. Après la séparation du rendu, il reste 76 diagnostics du montage
dans `diagnostics.txt`. Le fichier `mobile-before-renderer.mts` garde le
brouillon précédent. Corriger ensuite le contrat d’état natif et la liaison
des panneaux, commandes et réceptions d’état.

`mobile-scene-renderer` possède la projection portrait et le rendu canvas et
reçoit la disposition calculée pour l’image courante. Une pression sur le
champ de bataille en portrait utilise la projection verticale, même sans
disposition horizontale. Un geste de carte avant le premier rendu est ignoré.
Le passage ciblé de 297 tests couvre les quatre modules de rendu et de geste à
100 %. Après réduction de la taille des fonctions, le lot mobile de 286 tests
et les quatre mesures du nouveau module passent. Les seuils restent identiques.

`mobile-artwork` conserve la priorité aux sprites haute définition, le cache
par registre et le retour au canvas quand l’image native ne charge pas. Les
26 tests ciblés passent avec 100 % aux quatre mesures. Le brouillon temporaire
du point d’entrée passe maintenant le compilateur TypeScript navigateur sur
sa copie. Il reste à reprendre ce brouillon sur la version qui importe
`mobile-artwork`, à séparer ses responsabilités selon les limites de taille,
à relire les contrats natifs et à vérifier le comportement et les témoins ERA
sur la version finale avant `preflight`.

Le point d’entrée historique délègue désormais l’attente du document, le
chargement du raccourci de magie et le démarrage de l’affichage à des modules
stricts. Les réceptions de l’état partagent le contrat natif des contrôleurs.
Les 318 tests ciblés passent avec 100 % aux quatre mesures pour le démarrage,
les événements et la persistance. Le point de contrôle `0b201eaa` a été poussé
sur `origin/migration/zero-js-jeu-261229`. Le site reste à `08b83da7`.

`mobile-recruitment` reprend les quantités, le résumé des coûts et la
confirmation par l’état natif de la garnison. Les 297 tests du premier passage
sont verts. Le passage final de 53 tests ciblés couvre le module à 100 % aux
quatre mesures. Le brouillon reprend le démarrage et le portage des portraits.
`mobile-combat-panel` possède le panneau de combat, le sélecteur de cibles,
la prise en compte des préférences de pertes et l’inspection des unités.
Les 286 tests mobiles du dernier passage couvrent ce module à 100 % aux quatre
mesures. `mobile-button-bindings` raccorde les commandes au montage existant.
Le lanceur de boutons conserve son entrée historique. Les 303 tests ciblés
passent avec 100 % aux quatre mesures pour ces deux modules, y compris le cas
d’un appui tardif sur un bouton de défilement des héros.
Le brouillon `/private/tmp/goonk-mobile-entry-261229.d3Pzzs/src/browser/mobile.mts`
reprend cette version et passe le TypeScript strict navigateur. Il reste à
terminer le découpage du point d’entrée et les témoins ERA. Le relais distant a
été poussé jusqu’à `b146f891`.

`mobile-screen-presentations` applique l’état aux écrans et coordonne les
mises à jour de la navigation et des panneaux. Les textes de confirmation
viennent des deux dictionnaires et restent identiques. Les 299 tests ciblés
passent avec 100 % aux quatre mesures pour le recrutement et les présentations.
`mobile-mount-state` regroupe l’état natif et la sélection de l’interface.
`mobile-button-bindings` reprend les mutations de sélection et les ordres
tactiques déclenchés par les boutons. Les 297 tests ciblés couvrent ces deux
modules à 100 % aux quatre mesures. Prochaine action, raccorder les éléments
du montage préparés dans `src/browser/mobile-mount-parts.mts`. Le brouillon et
l’outil de déplacement des références sont conservés dans
`/private/tmp/goonk-mobile-entry-261229.d3Pzzs` et
`/private/tmp/goonk-261229-mobile-state-symbols.mts`.

`mobile-mount-parts` regroupe l’installation de la coque, des surfaces, des
panneaux, du calendrier et des premiers écrans. Les 297 tests ciblés couvrent
ce module à 100 % aux quatre mesures. Les 5 tests du contrat de combat natif
passent. `mobile-battle-display` regroupe l’affichage du combat, les
réorientations et le suivi de la caméra. Les 297 tests du nouveau passage
couvrent ce module à 100 % aux quatre mesures. `mobile-game-views` initialise
les vues de jeu dans le même ordre. Les 297 tests du nouveau passage couvrent
ce module à 100 % aux quatre mesures. `mobile-engine-controls` raccorde les
commandes du moteur, leurs accusés, le pointeur et les notifications. Les 297
tests du nouveau passage couvrent ce module à 100 % aux quatre mesures.
`mobile-playfield` raccorde les gestes du terrain, les images du moteur et le
viewport. Les 297 tests du nouveau passage couvrent ce module à 100 % aux
quatre mesures. `mobile-menus` raccorde les menus, les vues en ligne et la
navigation. Les 297 tests du nouveau passage couvrent ce module à 100 % aux
quatre mesures. `mobile-session` possède le cycle d’état de partie, les
transitions, les suites de mise à jour et l’ouverture de la construction.
Les 297 tests du nouveau passage couvrent ce module à 100 % aux quatre mesures.
`mobile-overlays` raccorde les panneaux d’armée, de recrutement et les
dialogues. `mobile-game-interaction` relie les dernières commandes de carte et
de combat. Les 297 tests du nouveau passage couvrent ces deux modules à 100 %
aux quatre mesures. Le point d’entrée TypeScript et sa composition sont
préparés. Raccorder la génération de `web/mobile.mjs`, contrôler les règles
d’écriture et rejouer les témoins historiques sur le paquet exact.

## Tri des pull requests

Sur 38 PR, 16 ont été fermées avec le remplacement indiqué dans chacune.
Les PR 238 à 240 et 242 à 249 sont intégrées dans `f8051f46`, `dad502f5` ou
`08b83da7`. Les PR 109 et 119 sont remplacées par `42dd311c`, la 113 par
`08b83da7`, et les PR 118 et 131 par `9d4d85fb`. Les branches sont conservées.

Les 22 PR restantes ont un travail distinct ou une équivalence non établie.
Conserver 221, 222, 223 et 225 pour les changements d’interface, 226 et 228
pour la conversion des tests, 123 à 126 et 130 pour les scripts. Les PR 108,
120, 129 et 132 ont des preuves ou variantes de rendu, stockage et multijoueur
distinctes. Les PR 87, 88, 95, 96, 98 et 114 touchent au moteur ou aux preuves
de calcul du combat. La PR 152 garde les réponses DeepSeek à revoir.

## Premier découpage mobile

Le module `mobile-engine-events` reprend le témoin natif existant et traite
les changements d’état au format de la fenêtre moteur. Le module
`mobile-scene-input` fixe le contrat de projection et extrait le branchement
des gestes. `mobile-battle-view` reprend la commande de changement de vue,
ses libellés, son état pressé et son cycle de montage.
`mobile-portrait-battle` reprend le rendu et la projection du combat en
portrait. `mobile-shell-mount` reprend le montage de la coque, l’ancrage du
viewport et la création de la commande de vue de la ville.
`mobile-battle-camera` possède le réglage de la vue, la synchronisation
verticale du moteur et la géométrie peinte. `mobile-pointer` possède l’ouverture
et l’expiration de l’infobulle tactile et transmet les actions moteur.
Le filtrage des transitions rejoint `mobile-engine-events`.
`mobile-scene-layout` rassemble le cadrage de la carte, de la ville et du
combat. `mobile-scene-frame` orchestre les couches de rendu et leur ordre
d’affichage, y compris les reprises après un changement de fenêtre.
Les 81 suites ciblées totalisent 293 tests et les dix sorties atteignent 100 %
aux quatre mesures, y compris après la correction des règles d’écriture.
Les vérifications TypeScript strictes
navigateur et qualité, le lint indexé et la réconciliation G0 passent. Les
60 tests du registre DeepSeek passent. Le lot complet doit encore rejouer
les témoins historiques de `web/mobile.mjs` sur le code exact.

Le point de contrôle `941f9f6d` a été empaqueté dans une copie créée par
`local-check-workspace.mts`. La vérification du site passe sur 11 339
fichiers natifs. Le parcours Chromium `rogue-ambush` passe sans erreur,
avec la récompense de 500 pièces d’or et trois visites de contrôle.
Le rapport est dans `/private/tmp/goonk-261229-mobile-native.ENkJT8/result.json`.
Son SHA-256 est `7f2da6f3055c3ecda9d78d69e79bd8454b8b0653526fdcfee8170eb84cef2745`.
Cette preuve porte sur ce point de contrôle intermédiaire.

`mobile-sheet` reprend le cycle des panneaux natifs et la restitution du
focus. Les 40 tests du contrôle ciblé passent, avec 100 % aux quatre mesures
pour ce dixième module. Le contrat couvre le retour vers une créature du
fort, la réouverture avant la restitution du focus et une commande SVG.

`mobile-orders` conserve le suivi de construction et les effets
d’ouverture des commandes moteur. `mobile-scene-actions` reprend le
glissement, l’appui long, le tracé d’itinéraire et la sélection du combat.
Les 294 tests mobiles et de parcours passent, avec 100 % aux quatre mesures
pour ces deux sorties. Le scénario du verrou de caméra natif couvre le
glissement pendant une action du moteur. Le lint indexé et les deux
configurations TypeScript strictes passent.

Deux sources manuelles du lot initial restent sur 35 tant que les entrées
`web/mobile.mjs` et `web/coi-serviceworker.js` sont présentes. Aucun lot
n’est publié à ce point de reprise.

## Inventaire P07 au point de reprise

- Stockage et installation côté navigateur. `game-storage`, `storage-page`,
  `storage-cleanup`, `autosave`, `recovery-saves` et `saved-games` ont déjà
  des sources TypeScript sous `src/browser`. Les étapes hors ligne s’appuient
  sur `install`, `offline-release` et les parcours `offline-play` de la CI.
- Ponts de stockage côté moteur. `work/vcmi-wasm/lib/html5/opfs-worker.js`,
  `libopfs.js` et `dialogs.js` sont des sources actives. Les preuves existantes
  sont respectivement `opfs-bridge-e2e`, `libopfs-bridge-e2e` et
  `storage-progress-e2e` dans `storage_bridges`. CMake passe `libopfs.js` à
  Emscripten avec `--js-library` et copie le worker et `dialogs.js` dans
  `html5`. `build-site.mjs` copie aussi le worker directement à la racine
  du site. L’entrée native importe `opfsList`, `opfsWrite` et `opfsFlush`.
  Le port doit conserver les symboles et ces deux chemins de construction.
  Le MiniLZ4 voisin est la copie vendored MIT.
- Multijoueur côté navigateur. Les entrées `online-lobby`, `online-login`,
  `hosted-connection`, `hosted-lobby`, `hosted-requests` et
  `hosted-turn-notifications` sont typées. Vérifier leurs parcours de création,
  reprise, invitations et notifications. Le worker Pages reste une frontière
  de notification à typer et à rejouer. Le serveur relève de B01 à B06.

P07 reste ouverte. Le worker Pages est la dernière source JavaScript manuelle
sous `web/`. Les ponts actifs d’Emscripten sont comptés séparément
et restent eux aussi dans le périmètre du jeu.

## Entrée mobile issue de TypeScript

`src/browser/mobile.mts` monte le modèle, les commandes, les vues et la partie.
Le générateur publie `generated/web/mobile.mjs` à l’URL existante. Le
fichier manuel est retiré. Les callbacks du montage gardent l’ordre
d’installation et leurs lectures du runtime sont différées. TypeScript
strict côté navigateur, ESLint ciblé et les cinq tests du contrat natif
paysage passent. Pages et Safari restent sur la référence du début.
Les prochaines preuves sont la couverture du montage généré, la répétition
des témoins natifs source127 et bannières et leur liaison aux fichiers émis
sans changer les preuves ERA historiques. Ensuite pousser le lot exact
en `preflight/`, préparer le worker, les conversions mécaniques P08/P09
et le relais Node pendant la CI.

### Témoins du montage et préparation des lots suivants

Le montage exact `085e08ca` est sauvegardé sur
`origin/migration/zero-js-jeu-261229`. Les 297 tests mobiles et de la
matrice passent, avec 100 % aux quatre mesures des quatre nouveaux modules
émis. Le paquet exact a vérifié 11 339 fichiers natifs et 729 185 242 octets
de transport. Le rejeu Chromium source127 confirme les 500 pièces d’or et
les trois visites de recharge. Les 22 cas actifs de bannières passent avec
le moteur courant en version de sauvegarde 964. Le témoin historique avec
l’archive 0.4.291 produit une sauvegarde 937 que le paquet courant recharge
et enregistre en 964. Les fichiers d’origine et leurs SHA-256 sont intacts.
La révision suivante corrige deux contrôles encore liés à l’ancien fichier,
la structure du code et les références décroissantes. Seul le module émis
des menus diffère de `085e08ca`. Rejouer les témoins sur ce paquet final
avant de rattacher les nouveaux résultats aux 40 sorties et de lancer le
précontrôle et la qualification sur le commit exact de preuve.

Le lot B se prépare dans `/private/tmp/goonk-261229-worker`. Son bundle
classique TypeScript strict compile. Les témoins réseau, hors ligne et
notifications restent à vérifier. La passe gratuite prépare les preuves
dans `/private/tmp/goonk-261229-tools-tests`. Les huit PR historiques ont
été relues. Treize candidats de P09 correspondent encore à un test actif
et trois scripts de P08 ont une version TypeScript proposée. Refaire les
preuves sur la base courante. Aucun nouvel appel DeepSeek depuis les trois
vagues historiques du pilote arrêté.

Pour le relais Node, le point de départ B01 `c6788c6` passe 103 tests et
tous les seuils de la CI en local. La politique de rétention est isolée en
TypeScript sur `bfb4780`, poussée sur
`origin/migration/relay-typescript-261229`. Les mêmes 103 tests passent,
avec 100 % de lignes, branches et fonctions, module nouveau inclus.
Poursuivre les politiques des places et parties. Les deux configurations
Render ont le déploiement automatique désactivé.

Le paquet émis final `962fee77` passe les 25 rejeux Chromium, avec les mêmes
résultats que le premier passage. La preuve
`tests/fixtures/era-gameplay/mobile-typescript-revalidation.json` lie les
40 sorties à l’ancien SHA et atteste le témoin source127, les 23 cas
bannières dont la sauvegarde 937 et le contrôle de l’ancien moteur.
Les trois tests qui vérifient les liaisons ERA passent. La CI lie le rejeu
source127 à la nouvelle preuve sans réécrire la fixture historique. Le
précontrôle puis la qualification vont porter sur le commit qui enregistre
ces preuves. Le dernier déploiement Pages reste `08b83da7`.

Le worker seul passe en Chromium et WebKit la mise à jour depuis le code
publié, le cache hors ligne, l’installation avec relance et les neuf tests
d’empaquetage et notifications. Il reste à rattacher ces preuves et à
terminer son propre contrôle. Le criblage mécanique des 1 240 tests et
outils en `.mjs` ou `.jsx` a identifié 130 candidats sans erreur TypeScript.
Les références de style et la parité d’exécution restent bloquantes.
Le premier module Node a une [CI verte sur `bfb4780`](https://github.com/pikipiki/heroes-goonk-relay/actions/runs/52441748145).
L’extraction des places et durées à `776383e` passe aussi les 103 tests et
les trois seuils Node à 100 % en local.

### Réconciliation de couverture du lot A

Le [précontrôle de `59b001ab`](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52443235066)
passe les suites et la comparaison ciblée. La réconciliation refuse
l’ancien chemin `web/mobile.mjs`, le chemin direct du serveur de prévisualisation
et l’invocation CLI du lanceur de parcours. Le seuil reste à 100 %.
Le même module mobile est suivi à son chemin émis. Un témoin vérifie chaque
branche d’outillage. Les 26 tests ciblés passent et le serveur et le lanceur
atteignent 100 % aux quatre mesures. Les 1 036 tests Node de `59b001ab`
comptent 994 réussites et 42 sauts hérités. Les sorties du jeu et les
preuves natives restent celles du paquet `962fee77`. Repousser le lot en
précontrôle et attendre son succès avant `qualify/`.

Les [trois](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52443279595)
[vagues](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52443554961)
[Flash](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52443817739)
ont livré les 20 réponses demandées en effort `none`. Les artefacts sont
authentifiés et conservés dans `/private/tmp/goonk-261229-deepseek-flash-pilot`.
Deux passes laissent un candidat sans écart d’AST, de types ou de style
au premier filtrage. Vérifier leurs tests et ESLint avant admission,
puis améliorer la demande et le choix des fichiers du second essai.

Le [second précontrôle](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52444591138)
mesure la couverture complète des modules sélectionnés et exécute les
1 036 tests Node Linux sans échec, avec 981 réussites et 55 sauts de la CI.
Il refuse une ancienne entrée active de l’inventaire et deux lignes du
test du serveur. L’inventaire reconnaît désormais l’ancien chemin comme
retiré. La vérification complète du registre et le lint sur la référence
`08b83da7` passent en local. Pousser ces deux corrections et qualifier le
SHA exact dès le précontrôle vert. Le site sert toujours `08b83da7`.

Le lot worker ne modifie aucune des 28 sorties de scripts gelées. Sa
nouvelle entrée de compilation directe est `scripts/build-pages-offline-worker.mts`.
Les tests de notification et d’empaquetage ciblés passent. Le lot C se
prépare dans `/private/tmp/goonk-261229-native`. Emscripten 4.0.23 est
installé et la bibliothèque pthread a été compilée. Le dialogue et le
worker de fichiers partagé passent TypeScript strict dans leurs projets
isolés. Reste à convertir la bibliothèque Emscripten, à câbler les
sorties et à passer la compilation et les parcours natifs.

Le relais Node a 104 tests à 100 % aux trois seuils Node sur les ports
du registre et le routage HTTP/WebSocket. Ses points de reprise sont
`458d881` (B02) et `d90570b` (B03). Le pilote Flash renforcé est lancé
dans `/private/tmp/goonk-261229-deepseek-flash-pilot-v2`.
Quatre tests préparés dans le lot P09 ont conservé leurs neuf assertions
de test, les mêmes titres, leur AST effacé et le lint ciblé.

### Reprise du lot A après la qualification de progression

La [qualification de `bab2de51`](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52446827579)
a été annulée après l’échec du parcours progression en français à 320 px.
La commande de confirmation `99` recevait `[1, 0]` au lieu de `[1, 42]`.
`42` est l’identifiant de la requête du moteur. Le montage TypeScript
transmet maintenant la commande de dialogue sans tronquer ses arguments.
L’assertion du parcours est intacte. Rejouer les preuves de progression et
les témoins natifs liés aux sorties mobiles, consigner leur empreinte et
repartir sur un précontrôle et une qualification du nouveau SHA exact.
`main` sert toujours `08b83da7`. Les branches de préparation des lots B et C
restent `migration/zero-js-worker-261229` et `migration/zero-js-native-261229`.


Six captures de progression (Chromium et WebKit) comparées au SHA publié
`08b83da7` ont zéro pixel différent. Les 25 témoins natifs passent sur le
correctif `02dc4970`, avec le même moteur et les mêmes résultats historiques.
Les nouvelles empreintes figurent dans
`tests/fixtures/era-gameplay/mobile-progression-revalidation.json`. La preuve
précédente et ses empreintes sont conservées. Reprendre le précontrôle,
qualifier le SHA qui enregistre cette preuve, puis vérifier Pages et Safari.


Le [précontrôle du correctif](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52450720278)
exécute les 1 036 tests Node sans échec, puis relève un import de type
intercalé dans `dialog-session.mts`. Tous ses imports de types sont réunis
et la référence baisse de six occurrences. Le code émis et les preuves de
progression restent identiques à `02dc4970`.

Le lot A a passé la [qualification complète](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52452543922)
sur `a01b00ed`. Le commit de publication rattache à Pages la couverture
vérifiée des 1115 modules de ce même arbre applicatif. Pages et Safari
restent à confirmer après publication.

## Point de contrôle de la publication mobile

[Pages](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52455741985) sert `64b93ed`.
L’[essai Safari](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52458915804)
porte sur ce même SHA. La décision de clôture P04 attend son résultat.
Le lot B `f6759f8` a passé son [précontrôle propre](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52458179339).
Le premier passage avait trouvé une suite Node qui ouvrait l’ancien chemin
source du worker. La suite teste maintenant le bundle public injecté et
garde ses assertions. Le lot C est préparé sur `3a3a823`, avec compilation
Emscripten native et témoins de stockage. Attendre la publication du worker
avant de publier ces ponts.

Les trois scripts P08 et 81 suites P09 prêts sont sur
`migration/zero-js-tools-tests-261229`, jusqu’à `79f22e1f`. Le pilote Flash
renforcé a produit quatre conversions validées. Il reste sous le seuil de
15 sur 20. La passe gratuite continue. Les réservations expirées ont été
classées dans le registre sans effacer l’historique. Les conversions
en attente de types ou de références exécutent toujours leurs suites JS.
Les préparations des commentaires sont sur `f65f53a`.

B00 à B06 sont vérifiés sur `9ce5e52`, branche du dépôt privé du relais.
Les [107 tests et seuils Node](https://github.com/pikipiki/heroes-goonk-relay/actions/runs/52457588282)
passent et le [témoin intégré](https://github.com/pikipiki/heroes-goonk-relay/actions/runs/52457160811)
a connecté l’hôte et le joueur invité au vrai moteur Linux. Le port TypeScript
du relais est prêt pour une décision de déploiement distincte.

Les PR #120 et #108 ont été fermées avec les commits de remplacement
`42dd311c` et `b14aed95`, inclus dans la publication UI `f8051f46`.
Les relevés de durée du paquet de référence `08b83da7` ont été authentifiés
et conservés dans `/private/tmp/goonk-261229-p10-baseline`.

La branche `migration/zero-js-tools-tests-261229` est à `08b2983a`. Elle
porte 98 suites P09 et six outils P08 vérifiés, avec les fixtures du
pré-commit réparées. Les seize dernières suites Node conservent leurs
vingt cas réussis et les rapports ERA d’origine. Le relais Node préparé
reste à `9ce5e52`. Pour P10, l’archive authentifiée de la référence
Pages `08b83da7` donne cinq empreintes publiques et 100 secondes pour
l’étape combinant tests et construction du jeu, contre 76 secondes pour
le lot A. Les deux mesures incluent les tests et dépendent du runner.
La reconstruction locale du paquet de référence continue.

P04 est terminée sur `64b93ed`. [Pages](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52455741985)
et le [parcours Safari exécuté](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52458915804)
passent sur ce même SHA. Les PR #221 et #225 ont été fermées avec le
port publié comme remplacement. Le lot B du worker seul `f6759f8`
a commencé sa [qualification](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52461818432).
Après publication B et Safari, qualifier les trois ponts natifs P07.

Les paquets locaux de référence `08b83da7` et du lot A `64b93ed`
vérifient chacun les cinq empreintes publiques attestées par Pages
et leur catalogue de 11339 fichiers natifs. Le JavaScript servi
passe de 496 fichiers et 4 369 022 octets à 532 fichiers et
4 431 384 octets. La comparaison de démarrage locale est en cours.

La mesure P10 de diagnostic compare `08b83da7` et `64b93ed` sur
Chromium 159 en local. Les deux paquets reproduisent leurs cinq empreintes
Pages. Pour les parcours locaux, la construction ajoute uniquement
l’origine de test prévue par la CI. Trois démarrages à froid par version
donnent des médianes de 25,584 s et 25,897 s. Neuf démarrages à chaud
donnent 3,959 s et 4,166 s. La passe avec traces mesure à chaud 3,968 s
et 3,938 s de médiane, avec 460 contre 496 requêtes de script avant
l’arrivée au menu et 579 XHR dans les deux cas. Ces échantillons locaux
sont à comparer de nouveau au paquet final P10. Les traces restent
dans `/private/tmp/goonk-261229-p10-baseline`.

La préparation P08/P09 est à `4c389ca4` avec sept outils et 103 suites.
Les trois dernières suites des PR #226 et #228 gardent leurs vingt cas
Vitest. Le JavaScript émis du moteur de sélection ne diffère pas. Les
1063 fichiers gelés ont été vérifiés octet par octet.

Le worker seul est sur `origin/main` à `538d11f3`. Sa
[qualification](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52461818432)
a validé le code `f6759f8` et la couverture de 1115 modules. Le
[contrôle Pages](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52465086787)
a réussi. Le [parcours Safari](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52467735339)
a réussi sur ce même commit. Le reçu Safari `18123516967` authentifie
le paquet public `0ff55b40fe777dc220cf634cc1d97107cb2c061d0ef1ae026c3ffe815b1a57f4`.
Il reste **0 des 35 fichiers initiaux** et trois ponts natifs du périmètre élargi.

Le [précontrôle](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52467845338)
du lot C est vert sur `882725e3`. La [qualification](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52470530566)
continue sur ce même commit.
Le premier passage a relevé des sorties dépendantes du répertoire
de génération. La racine du générateur est désormais explicite. Le
deuxième a relevé une mesure manquante pour le rapporteur de couverture.
Quatre cas synthétiques exercent le rapporteur à 100 % aux quatre
critères. Les traces CDP du moteur natif et l’archive compilée sont
conservées. Les 1 036 tests Node du passage suivant n’ont signalé
aucun échec. La mise en forme du rapporteur est corrigée et ses quatre
mesures restent à 100 %. Publier C après la qualification sur `882725e3`.

La préparation P08/P09 est à `ba372d31`. Elle comprend 108 suites, les
fixtures converties, onze outils P08 et les règles TypeScript qui
interdisent les minuteurs et les effets React. Il reste sur cette branche
39 sources d’outillage, 88 outils, 1018 tests ou fixtures et 15 prototypes
en JavaScript. Les 1063 fichiers gelés restent identiques. Les derniers
contrôles couvrent la préparation du paquet, le catalogue de couverture
et les archives de preuves ERA. Les PR #123, #226
et #228 ont été fermées avec leurs remplacements vérifiés. Le lot des
commentaires est préparé sur `af179dc4` avec 158 décisions dont l’aperçu
vérifie les empreintes et l’AST. Aucun retrait de commentaire n’a été
appliqué sur cette branche de préparation.

Les trois ponts natifs sont publiés sur `cb86ff7c`. La
[qualification](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52470530566)
est verte sur `882725e3`, avec 1115 modules à 100 % aux quatre mesures.
Le [workflow Pages](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52473923810)
vérifie le commit de publication. Le parcours Safari doit ensuite valider
ce même SHA avant clôture P07. Les témoins natifs et les empreintes des
archives de jeu restent conservés.

La branche des scripts et tests est alignée sur cette publication.
La préparation web, la façade Vitest, la fixture des dialogues de
campagne, deux générateurs de cartes et le thème isolé de l’Observatoire
ont leurs preuves locales. Le candidat ESLint est différé par le contrôle
des règles d’écriture. Le premier lot P08/P09 attend encore son volume
de qualification. C01 est préparé sur `4414e9f3` avec neuf retraits et
un AST identique. Pour C03, 140 autres commentaires ont un aperçu valide
sans liaison ERA repérée, et 18 ont une liaison à vérifier avant retrait.

## Clôture de P07

`cb86ff7c90b643835ba5b23c0d4b9dceca58f736` a passé [Pages](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52473923810)
et le [parcours iPhone Safari](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52477415632).
Le reçu `18127775339` est lié à ces deux exécutions. Son ZIP a
l’empreinte `f6dd132b4b68335164241cff9691fa4eca92ea66065a26b27d12ac0c22b4f071`.
Le paquet public testé a l’empreinte
`3524dada2f4bf63f0ae31fdd91690140a6017ea3ba1f5df414e923bedbf18efa`.

Le stockage du navigateur est en TypeScript dans `game-storage`,
`storage-page`, `storage-cleanup`, `autosave`, `recovery-saves` et
`saved-games`. Le worker Pages est émis à l’URL `/coi-serviceworker.js`.
Son lot séparé a couvert l’installation, la mise à jour, les réparations
du cache hors ligne et les notifications. Les trois ponts natifs ont leurs
sources TypeScript, la compilation WASM native et les témoins
`opfs-bridge-e2e`, `libopfs-bridge-e2e` et `storage-progress-e2e`.
`online-lobby`, `online-login`, `hosted-connection`, `hosted-lobby`,
`hosted-requests` et `hosted-turn-notifications` sont typés.
La qualification C a validé les parcours hébergés. Le relais Node
est préparé et vérifié séparément sur `9ce5e52`.

Le lot C laisse **0 des 35 fichiers initiaux**, et aucun des trois ponts
élargis en JavaScript manuel. Le registre ne trouve aucune source
manuelle du jeu dans `src/`, `web/` ou le dossier des ponts natifs.
Les 1063 fichiers gelés ont les mêmes octets qu’au point de départ.

Le premier lot P08/P09 contient 150 conversions et laisse 1136 fichiers
actifs dans son inventaire. Son candidat corrigé `a37027f74` suit le
[précontrôle](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52479544326). Le lot suivant prépare Storybook
sur `3e9cfa9b9`. C01 est conservé sur `4414e9f32`, C03 et P10 restent
en préparation. Les 15 PR ouvertes conservées ont des changements dont
le remplacement exact reste à établir.

Le lot P08/P09 est maintenant sur `43940630a`. Le [précontrôle](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52480589426)
a validé ses suites et ses quatre partitions. La réconciliation de
couverture est en cours. Les contrôles précédents ont fait corriger les
chemins de preuves de parcours, le lancement isolé du relanceur, le
sélecteur d’archive et le rattachement ERA du test binaire. Les fichiers
gelés et leurs empreintes sont conservés.

Le deuxième lot est sauvegardé sur `4aa89c1d3`. Son décorateur
Storybook passe en TSX et les imports relatifs des parcours disposent
des déclarations officielles installées avec le verrou Playwright.
La revue C01 est à `984c239de` avec dix retraits préparés. Le paquet
P07 et les durées produites par Pages ont leurs artefacts authentifiés
pour la comparaison P10. Continuer la qualification du premier lot
avant toute publication suivante.

Le précontrôle `52480589426` a validé toutes les suites du premier lot,
puis relevé neuf modules insuffisamment mesurés. Un témoin vérifie les
chemins d’archives ERA vers les sources typées. Cinq outils sont mesurés
dans leurs sous-processus réels et trois modules sont mesurés avec Node
et c8. Les huit mesures natives à 100 % aux quatre critères proviennent
du [workflow 52483763491](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52483763491)
sur `eccb7952e`. L’artefact `18129835053` a l’empreinte
`afd273652eaa9963cbfc735baeffac9dab3569f88a871f3b19522c5a6b867967`.
Elles sont rattachées au candidat `1c1b67871` dans le registre. Son
précontrôle reprend avant qualification et publication.

La réconciliation du [précontrôle 52484145648](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52484145648)
a validé 1116 modules aux quatre mesures. Le lint de trois fichiers
de preuve est corrigé sans changer les huit sources liées à leurs reçus.
La reprise d’une source dans le rapport natif est maintenant liée à son
propre chemin, même en cas de ZIP partagé. Le précontrôle du candidat
`6c5dcf5f` suit le [workflow 52485520574](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52485520574).
La publication P08/P09 attend la qualification de ce même commit.

Le deuxième lot est à `07639624`. Les trois fixtures de navigateur
conservent leurs AST exécutables, les 72 cas de matrice, le parcours
hors ligne et les empreintes des captures stables. Deux autres
fixtures restent en JavaScript à ce stade. Le parcours de mise à jour
mobile attend un appel de combat court et reçoit cinq paramètres.
La comparaison du recrutement attend un nom accessible avec virgule
et reçoit le nom suivi du coût. Les deux écarts existent sur la
référence JavaScript. Les tests et leurs assertions sont conservés.
Le réexamen des imports de types implicites a réduit le nombre de
diagnostics pour 54 fichiers. Aucun port supplémentaire ne passait
encore tous les contrôles de cette passe.
C03 est préparé sur `2d800370` avec 88 décisions retirées dans 45
sources actives après transfert en ADR. La référence passe de 909 à
821 et les 63 cas gardent 60 réussites et trois cas ignorés.

Le candidat `6c5dcf5f` a passé le [précontrôle](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52485520574).
Les suites et la couverture de sa [qualification](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52486744396)
sont vertes. Les parcours restent en cours. Leur succès sur ce SHA
est requis avant d’épingler la preuve dans le commit Pages.

Le deuxième lot est aligné sur le candidat du premier et poussé
sur `2e3c918d`. Le constructeur de page rejoint les ports vérifiés.
Son AST et les octets HTML sont identiques, les 15 cas ciblés gardent
leurs résultats et les quatre mesures du module atteignent 100 %.
Le filtre mécanique contrôle désormais le texte formaté. Sur 1132
candidats, la passe avant ce dernier contrôle avait trouvé huit
fichiers stricts au lint, vérifiés ensuite contre leurs cas de
référence. Le témoin Linux de campagne attend le nouveau checkout
incluant les en-têtes natifs. C03 sur `07dc2371` prépare 104 retraits
au total après C01. Les 28 cas du stockage et du viewport passent
sur les mêmes AST avant et après les 16 derniers retraits.

Le deuxième lot est poussé jusqu’à `522a7980`. Son inventaire compte
1126 fichiers actifs encore en JavaScript. Le lanceur de campagne
garde son cas natif réel sur Linux sous les deux sanitizers. Le
[rejeu 52488401437](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52488401437)
a contrôlé les deux versions sans cas ignoré. Les 120 cas du
commandant et de la taverne puis les 96 cas du marché et les cycles
du dock gardent leurs résultats sur Chromium et WebKit. Les 1063
fichiers gelés sont identiques à leur référence.

Les deux fixtures d’équipement et de compagnon sont en cours de
validation dans `/private/tmp/goonk-261229-tools-tests`. Leurs AST,
le type strict et le lint sont vérifiés. La référence a passé ses
192 cas. Le rejeu après port écrit ses résultats dans
`/private/tmp/goonk-261229-tools-second-troop-henchman`. Ne pas
intégrer ces deux fichiers si ces résultats divergent. Les essais
d’annotation en bloc des contrats Playwright et des tableaux de
tuples n’ont dégagé aucun autre port complet.

Les PR #125 et #126 restent ouvertes. Leur logique de validation
diffère du programme historique et le port demandé conserve l’AST.
La PR #130 prépare ces preuves et la #152 conserve des réponses
DeepSeek pour un autre composant. Aucun remplacement n’a été
validé pour ces quatre PR.

Le premier lot a comparé 4680 écrans une fois chacun sur
`6c5dcf5f`. Son dernier contrôle a échoué ensuite car le checkout
partiel omettait le sélecteur d’archive TypeScript. Le correctif
`4d2e9013` inclut les scripts aux deux chemins de checkout. Les
16 tests de contrat passent. Le [précontrôle 52491155557](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52491155557)
est lancé, avec suivi conditionnel de la qualification, puis de
Pages et Safari. `origin/main` reste à `cb86ff7c`.

Le deuxième lot est poussé jusqu’à `68ad505b`. Il conserve les
192 cas des fixtures d’équipement et de compagnon et les six cas
de transition de la matrice. Avec les 150 conversions du premier
lot, il compte 163 ports préparés depuis P07. Il reste sur cette
branche 1123 fichiers actifs en JavaScript, dont 38 sources
d’outillage, 86 outils, 988 tests ou fixtures et 11 prototypes.

Le précontrôle de `4d2e9013` est vert. La
[qualification 52492400395](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52492400395)
suit ce même commit. Le suivi conditionne la publication à sa réussite
et la clôture du lot aux preuves Pages et Safari. Le deuxième lot est
poussé sur `ddbe3e833`. Les huit cas ciblés du filtre AST et du lint
mécanique passent. Le parcours des cartes hébergées a passé le type
strict, le lint et l’équivalence d’AST. Le
[rejeu 52492725380](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52492725380)
sur `b48853c91` vérifie le moteur Linux, les données versionnées et
l’égalité des sorties entre les deux entrées. Il précède le port du
fichier dans le deuxième lot. L’inventaire reste à 1123 au point de
reprise tant que ce port est en qualification ciblée.

Le deuxième lot est poussé jusqu’à `a62a73f1e` avec 18 conversions.
Son inventaire compte 38 sources d’outillage, 86 outils, 983 tests ou
fixtures et 11 prototypes encore en JavaScript, soit 1118 fichiers.
Les 1063 fichiers gelés gardent leurs octets. Les cinq cas Vitest DOM
du calendrier, du scénario, de la rotation et de la sauvegarde
automatique passent avant et après. Le rejeu Linux
[52493041614](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52493041614)
a démarré les mêmes 286 cartes dans les deux versions, avec deux
échecs historiques identiques. Son artefact `18131569705` est
authentifié. La déclaration des deux constantes de capture stable
répare l’inventaire AST des commentaires dans ce deuxième lot.
La [qualification du premier lot](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52492400395)
reste en cours. `origin/main` sert encore le lot P07 `cb86ff7c`.

La qualification [52492400395](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52492400395)
sur `4d2e9013` est verte, avec les comparaisons terminées. Le
premier lot de 150 ports a été poussé sur `main` à `de1051787d9843698747b9153cb5a3436f00ac4a`.
La [publication 52497103698](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52497103698)
et le reçu Safari restent à vérifier.

La priorité P08 à P10 passe à DeepSeek Flash. Le transport privé
`2077ce1` impose zéro réservation ouverte avant le prochain
envoi et réconcilie chaque vague. Le répartiteur privé `d0f82c3`
prépare les deux corrections de tous les refus. Les 37 tests du
registre passent. La [première vague de sept helpers](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52496837538)
utilise déjà le mode faible avec les diagnostics et signatures du
compilateur. Le pilote de 20 tests suivra les helpers. La cible
est 16 réussites et la porte des vagues de 50 est de 15 réussites.
Le deuxième lot conserve ses 20 ports préparés sur `f518289f`.

Les six lots d’architecture demandés après P10 sont dans la file
d’attente du point d’entrée. Leur exécution attend la clôture et la
publication vérifiée de P08, P09, C01 à C04 et P10. La publication
en cours et le pipeline DeepSeek restent le chantier actif.

Après P10, la priorité du sixième lot est précisée dans la file
d’attente. Elle couvre les neuf suppressions de `web/` et les
contournements qui fragilisent les tests actifs, avec toutes leurs
assertions conservées. Les 1063 fichiers gelés et les anciens
`id-length` restent hors de ce nettoyage.

Le premier lot P08/P09 est qualifié et poussé sur
`de1051787d9843698747b9153cb5a3436f00ac4a`. La
[publication 52497103698](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52497103698)
a passé la porte de couverture, Vitest, le lint et l’architecture.
La vérification du paquet se poursuit avant le reçu Safari.

Le second lot est poussé sur `48c0d26d` avec 20 ports préparés et
1116 fichiers actifs encore en JavaScript. Les contrats des signaux,
de la temporisation, de la reprise et des commandes utilisateur
sont disponibles. Aucun fichier gelé n’a changé. Le reviewer
refuse les offres qui cassent les appelants TypeScript. Le registre
privé `b6e7b20` garde les reçus, la limite de huit envois et les
deux corrections. Les 38 tests du registre passent.

La première vague de sept helpers a déroulé ses deux corrections.
La vague de huit helpers utilise une sortie plus grande et sa
[correction 52498988683](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52498988683)
est active. Le pilote de vingt fichiers est préparé dans
`/private/tmp/goonk-261229-deepseek-flash-v3/pilot-twenty.json`,
avec 107 tests de référence verts, 152 diagnostics TypeScript et
94 références de types. Le suivi
`start-pilot-after-helpers.sh` déclenche le pilote après
réconciliation si aucun helper ne reste à rejouer. Un helper
admissible exige le rejeu avant le pilote. Reprendre le même suivi
tant que la correction est active.

Le premier lot P08/P09 est publié et vérifié sur
`de1051787d9843698747b9153cb5a3436f00ac4a`. Les
[Pages 52497103698](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52497103698)
et le [contrôle Safari 52500457728](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52500457728)
sont verts. Le reçu Safari réel `18127775339` du rejeu
[52477415632](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52477415632)
est réutilisé après authentification. L’empreinte publique commune
est `3524dada2f4bf63f0ae31fdd91690140a6017ea3ba1f5df414e923bedbf18efa`
et celle du pilote Safari est
`7d52acb0a3634c8477c30a6f3566a94b18623e3d4006f0c5b98c63a3c533d891`.
Le reçu et l’empreinte Pages sont vérifiés dans
`/private/tmp/goonk-261229-tools-first-final-live/verified-reuse.json`.
Le premier lot retire 150 fichiers et laisse 1136 fichiers actifs.
Reprendre ce commit publié dans la branche du deuxième lot.

La correction DeepSeek `52498988683` attend cinq réservations
ouvertes à 10 h 24 UTC. La première échéance admissible est à
11 h 16 UTC si les reçus restent absents. Le job GitHub reste
actif. Seul l’ancien lanceur local a été remplacé par le suivi
de ce même job, puis de l’unique correction restante si nécessaire.
Le harnais privé `fdf63c1` conserve le compte de réservations,
le délai d’échéance et les 39 tests verts. Le pilote attend
toujours ces helpers et un registre vide.

La branche `migration/zero-js-tools-second-261229` est poussée sur
`4b711715`. Les contrats de la matrice navigateur et de l’équipement,
la revue des rapports TAP et l’inférence des tables Vitest sont vérifiés.
Les 78 tests d’équipement, les 100 scénarios de référence des fixtures
et les 16 cas de l’inférence passent. Le projet qualité strict passe.
Le registre a encore cinq réservations sans reçu admissible au dernier
contrôle. Le lanceur du pilote pointe désormais vers `fdf63c1` et attend
l’issue de la correction et le rejeu des offres admissibles. La passe
mécanique gratuite sur les tests actifs est en cours. Ses résultats et
le rejeu du pilote sont dans `/private/tmp/goonk-261229-deepseek-flash-v3`.
La branche publiée reste `de105178`. L’architecture après P10 reste
intégralement en attente.

Reprendre le deuxième lot depuis `d8f8155ba` sur
`migration/zero-js-tools-ready-261229`. La branche `migration/zero-js-tools-second-261229`
conserve les deux ports sûrs par AST arrêtés par les témoins historiques.
Les [témoins du candidat](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52504432383)
et le [rejeu sur main](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52505345376)
s’arrêtent sur les mêmes sélecteurs du bâtisseur et du recrutement.
Les 13 tests ciblés, le projet qualité strict et les 1063 fichiers gelés
sont vérifiés. Le pilote révisé a 20 fichiers, 104 cas verts, 143
diagnostics, 92 contrats et sept suggestions. Il attend toujours la
réconciliation de la correction `52498988683`. Aucune publication
n’a été déclenchée pour le deuxième lot.

La correction `52498988683` est réconciliée et ses trois réponses
exploitables ont été relues. La revue n’a admis aucun helper. Le
[dernier tour 52509029371](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52509029371)
est actif sur `28ffc068`. Le prochain pilote utilise `d592937`, qui
contrôle l’observation des règlements successifs et conserve les
écritures historiques, avec 41 tests privés verts. La pause entre
écritures suit les [règles de débit GitHub](https://docs.github.com/en/graphql/overview/rate-limits-and-query-limits-for-the-graphql-api).
Le suivi local attend ce dernier tour, puis le pilote révisé de 20
fichiers et son rejeu automatique. La branche de reprise du lot est
`af80ba88b`. La publication reste sur `de105178`.

Le dernier tour `52509029371` a encore une réservation ouverte lors de
la lecture authentifiée. L’échéance exacte est le 29 décembre à
12 h 17 min 44 s UTC. Le job et les suivis locaux restent actifs.
Une vague suivante est préparée gratuitement dans
`/private/tmp/goonk-261229-deepseek-flash-v3/vague50-en-attente.json`,
avec 50 fichiers et 248 cas de référence verts. Les preuves locales
par suite TAP et Vitest sont dans les dossiers `next-fifty-baseline`,
`next-fifty-extra-baseline` et `next-fifty-wide-baseline`. La sélection
écarte les défaillances de référence et reste soumise au seuil du pilote
avant tout envoi. La branche de reprise reste `af80ba88b`.

Le dernier tour `52509029371` est terminé. Une offre sur huit passe
le strict et le lint. `screen-identity-cases` conserve son AST et ses
onze cas de contrat. La branche de preuve
`migration/zero-js-screen-identity-proof-261229` est à `68e745a76`.
Le [témoin weekly-roster](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52519300812)
est en cours. Les sept autres helpers sont différés.

La dépendance du pilote à ce témoin a été contrôlée sur 41 modules
locaux. Les 20 fichiers sont indépendants. La
[première vague du pilote](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52519442091)
a démarré sur le registre `d592937`. Le dossier `pilot` contient les
paquets scellés. Le client poursuivra avec des groupes de huit après
rapprochement, puis le rejeu sous Node 22 et Vitest vérifiera le seuil.
La branche de reprise du deuxième lot reste `af80ba88b` jusqu’au
résultat du témoin.

Le deuxième lot est poussé sur `3bb403f5d`. Le témoin d’identité a
passé 32 comparaisons sans écart et 224 vérifications sur Chromium
et WebKit. Son reçu est vérifié sur `68e745a76`, face à `de105178`.
La synthèse G2 globale signale les variantes non rejouées et restera
à contrôler lors de la qualification complète. Le lot a maintenant
21 ports préparés et 1115 fichiers actifs. Les diagnostics d’écart
AST et les contrats de test vérifiés sont disponibles pour les
corrections du pilote. Les deux premières vagues sont réconciliées
et la troisième est en cours. Un candidat mécanique de chargement
a passé son rejeu et reste hors de l’arbre pendant le pilote.

Le second lot est poussé sur `7d04d2b4c` avec 27 ports préparés
et 1109 fichiers actifs encore en JavaScript. Le pilote Flash a
livré 5 ports sur 20 après deux corrections. Le sixième port du
commit vient de la passe mécanique de la suite de chargement.
Le strict et le lint sont verts. Les 48 cas Vitest et le cas Node
conservent leurs résultats et les 1063 fichiers gelés restent intacts.

Le [nouvel essai 52524676177](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52524676177)
couvre 20 fichiers distincts et 45 cas de référence. La demande
révisée précise les écarts d’AST qui entraînent un refus et conserve
le régime de deux corrections. Les preuves sont dans
`/private/tmp/goonk-261229-deepseek-flash-v3/pilote-reessai`.
Rejouer les candidats admissibles puis appliquer le seuil de 15
avant de préparer une nouvelle sélection de 50. La publication
vérifiée reste `de105178` avec 1136 fichiers actifs.

La branche de reprise avance sur `7b22bc6a0` avec 28 ports et
1108 fichiers actifs. Les quatre cas d’autorisations d’équipement
conservent leurs résultats et leur AST. Ce port relu après deux
corrections est compté séparément des 5 réussites du premier pilote.
La passe mécanique vérifie désormais les exports de types des
modules déjà importés. Les 33 tests ciblés, le strict et le lint
passent. La [troisième vague initiale du nouvel essai](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52526049946)
est partie après le rapprochement des deux premières. La prochaine
sélection de 50 est distincte de l’essai et ses 393 cas de référence
sont verts. Elle reste conditionnée au seuil de 15.

La branche de reprise est poussée sur `1fc2b1269`. Les cinq
contrats de préférences, cible DOM et résumé gardent leur AST.
Les projets stricts et leurs 19 cas ciblés passent. Le harnais
revérifie les offres au format canonique. Le nouvel essai
compte sept candidats initiaux et 20 cas réussis. Une huitième
offre doit recevoir ses deux corrections, à l’issue du client
principal, à cause de sa longueur après formatage. Les détails et
le lanceur sont dans
`/private/tmp/goonk-261229-deepseek-flash-v3/resume-formatted-pilot.py`.
Le client principal a engagé le groupe de corrections
`52526662430`. Le lot est à 28 ports préparés et 1108 fichiers actifs.

La branche de reprise est poussée sur `e240d2523` avec 42 ports
vérifiés et 1094 fichiers actifs. Les 14 ports de ce point de
contrôle ont 33 cas Node et deux cas Vitest à l’identique.
Les 1063 fichiers gelés, le strict et les contrôles du hook sont
vérifiés. Le [rattrapage](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52529209988)
prolonge le nouvel essai pour une seule offre. Le score connu est
13 sur 20 et son maximum est 14. La troisième sélection est
distincte des essais précédents et sa passe mécanique a contrôlé
20 fichiers. Le prompt `0996691` précise le type de retour d’une
flèche et l’usage des contrats actualisés. Ses 41 tests passent.
Le lanceur
`/private/tmp/goonk-261229-deepseek-flash-v3/run-troisieme-essai-when-ready.sh`
démarre après le rattrapage réconcilié. Les 136 cas de référence
sont prêts pour son rejeu. La publication reste `de105178`.

Le rattrapage de formatage s’est terminé après deux corrections.
Le deuxième essai confirme 13 ports Flash sur 20 et 33 cas Node.
Le port DOM de reliquat reste compté séparément. Le
[troisième essai Flash](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52530110331)
est lancé sur 20 fichiers distincts après réconciliation. Sa
passe mécanique a évalué les 20 fichiers et ses 136 cas de
référence sont verts. Le lanceur a scellé le premier groupe
avec `0996691` et garde le rapprochement entre groupes.
Les preuves locales sont dans `troisieme-essai`.
Le lot reste poussé sur `e240d2523` avec 42 ports.

La branche de reprise est poussée sur `7b137da8b`, avec
42 ports et 1094 fichiers actifs. Les contrats des règles
de balisage et de restriction ont débloqué trois offres à
AST identique. Les 74 cas ciblés et le strict passent.
Le troisième essai a lancé sa
[dernière vague initiale](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52531499775).
La nouvelle sélection de 50 est distincte de ses 20 fichiers
et conserve 219 cas de référence. Le lanceur local
`run-vague50-when-qualified.sh` n’envoie les demandes qu’après
au moins 15 réussites rejouées. Le format par extraits est prêt
sur `a9af759`, avec 43 tests privés et les mêmes contrôles
d’AST, de format, de strict et de lint. Il est disponible pour
un prochain essai si le troisième reste sous le seuil.

La branche de reprise est poussée sur `655293e0b` avec 51 ports
et 1085 fichiers actifs. Le troisième essai Flash se termine à
neuf réussites sur 20. Les 94 cas des neuf ports, le strict et
le contrôle des 1063 fichiers gelés passent. Le
[quatrième essai par extraits](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52535172265)
est actif sur 20 autres fichiers et 75 cas de référence, après
la passe mécanique. Son harnais `a9af759` garde les 43 tests
privés verts. Son lanceur est
`run-essai-par-extraits-when-needed.sh` dans le dossier de
preuves local. Rejouer son résultat après deux corrections au
maximum et construire une vague de 50 distincte si le seuil de
15 est franchi. La publication reste `de105178`.

La branche de reprise est poussée sur `f4aa6097a` avec 51 conversions
et 1085 fichiers actifs. Les réconciliateurs, les témoins historiques
et les annotations mécaniques ont leurs contrôles verts. Les
65 fichiers de référence qui manquaient dans la copie clairsemée
sont matérialisés avec leurs octets Git. Les onze suites récupérées
passent leurs 33 cas. Les fichiers gelés restent identiques.

L’essai par extraits dispose de cinq ports provisoires, avec
32 cas rejoués. Une réservation du
[groupe 52537579522](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52537579522)
reste ouverte. Si le reçu reste absent, sa classification est
admissible à 16 h 08 min 38 s, heure de Paris. Le lanceur du
pilote reste actif et attend le rapprochement. Le lanceur de
la vague de 50 attend le seuil de 15. Le lanceur
`run-essai-avec-diagnostics-when-needed.sh` prépare la suite
dans le cas contraire. Son dossier local
`essai-avec-diagnostics-prepare` contient 20 autres fichiers,
54 cas de référence et sept suggestions mécaniques partielles.
La passe gratuite a évalué les 20 fichiers. Le harnais
`993d234` garde ses 44 tests verts. La publication sur `main`
reste `de105178`.

Le port du témoin des aptitudes du commandant est poussé sur
`a86217d6c`, avec 52 ports préparés et 1084 fichiers actifs.
Le contrat décrit les champs lus par le calcul d’aptitude.
L’AST du modèle après effacement, le strict navigateur, le lint
et le cas Node du test porté passent. Les preuves exactes sont
dans `reliquat-commander` sous le dossier Flash. Continuer le
rejeu de l’essai par extraits après rapprochement du registre.

## Seuil d’ouverture révisé et première vague de 50

Les neuf réussites et les 94 cas du troisième essai ouvrent les
vagues au nouveau seuil de huit sur 20. La vague préparée compte
50 fichiers distincts et 161 cas de référence. Elle utilise des
offres par extraits, les diagnostics TypeScript exacts au premier
appel et 16 séries d’annotations mécaniques. La passe gratuite
est terminée. Le lanceur `run-vague50-seuil8.sh` authentifie la
réconciliation du groupe 52537579522 avant tout nouvel envoi.
Les anciens lanceurs locaux de l’essai et du seuil de 15 ont été
arrêtés. Le workflow distant et tous ses reçus restent en place.

La branche P09 `048fb709a` compte toujours 52 ports et 1084
fichiers actifs. Les 112 cas de la fixture mobile, 18 cas visuels,
85 cas des règles de visibilité et les cinq cas du mécanisme
d’import de types sont verts. Préparer la vague suivante et
mettre de côté les fichiers qui bloquent après deux corrections.

La branche P09 `598591804` contient les cinq premiers ports
rejoués du quatrième essai et le témoin Wayfarer de la passe
gratuite. Les 33 cas sont identiques. Le lot totalise 58 ports
et laisse 1078 fichiers JavaScript actifs. Les 1063 fichiers
gelés sont identiques à leur référence. Les tests de la
déclaration d’expérience ERA passent avec 77 réussites et les
six sauts existants.

Le premier dossier de 50 en attente compte 190 cas de référence,
après remplacement du port mécanique. Le second compte 354 cas.
Le lanceur `run-vague50-suivante.sh` attend le rejeu de la première
vague et authentifie son dernier rapprochement. Le dossier
`vague50-lot-suivant` contient les témoins et diagnostics.
Le reçu du groupe initial sera relu séparément afin de préserver
le résultat des corrections déjà envoyées.

Les trois sélections courantes ont été recoupées avec les lots
scellés des essais plus anciens. Treize dossiers déjà envoyés ont
été remplacés. Les sélections finales comptent 166, 194 et 266 cas
de référence, avec une passe gratuite sur chacun des 150 dossiers.
Le lanceur de la troisième sélection attend la deuxième. Les
contrats ERA, React et visuels sont poussés sur `bf445e94d`.
Le groupe 52537579522 continue à rapprocher sa réservation.

## Reprise du matin

Les trois lanceurs séquentiels restent actifs. Dans
`/private/tmp/goonk-261229-deepseek-flash-v3`, le script
`consigner-vagues-nocturnes.py` attend leurs résultats rejoués.
Il intègre sur la branche P09 avec les contrôles stricts et le
hook Git, puis pousse la fiche sur `relay/zero-js-261229`.
Chaque dossier `reponses` conserve les numéros GitHub dans
`tour-*-vague-*/run.json`, les verdicts et les tests exacts.
Le fichier `integration-poussee.json` enregistre les deux commits.

Vérifier ces preuves et le dernier relais avant tout nouvel
envoi. Si un groupe est encore ouvert, attendre sa réconciliation.
Après deux corrections, différer les échecs et travailler les
contrats communs. Qualifier et publier le lot groupé après
vérification de ses diffs et de son code exact. La version
publique de référence est toujours `de105178`.

À 16 h 09, heure de Paris, le groupe 52537579522 est réconcilié
et le registre atteste zéro réservation ouverte pour son reçu.
Le [groupe 52548910163](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52548910163)
est le premier de la vague de 50. Sa révision scellée est
`a2ea6a75c580108121cfb562126d3c94d0731409`. Le rejeu des huit
offres du groupe ancien ne confirme aucun port supplémentaire.
Leurs diagnostics restent disponibles dans
`essai-par-extraits-prepare/rejeu-corrections-groupe-2`.
Les deux vagues suivantes et la consolidation sont en attente
des preuves de la première vague.

Le [troisième groupe initial](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52550598238)
a échoué à l’écriture de sa réservation. Les huit empreintes
scellées étaient absentes du registre authentifié, sans
réservation ouverte. Le même arbre a repris en avance rapide
sur le [groupe 52551212185](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52551212185),
avec ses huit réservations réglées. Le
[quatrième groupe](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52551995538)
est parti. La première passe confirme un port et six cas sur
les trois premiers groupes. Les autres réponses feront leurs
corrections dans la vague.

Le lanceur privé `c68a85d` a 53 tests verts. Il reprend un échec
d’écriture seulement si son journal et le registre prouvent que
les requêtes scellées n’ont acquis aucune réservation. Les
contrats et les revues déjà scellés sont réutilisés à la reprise.
Le script de consolidation conserve ses commits locaux avant
le push et vérifie chaque référence distante.

La quatrième sélection `vague50-lot-quatrieme` contient
50 dossiers distincts et 141 cas de référence. Les quatre
vagues totalisent 200 fichiers et 767 cas de référence.
Leurs lanceurs attendent les reçus authentifiés et les
rejeux de la vague précédente. Le consolidateur traite
les quatre dossiers et pousse la branche et le relais
après chaque vague.

Le script `qualifier-lot-nocturne.py` attend 150 ports dans
le lot. Il vérifie la référence publique et les 1063
fichiers gelés, puis lance `preflight` et `qualify` sur
la même révision. Les identifiants sont dans
`qualification-nocturne.json`. La relecture exacte et la
publication restent les étapes qui suivent un contrôle vert.

À 16 h 37, le [septième groupe initial](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52554290887)
contient les deux dernières demandes initiales de la première
vague de 50. Trois ports ont passé le rejeu indépendant, dont
la vérification du manifeste du jeu et deux témoins ERA. Les
sources restent en place jusqu’à la fin des deux tours de
correction. Le lanceur privé `f901442` passe 54 tests. Il reprend
la lecture d’un workflow GitHub interrompue en conservant le
même numéro d’exécution et la même révision scellée. Les quatre
vagues et le consolidateur restent en cours. Les diagnostics
mécaniques des outils P08 sont en préparation séparée.

Les 50 premières offres ont été reçues. Le
[premier tour de correction](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52554812883)
est lancé. Le lot de travail `e49525fc4` conserve ses 58 ports.
Il actualise les preuves G2, le catalogue des parcours et les
déclarations de types lors des déplacements. Les 39 cas ciblés
et le TypeScript strict sont verts. Le consolidateur redémarré
vérifie le catalogue quand un port cité y change de chemin.

Pour P08, `preparation-p08-outils/selection-50-outils.json`
contient les 50 outils avec 54 suites de référence distinctes.
Leurs offres sont dans `offres-p08-preparees.json` et correspondent
aux sources Git. Elles attendent un lanceur qui rejoue les témoins
de chaque outil. Quatre autres outils ont des importateurs gelés
et exigent de préserver ces anciens chemins. Aucune offre P08
de cette sélection n’a été envoyée.

Le lanceur `run-p08-apres-vagues.sh` attend l’intégration poussée
de la quatrième vague P09. Il vérifie la révision, les 50 sources
suivies et le dernier reçu réconcilié avant tout envoi. Le lanceur
`preparation-p08-outils/attendre-rejeu-p08.sh` attend ensuite les
offres réconciliées et rejoue leurs témoins sur la branche locale
`migration/zero-js-tools-p08-261229`, dans
`/private/tmp/goonk-p08-rejeu-261229`. Il conserve les verdicts
dans `reponses/outils-rejoues.json` avant toute intégration.
L’essai du lanceur sur le port mécanique de la capture d’écran
confirme l’AST effacé, le lint, le strict et les dix mêmes cas.
Cet essai est distinct des offres et n’a modifié aucun fichier
suivi de la branche.

La branche de travail `e48c5f037` porte les contrats natifs et les
reçus ERA. L’AST effacé et le cas Node du port Wayfarer sont
identiques. Le contrôle ERA passe avec huit cas verts et le saut
existant des sources TUM externes. Le consolidateur inclut les
reçus après un rejeu identique et vérifie l’inventaire. Le port
des machines de guerre n’est pas intégré. Le paquet local bloque
la version JavaScript avant le menu, avec des refus CSP lors du
second essai Chromium. Les deux déclarations partagées ont passé
le strict et le témoin de réception des états du moteur.

Le rejeu suivant a utilisé l’origine exacte autorisée par le
paquet local. Les deux scénarios de machines de guerre passent
sur Chromium avant et après le port. Le TypeScript strict et
15 cas du lanceur et du workflow passent. Le lot est poussé sur
`1f4cad301` avec 59 ports et 1077 fichiers JavaScript actifs.
Le suivi de qualification recalcule ce nombre à partir des
registres des commits exacts. Son seuil reste à 150 ports.

À 17 h 04, cinq ports et 14 cas de la première vague ont été
rejoués à l’identique. Deux ports ERA proviennent du premier
tour de correction. Le [deuxième tour](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52559283760)
traite les 45 offres restantes. Le consolidateur attend le rejet
ou l’acceptation finale avant de déplacer les sources.
Le commit `e575db334` ajoute les types du helper de services
natifs et maintient le lot à 59 ports. Les trois autres vagues P09,
le lancement P08 et son rejeu restent en file.

Le commit `e90c9bf81` prépare le pré-commit aux ports P08. Les
deux extensions conservent les mêmes commandes et le hook
refuse toujours un contrôle en échec. Le checkout isolé P08 a
avancé à ce commit. Le rejeu d’essai de la capture d’écran
conserve dix cas et déplace également l’entrée de couverture.
Le relevé `preparation-p08-outils/references-hors-imports.json`
contient les 230 références à vérifier hors imports statiques.

Le lanceur privé `b2b51e1` recalcule les diagnostics et signatures
au départ de chaque vague en file et conserve l’instantané pour
les reprises. Ses 55 tests passent. Les demandes déjà scellées
gardent leurs entrées d’origine. Le
[troisième groupe du dernier tour](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52560867694)
est lancé.

La branche de travail `ea8a1bce3` porte le contrat des Dragonlings.
Le port mécanique conserve exactement ses deux cas Node, dont
la vérification native UBSan. Il sera retenu après clôture si
la vague ne l’a pas déjà validé. Le brouillon plus large des
propriétés de créatures reste dans `contrat-proprietes-era`.
Il révèle deux erreurs strictes dans une suite déjà portée et
reste différé pour préserver son code exécutable.

Le rejeu indépendant a vérifié les reçus des trois premiers
groupes du dernier tour. Deux ports ERA supplémentaires ont
passé le strict, le lint, l’AST effacé et les mêmes cas Node.
Sept ports DeepSeek et 20 cas sont vérifiés en avance sur la
clôture. Le consolidateur inclut le port mécanique des
Dragonlings si DeepSeek ne l’a pas déjà validé. Il conserve
ses deux preuves Node avec le lot et indexe aussi les importateurs
actualisés par le préparateur. Le test du plan confirme que les
changements locaux préexistants restent hors de l’index.

Le quatrième reçu du dernier tour a permis de rejouer les dix
cas de `i18n-ui` à l’identique. Huit ports DeepSeek et 30 cas
sont vérifiés. Le plan préalable avec le port mécanique des
Dragonlings couvre neuf fichiers. Il ne trouve aucun importateur
à modifier ni aucun import depuis les archives.
Le [cinquième groupe](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52562651485)
poursuit la réconciliation. Le brouillon des variantes d’équipement
est différé dans `contrat-equipement-variantes`. Les 37 cas ciblés
passent, mais le brouillon révèle des entrées volontairement
incomplètes dans les tests sans débloquer de port mécanique.

La vague `vague50-seuil8` a rejoué 9 ports et 32 cas à l’identique.
Le port des Dragonlings provient du rejeu mécanique après typage du contrat.
Le lot compte 68 ports et 1068 fichiers JavaScript actifs.
Les reçus GitHub vérifiés vont de `52548910163` à `52563520828`.
Les autres offres restent différées avec leurs diagnostics.
Poursuivre les vagues et qualifier le lot groupé avant publication.

Le commit `608fb1d65` a passé le strict, le contrôle d’inventaire
ERA et le pré-commit. Une seconde indexation avait échoué sur un
ancien chemin déjà supprimé dans l’index. Le consolidateur garde
désormais ce retrait déjà indexé, et la reprise a poussé le commit
exact sans refaire les offres ni le port. Le
[premier groupe de la deuxième vague](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52564091711)
est lancé avec son instantané `contrats-0.json`.
La passe gratuite actualisée des trois vagues en attente n’a
trouvé aucun nouveau port mécanique. `main` reste à `de105178`.

Le commit `225c316d4` intègre le témoin ERA des coûts de créatures
après le rejeu exact de ses deux cas. TypeScript, lint et le
contrôle de l’inventaire ERA passent avec le saut préexistant
des sources TUM externes. Le lot totalise 69 ports et laisse
1067 fichiers actifs. Le lanceur privé `7f40a44` ajoute la syntaxe
de boucle validée aux nouvelles vagues. Les 55 tests vérifient
la conservation du texte scellé lors des reprises.

Le premier port de la deuxième vague passe les deux cas du
Dragonling de rouille grâce au fichier `344.cfg` de la révision
TUM locale `120d8a6`. Le vérificateur de rejeu utilise un registre
local des empreintes pour retrouver les témoins nécessaires.
Les six suites sources ainsi couvertes passent leurs 19 cas
sans saut. La publication sur `main` reste à `de105178`.

Le commit `730665dbc` type le contrat partagé de validation des
imports. Le test issu de la première vague préserve son AST
exécutable et ses sept cas Vitest. Le strict et le lint passent.
Le lot compte 70 ports et laisse 1066 fichiers JavaScript actifs.
Il reste 39 fichiers différés de la première vague. Continuer le
rejeu des groupes réconciliés de la deuxième vague.

Le correctif du reviewer `d6d955892` reconnaît les commentaires
TypeScript susceptibles de neutraliser un diagnostic. Trois offres
de contrôle confirment les refus à leur position exacte. Le texte de
fixture de `scripts-check-comments-100` atteint le strict et le lint
et reste différé. Le TypeScript strict et le pré-commit passent.
Le cinquième groupe de la deuxième vague a rejoué les trois cas du
combat vertical. Les deux ports vérifiés jusqu’ici restent en attente
de consolidation. Sur 174 autres fichiers examinés, dix suites Node
franchissent le filtre statique. Neuf passent leurs 53 cas sans saut.
L’archive `AmeCre.pac` de la révision TUM locale `120d8a6` correspond à
l’empreinte de l’inventaire ERA. Ses neuf cas passent, dont la
comparaison octet pour octet. La dixième suite attend une preuve native
Linux avec Boost. Compléter la sélection après les vagues déjà scellées
et la sélection P08.

La revue des entrées en ligne de commande écarte `build-ui.mjs` et
`normalize-tum.mjs` de l’envoi P08. Leurs gardes testent leur ancien
nom et un port de types seul les empêcherait de démarrer sous `.mts`.
Les outils de contrôle du masquage natif et de revue de la dissimulation
les remplacent, avec 25 cas rejoués à l’identique. La sélection conserve
50 outils et 54 suites distinctes. Avant intégration, traiter les 24
références aux commandes externes relevées pour dix de ces outils dans
`references-commandes-p08.json`.

Le rejeu P08 applique ces 24 substitutions sur la copie de contrôle
en vérifiant chaque fichier d’appel par son empreinte et sa ligne.
La vérification ciblée confirme les 24 changements de chemin, la
syntaxe des scripts shell concernés et le refus de lignes modifiées
entre-temps. La revue d’intégration devra inclure les appelants.
Les 50 réponses initiales de la deuxième vague sont réconciliées.
Deux ports ont été rejoués. Le
[premier groupe de corrections](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52569526919)
reprend les 48 autres avec leurs diagnostics. Les reçus des cinq
premiers groupes seront relus à mesure qu’ils seront rapprochés.

Le commit `667bd1014` reprend le test de syntaxe des modules publics
après ses deux corrections. Le contrat Node `readdirSync` précise
les noms récursifs lorsque l’encodage est omis. Les variantes Buffer
et Dirent ont aussi été vérifiées sous Node 22 et TypeScript strict.
Le port passe l’AST effacé, le lint et le même cas Node sans saut.
La branche compte 71 ports et 1065 fichiers actifs. Les 1063 fichiers
gelés restent intacts. Le premier groupe de corrections de la deuxième
vague confirme aussi les deux cas du Dragonling féerique avec le
témoin TUM vérifié. Ce port attend la consolidation de la vague.

La revue statique des 137 suites qualité restantes de la réserve
retient trois suites d’échanges de héros. Leurs 35 cas Vitest passent.
La prochaine sélection dispose ainsi de douze suites et 88 cas verts
sans saut. Les écarts de syntaxe et de lint des autres suites sont
conservés pour le tri après les vagues déjà scellées.

Le rejeu P08 à `667bd1014` confirme les dix cas de `screen-capture-process`
après déplacement du module, de ses imports et de sa référence de
couverture. La copie de contrôle est revenue propre. Ce candidat gratuit
sort de l’envoi DeepSeek et sera rejoué après la troisième vague, qui
référence encore son témoin. Le contrôle réactif du masquage prend sa place
dans la sélection, avec deux suites et 55 cas rejoués à l’identique. P08
compte 50 offres payées prévues, un port mécanique et 55 suites distinctes.
Le nouveau contrat `readdirSync` est fourni à 34 outils et retire six
diagnostics à `build-site`.

Le commit `f74fa2796` précise les deux champs natifs de l’armée, le
premier résultat garanti par `getAllByRole` et les fiches historiques
sans identifiant. Le strict passe et les neuf suites utilisatrices
exécutent leurs 37 cas sans saut. La mesure sur sept suites JavaScript
retire 30 diagnostics à trois d’entre elles. Les déclarations sont
disponibles pour les prochains paquets DeepSeek qui les importent.
Les compteurs restent à 71 conversions préparées et 1065 fichiers actifs.

Le contrat des échanges `f1f5eda45` précise la paire d’origine et
laisse les sélections DOM optionnelles. Les 111 cas de 19 suites
passent. Le port mécanique du témoin de renvoi après un changement
de propriétaire conserve son AST et son cas Vitest à l’identique.
La branche compte 72 conversions et 1064 fichiers actifs. Les 1063
fichiers gelés sont intacts. Les cinq premiers groupes de corrections
de la deuxième vague n’ajoutent qu’un port rejoué, le Dragonling féerique.
Attendre le rapprochement du sixième groupe avant le dernier tour.

La passe gratuite actualisée des 25 suites utilisatrices des contrats
d’armée et d’échange ne trouve aucun autre port prêt. Le rejeu P08
attache désormais son commit de départ et les empreintes des fichiers
avant et après le port, y compris les appelants et la couverture.
Sur `f1f5eda45`, les dix cas de `screen-capture-process` passent et
la preuve couvre cinq chemins. `verifier-empreintes-p08.py` vérifie
le checkout avant application ou l’index après application. L’essai
refuse une empreinte modifiée et un index resté au code d’origine.

Le premier tour de corrections est réconcilié. Les trois ports déjà
rejoués totalisent sept cas. Leur intégration anticipée sur la copie
isolée de `f1f5eda45` vérifie le TypeScript strict, les deux reçus ERA
et les empreintes des onze chemins concernés. Le rejeu complet de
l’inventaire passe neuf cas sans saut, avec l’archive TUM vérifiée.
La copie est revenue propre. La preuve se trouve dans
`vague50-lot-suivant/reprise-anticipee-integrable/preuve.json`.
Le [dernier tour](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52574234584)
traite les 47 offres restantes et garde les sources en place jusqu’à
la consolidation finale.

Le commit `167ff826b` décrit les bonus des artefacts par leur type.
Le témoin de l’Orbe du chaos conserve son AST effacé et son cas Node.
Les sept cas ciblés et les neuf cas de l’inventaire ERA passent sans
saut. L’empreinte historique du témoin reste liée au port TypeScript.
La branche de préparation compte 73 ports et 1063 fichiers JavaScript
actifs. Les 1063 fichiers gelés restent intacts.

Le commit `9f11b46a6` reprend le témoin de changement de propriétaire
d’armée après deux corrections. Les premiers boutons de la grille sont
décrits par le contrat des fixtures. Les signatures locales sont effacées
sans changer l’AST. Le strict, le lint et les deux cas Vitest passent.
La branche compte 74 ports et laisse 1062 fichiers JavaScript actifs.
Le deuxième groupe du dernier tour DeepSeek ajoute le témoin de la
Corne des Abysses avec trois cas Node à l’identique, sans saut. Il attend
la consolidation avec les trois autres ports rejoués de la vague.

Le commit `05c186cac` porte le témoin du défilement des sorts. Son
contrat localise les déclarations et précise le résultat d’une page
non vide. Le JavaScript émis est identique octet pour octet. Les deux
cas Node, les 29 cas des suites du livre et les onze cas du registre
des parcours passent. Le lot compte 75 ports et 1061 fichiers actifs.

Le deuxième lot atteint 76 ports et 1060 fichiers JavaScript actifs
sur `d115c3af3`. La fixture de combat mobile précise le premier élément
de sa liste par défaut. Les 79 cas des 23 suites utilisatrices passent,
ainsi que le cas exact du témoin migré de résurrection et TypeScript strict.
Les 34 fichiers différés de la première vague attendent la reprise.
Réconcilier la deuxième vague puis consolider ses offres validées.

Sur `aa903e884`, le contrat des adversaires de la fixture mobile
retire 24 diagnostics sur les 19 offres examinées. Les 79 cas des
23 suites utilisatrices et TypeScript strict passent. La sélection de
la troisième vague intègre les diagnostics actualisés pour deux offres.
Le lot compte toujours 76 ports. Le sixième groupe de corrections
de la deuxième vague poursuit sa classification.

La vague `vague50-lot-suivant` a rejoué 4 ports et 10 cas à l’identique.
Le lot compte 80 ports et 1056 fichiers JavaScript actifs.
Les reçus GitHub vérifiés vont de `52564091711` à `52578626018`.
Les autres offres restent différées avec leurs diagnostics.
Poursuivre les vagues et qualifier le lot groupé avant publication.

La troisième vague a démarré sur le groupe `52579468420` après
réconciliation du dernier groupe de la deuxième vague. Le port du
témoin des mises à jour hors ligne, repris après deux corrections,
atteint 81 ports et laisse 1055 fichiers actifs sur `24fab513d`.
Les quatre cas du témoin sont identiques et les 22 cas hors ligne
passent. Reprendre le suivi de la troisième vague avant qualification.

Sur `f05ddd899`, deux contrats acceptent l’absence explicite déjà gérée
par les implémentations. Les 16 cas Node passent et la transition
navigateur est émise à l’identique. Le premier groupe de la troisième
vague ne livre aucun port admissible. Le rejeu anticipé de l’appui long
valide son cas unique. Garder la source en place pour la troisième vague
et consolider le témoin après ses reçus. Les 1063 fichiers gelés ont
été comparés depuis `08b83da7` sans différence.

Sur `9b691b823` et `3d235802a`, la passe mécanique infère les tableaux
alimentés par des éléments typés et transmet ses propositions au
préparateur DeepSeek. Sur 100 candidats, 16 ont moins de diagnostics
de tableaux implicites que dans la passe précédente. Trois offres
de contrôle passent de 73 à 51 diagnostics avec 16 annotations.
Les 27 cas ciblés, le strict et le pré-commit passent. Le lot reste
à 81 ports. Les deux premiers groupes de la troisième vague ne
livrent aucun port admissible. Le groupe `52581102661` est lancé.

Sur `00f9c2c41`, les contrats des notifications et de l’horloge
ramènent les diagnostics des 17 suites de notifications de 434 à 384.
Les 21 suites utilisatrices passent, soit 102 cas, dont les 75
cas communs de référence. Le strict et le pré-commit passent.
Les trois premiers groupes de la troisième vague ne livrent
aucun port admissible. Le quatrième groupe `52581938282` est lancé.
Poursuivre les rejeux par groupe avec les signatures actualisées.

Le lanceur P08 rejoue désormais ensemble les outils acceptés après
leurs preuves individuelles. Il combine les changements d’imports,
de commandes et de couverture, compare les cas et noms des témoins
communs, puis contrôle les empreintes de l’état vérifié. Le rejeu
réel avec `screen-capture-process` a retrouvé ses dix cas et les cinq
empreintes de son rejeu individuel sur `f1f5eda45`. La preuve locale
`preparation-p08-outils/rejeu-groupe-exact/reponses/lot-groupe-rejoue.json`
a pour SHA-256 `ac0a5c5d4f580ddbcd8f41348db3a50e4de66530ee307158839c736bd49a6ed7`.
Le checkout de preuve est propre. La revue groupée de plusieurs outils
attend les offres P08. Le quatrième groupe de la troisième vague ne
livre aucun port admissible. Le groupe `52582820184` poursuit les envois.

Sur `ce9c11e63`, deux tests de contrôle du masquage passent avec
leurs 63 cas exacts, 131 cas complémentaires, le strict et le lint.
Le lot compte 83 ports et laisse 1053 fichiers JavaScript actifs.
L’examen de 93 suites a retrouvé 37 témoins verts avec 328 cas
admissibles. Les 37 avaient déjà été soumis. Continuer les reprises
sur ces preuves et suivre le sixième groupe `52583555167`.

Sur `e99866883`, deux suites de caractérisation des règles de masquage
natif et React conservent leurs 55 cas et leur AST exécutable. Le strict
et le lint passent. Le lot totalise 85 ports et laisse 1051 fichiers
actifs. La première revue du sixième groupe a rencontré l’inventaire
entre le déplacement des tests et leur indexation. Après indexation,
la reprise du reçu existant a validé le cas unique de l’appui long
sans nouvel envoi. Le septième groupe `52584323356` est lancé.
L’appui long attend la consolidation de la troisième vague.

Sur `eaf6bd2c4`, deux suites de politique d’interaction ESLint sont
migrées. Elles conservent 19 cas et le même AST exécutable. Les
154 cas complémentaires, TypeScript strict et le lint passent.
Le lot compte 87 ports et laisse 1049 fichiers JavaScript actifs.
Poursuivre la réconciliation du septième groupe de la troisième
vague puis ses corrections, avec les mêmes portes de validation.

Sur `3aac7d63a`, le témoin des services React conserve trois cas
exacts. Les 11 cas des suites services, menu de jeu et combat, le
strict et le lint passent. Le transfert de la référence de lisibilité
du test de politique d’interaction, omis dans son premier commit,
est enregistré. Le lot totalise 88 ports et laisse 1048 fichiers
actifs. GitHub confirme que le groupe `52585054682` est en cours.

Les 17 scripts actifs hors de la première sélection P08 ont été
réévalués sur `3aac7d63a`. La passe gratuite isole le candidat
`publish-campaign-media.mjs`, dont la validation du manifeste JSON
reste à résoudre. Les gardes CLI et les importateurs gelés restent
à traiter. Les 19 suites Vitest ciblées passent leurs 59 cas.
Les 17 suites Node recensent 115 cas, dont 113 passent après
rejeu avec l’archive TUM locale vérifiée. Les deux cas du témoin
d’habitats attendent ce checkout comme voisin du dépôt de contrôle.
Les diagnostics et preuves locales sont dans
`preparation-p08-outils/reste-sources-p08-*`. Le premier groupe de
corrections de la troisième vague ne livre aucun port admissible.
Le groupe `52586024970` est lancé. Aucun nouvel envoi P08.

La copie de contrôle du commit `3aac7d63a` a rejoué les cinq cas
du témoin d’habitats, dont les deux cas précédemment sautés. Un lien
dans la copie a fourni le checkout voisin TUM vérifié. Le lanceur a
retiré la copie propre après exécution. Le manifeste local des
17 suites Node contient les 115 cas, tous verts et sans saut. Les noms
concordent avec le premier passage. La preuve se trouve dans
`preparation-p08-outils/reste-sources-p08-temoins-par-suite/manifest.json`,
SHA-256 `b8527a7fd7ef50b924b7b080cb127652bdbfaf73c9cf055c0921c25f2f02d711`.
Les 59 cas Vitest de référence sont verts. Les témoins sont prêts pour
le rejeu P08 à réception des offres. La troisième vague tourne.

Sous Node 22.23.5, les deux expressions de garde recopiées de
`build-ui` et `normalize-tum` se déclenchent sur les anciennes
commandes simulées par alias. L’import reste inactif. Un lanceur
TypeScript a aussi déclenché les deux gardes avec les anciennes
entrées absentes, grâce au premier argument historique du script.
La preuve locale `preparation-p08-outils/compatibilite-cli-dRRiZL/`
contient le résultat `lanceur-node22.tsv`, SHA-256
`b7a4c480a857b5944becdc4423bd68c6794fb2dcc60740b7958265c56d40f84f`.
Le port strict reste ouvert pour l’accès au résultat esbuild et
les entrées JSON de normalisation. Les vrais scripts et leurs
commandes suivent leur configuration de départ. Le troisième
groupe de corrections continue. Les deux premiers n’ont livré aucun port.

Le candidat `build-ui.mts` précise le résultat d’esbuild pour la
sortie MUI déclarée. Le reviewer valide le strict, le lint et l’AST
effacé. Sur une copie du commit `3aac7d63a`, le lanceur retrouve
le texte `MUI runtime: 1036677 bytes` et les cinq fichiers générés
octet pour octet. Huit cas Vitest sont identiques et le projet
qualité passe. La preuve locale est dans
`preparation-p08-outils/candidat-build-ui/` avec `comparaison.json`
SHA-256 `eaee7e72ca53b11db51c9202568310aee595f205cfa5aedb7c2822dda1fabdfd`.
Le projet scripts strict passe sur le code actuel, mais échoue avec
le candidat sur les déclarations MUI `CollapseProps` et `FadeProps`.
Vérifier le rattachement au projet UI et les appelants avant intégration.
Le quatrième groupe de corrections DeepSeek `52587495485` tourne.

Sur la copie de contrôle de `3aac7d63a`, rattacher `build-ui.mts`
et `build-design-system.mts` au projet UI résout le conflit MUI.
La liste des fichiers contrôlés confirme les deux scripts et la
déclaration de sortie esbuild dans le projet UI. Les options de
compilation sont identiques avant et après. Les trois projets
scripts, UI et qualité passent, ainsi que les huit cas Vitest
avec les mêmes noms et résultats. Le rapport `projets-verifies.json`
du dossier de preuve précédent porte le SHA-256
`0b93b6bff3ab0ebdf941200cccd5e57f666742875d430f880eca23b176475343`.
Vérifier la commande active et le choix de l’entrée de build selon
la révision archivée avant d’intégrer le port P08.

Sur la copie de contrôle de `3aac7d63a`, `npm run build:ui` appelle
le lanceur `.mts` sans ancien fichier. Le lanceur fournit à la garde
interne le chemin historique, ce qui conserve l’AST exécutable du
module migré. Les cinq sorties et les huit cas restent identiques.
Les trois projets TypeScript passent. `commande-verifiee.json` porte
le SHA-256 `ca81b1d89a56e54ea7ceb8cc84b1d69e4d081a195239cd22de1e641b8fc86bea`.
Le brouillon `references-visuelles.patch` choisit les entrées dans
la révision archivée. La copie du préparateur a reconstruit deux
archives de fixture, l’une avec le chemin JS et l’autre avec les
trois fichiers TS. Ce contrôle de sélection ne lance pas un build
graphique sur les fixtures. La syntaxe du script shell passe.
Rejouer les témoins visuels existants lors de l’intégration P08.
Les six premiers groupes du premier tour de corrections DeepSeek
n’ajoutent aucun port admissible. Le groupe `52589517095` est lancé.

Le correctif `port-groupe.patch` du candidat build UI s’applique
sur `3aac7d63a`. Il contient le port, ses appelants, les archives
visuelles et le transfert de l’unique ancienne suppression `id-length`
vers le chemin TypeScript. Le lint indexé confirme l’acceptation du
renommage. Le strict passe dans les trois projets et les 20 cas
Vitest conservent leurs noms et résultats, dont 12 cas d’archives.
Aucun chemin gelé ne figure dans le correctif. Le SHA-256 du patch est
`c8245e18938893181709c3ae13caa7e74a6276a764e7ebad4576a94fd5f2c943`.
Le rapport `port-groupe-verifie.json` porte le SHA-256
`03784fcd6ae18f3e06d5e5792692762eddab4f6369ebd720c34565148127d3f0`.
Rejouer le correctif sur la base du lot P08 lors de son intégration.
Le premier tour de corrections DeepSeek est clos. Le dernier tour
reprend 49 offres à partir du groupe `52590092743`. Le témoin d’appui
long demeure le seul port validé de cette vague à ce stade.

Le port `build-ui` est disponible sur GitHub dans
`migration/zero-js-build-ui-261229`, commit `574de8c85`.
Le lint indexé, le format, les trois projets TypeScript stricts,
les 20 cas existants et les cinq fichiers générés identiques sont
vérifiés. Cette branche descend de `3aac7d63a` et compte 1047
fichiers JavaScript actifs après retrait de `build-ui.mjs`.
Le commit suivant `92140ca8e` corrige les 17 diagnostics reproduits
sur la base du lot, dont deux références en baisse. Le contrôle
global des signaux et le projet qualité strict passent. Les 65 cas
des 12 suites du harnais gardent noms et résultats sous Node 22
avec `TMPDIR=/private/tmp`, chemin canonique pour la couverture c8.
`harnais-correction-verifiee.json` porte le SHA-256
`da008edbce04a28cec8ac2827db09d8d8babb6d4aa52f87a1888f1ffcb6be046`.
Intégrer les correctifs sur le lot à qualifier après la consolidation
DeepSeek, puis vérifier le commit exact. Aucun fichier gelé n’est
modifié. Les reçus du dernier tour existent jusqu’au groupe
`52591613236` à ce point de reprise.

Le reçu `52590092743` est réconcilié avec zéro réservation ouverte.
La revue des huit réponses donne un port admissible, celui de
`tests/quality/import-guard-edges.test.mjs`. La réponse authentifiée
conserve ses sept cas, son AST effacé et les portes strictes et lint.
Le reçu local du rejeu se trouve dans
`rejeu-anticipe-import-guard-edges/deepseek/valides.ndjson`, SHA-256
`7b8bc9c59efcd7f0eeb73628300de5a9119339cb1ea9bd064fd00e15d7c2c7dd`.
Garder ce port pour la consolidation de la troisième vague.

Les lanceurs locaux `replay-pilot.mts`, `rejouer-outils.mts` et
`consigner-vagues-nocturnes.py` sélectionnent la configuration Vitest
de la révision, avec `.mts` sur le lot actuel. Le rejeu P08 à blanc
sur `f1f5eda45` confirme les dix cas de `screen-capture-process` et
les cinq empreintes du manifeste groupé. La preuve se trouve dans
`preparation-p08-outils/rejeu-config-vitest-mts/reponses/lot-groupe-rejoue.json`,
SHA-256 `ac0a5c5d4f580ddbcd8f41348db3a50e4de66530ee307158839c736bd49a6ed7`.
Le préparateur P09 en cours garde ses reçus. Réutiliser le lanceur
corrigé lors des relectures et de la consolidation.

`normalize-tum` n’a aucun importateur gelé identifié. Son garde CLI
a été rejoué, mais les lectures JSON5 sont encore non vérifiées et
leurs objets mutés. Une annotation qui promet la forme de ces entrées
ne satisfait pas le contrat strict. Retenir la validation d’entrée
comme point bloquant du port à AST identique et poursuivre le lot.

La passe mécanique P09 a migré les fixtures `cave-builder-qualification-states`,
`mobile-upgrade-states` et `qualify-town-recruitment-states` sur
`e2779ee06`, poussé dans `migration/zero-js-build-ui-261229`.
Les exports et l’AST effacé sont identiques. Les trois appelants et
les sources des parcours G2 suivent les nouveaux chemins. Les 45 cas
des cinq suites de registre, le strict, le lint et le contrôle global
des signaux passent. La branche de préparation compte 1044 fichiers
JavaScript actifs. Aucun fichier gelé n’est modifié.
Les preuves locales se trouvent dans `reprise-mecanique-fixtures-parcours`.
`exports-verifies.json` porte le SHA-256
`1c40905eeb0d521045723f58f36f9685290664bc514e547276becccea5d13413`.
`registres-verifies.json` porte le SHA-256
`a48b5f254990cd0daa3832d0c8482fff6872ebc508429034afed9450022e6c49`.
Les parcours navigateur restent à vérifier à la qualification, car les
exécutables Chromium et WebKit sont absents de la copie locale.
Les quatre groupes suivants du dernier tour, `52590880160`, `52591613236`,
`52592500995` et `52593221122`, ont été relus après rapprochement
des 32 reçus avec leurs demandes scellées. Aucun port supplémentaire
n’a passé les contrôles. Les deux derniers groupes restent à rejouer.

La vague `vague50-lot-troisieme` a rejoué 2 ports et 8 cas à l’identique.
Le lot compte 90 ports et 1046 fichiers JavaScript actifs.
Les reçus GitHub vérifiés vont de `52579468420` à `52594954442`.
Les autres offres restent différées avec leurs diagnostics.
Poursuivre les vagues et qualifier le lot groupé avant publication.

La quatrième vague tourne depuis le groupe `52595527146` sur la
branche P09. Le port P08 de `screen-capture-process` est poussé
sur `7007df212`. Les 32 cas passent, dont 16 cas de partitionnement
qui exercent l’observateur du comparateur via le nouveau chemin.
La preuve `candidat-screen-capture/tests-verifies.json` porte
le SHA-256 `ac4a56c3cc1dc4dcdc948cbdad90491ea5b166870fe6dc026606c5575039154c`.
Le rejeu groupé mécanique retrouve le port, six empreintes et 26 cas
sur `f1f5eda45`. Le rapport local `rejeu-capture-avec-observateur/reponses/lot-groupe-rejoue.json`
porte le SHA-256 `0dd02028311e0524f66f3d0a3922f92cd2f137846aa4f981d371c96080c90130`.

La branche `migration/zero-js-build-ui-261229` réunit sur `a4bf30b9f`
la troisième vague et les ports préparés. Le compteur exact donne
95 ports et 1041 fichiers JavaScript actifs. Les 79 cas ciblés passent
sans saut, ainsi que le strict scripts, UI et qualité, le lint et les
signaux. Aucun des 1063 chemins gelés n’a changé. Le rapport
`candidat-screen-capture/lot-combine-tests.json` porte le SHA-256
`600cf58ac34ce8525551f7859fbe91252b2aa116a20b322bddf3c41a3297f453`.
Reprendre la quatrième vague puis les scripts P08 et dédupliquer le
port mécanique de capture à la réunion des branches. La passe gratuite
sur les 115 autres fixtures candidates n’a ajouté aucun port admissible.

Le rejeu P08 écrit `lot-groupe-contenu.json` avant le manifeste
des empreintes. Le lanceur local `appliquer-outils-verifies.py` vérifie
le commit exact, les empreintes avant et après, les chemins gelés
et les fichiers suivis avant toute écriture. Sur `f1f5eda45`, le
contrôle a appliqué les six fichiers du port de capture. Il a refusé
une seconde application sur le checkout modifié et un contenu altéré.
La copie est restée propre après le contrôle. Le manifeste local
`rejeu-contenu-p08-exact/reponses/lot-groupe-rejoue.json` porte le
SHA-256 `39ed0461ae87bbb56c246d86845c2d160ef9c15b760c91cd7e580079a8279e2c`.
La preuve `rejeu-contenu-p08-exact/application-verifiee.json` porte
le SHA-256 `2a2f04b92ca976ae3fc87e2d127bfa8ff59e4aa103dd7e0897a5fc84cfb997f4`.

Les deux premiers groupes de la quatrième vague ont été relus après
rapprochement de leurs 16 réponses. Seul `era-learning-stone` passait
les contrôles initiaux. Les deux cas passent sous Node 22.23.5 sur
Linux sans saut et le TAP correspond. Le type inféré du résultat de
JSON.parse reste `any`. Le port est différé. Le rapport local
`revue-premiers-groupes/rejeu-linux-controle-verifie.json` porte le
SHA-256 `39d432a55dc8436fb6973de7ac9ed4f31e1bff933f8b14a260cfb27f5e7ac286`.
Docker Desktop a été arrêté après le rejeu, alors qu’aucun conteneur
n’était actif. Le contrôle des usages non sûrs s’applique désormais
aux candidats `tests/*.test.mts`, sur `a1ce89cf4` dans la branche
P09 et `adc0424ec` dans la branche de préparation. Les onze cas,
TypeScript strict et le lint indexé passent. Aucun envoi ni reçu
n’a changé. Poursuivre la quatrième vague depuis le groupe `52598051766`.

Les témoins JavaScript d’expérience des banques et des habitats
passent leurs six cas sans saut sur une copie de `a1ce89cf4` avec
le checkout TUM local authentifié. Le manifeste `node-fixtures.json`
lie les six entrées du témoin des banques à leurs empreintes et
alimente le rejeu de la quatrième vague. Le témoin des habitats
cherche le checkout comme voisin de la copie de contrôle.
Les reçus `52597191662` et `52598051766` ont donné un port admissible,
`era-henchmen-ai-no-actor`. Le cas Node passe de façon identique,
sans saut. `revue-groupes-3-et-4/valides.ndjson` porte le SHA-256
`f7e147a23fd98831e2a1a1850cdcfa355fe885031d56c1a7815d7236ade11cd0`.

Pour les témoins Linux suivants, utiliser GitHub Actions. Docker a
été fermé après les essais locaux. La copie du dernier essai de
campagne ne contenait pas la dépendance `zod`, et ses résultats ne
constituent pas une preuve de parité. Le [rejeu ciblé 52600283117](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52600283117)
tourne sur `9a0f8e479`, branche `ci/p09-linux-witness-261229`.
Il installe les dépendances épinglées, vérifie le code du parent
`a1ce89cf4` et conserve les TAP des deux suites. Garder ce workflow
sur sa branche de preuve. Le lot et son contrôle complet restent
séparés de ce rejeu ciblé.


Le [rejeu Linux 52600283117](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52600283117)
est vert sur `a1ce89cf4`. Les deux suites d’origine passent leurs
trois et cinq cas sans saut. L’archive GitHub vérifiée porte le
SHA-256 `03f9dddb7ed55f97121575c613cb451131dbabbc216e56a54235cbed62240c90`.
Rejouer les ports dans GitHub Actions lorsqu’ils seront prêts.

La préparation `1bc698cf1` intègre deux ports P09 de la quatrième
vague et compte 97 ports pour 1039 fichiers JavaScript actifs.
Les trois cas Henchmen et améliorations de rang huit passent après
retrait des fichiers JavaScript, avec le même AST et les mêmes
noms. Les douze cas avec l’inventaire ERA passent sans saut avec
le checkout TUM local. La résolution des empreintes réutilise la
transition historique déjà enregistrée et vérifie les empreintes
du départ et de l’arrivée. Les empreintes inconnues sont rejetées.
Le correctif partagé est poussé sur `1aded72d9` pour la consolidation
P09. Dédupliquer les deux ports lors de la réunion des branches.
Le premier groupe de corrections DeepSeek est lancé sous `52601172397`.


La préparation `a31c8a131` ajoute le témoin binaire des calculs
Henchmen et compte 98 ports pour 1038 fichiers JavaScript actifs.
Le lint indexé, le format et TypeScript qualité passent. Les trois
derniers témoins ont été rejoués sur la révision combinée, après
retrait des trois fichiers JavaScript. Les cinq cas gardent leurs
noms, résultats et AST exécutable. Le rapport local
`vague50-lot-quatrieme/rejeu-apres-retrait-3-ports.json` porte le
SHA-256 `b170fa9cb42ecca05487d4a14e404d9594899b6e6d3b736d36b82c5ace2503cb`.


La cinquième vague P09 est prête dans `vague50-lot-cinquieme`. Elle
compte 50 sources distinctes et 292 cas de référence. Les sources
envoyées correspondent exactement à `de105178` sur la branche publique.
La passe mécanique ne donne aucun port supplémentaire dans cette
sélection. Le lanceur `run-cinquieme-vague-apres-p08.sh` attend le
reçu réconcilié du lot P08 et revérifie les sources avant d’envoyer
les candidats. Le SHA-256 de `candidats.json` est
`e662c8d63d3399b0d0e31776847e0dff992eb42c7756f2197d1f507f0760dfda`.
Les portes de rejeu et de qualification restent requises.


La préparation `ccc6438b3` ajoute le témoin d’affichage du mithril
avec le même AST et les deux cas verts après retrait du JavaScript.
Elle compte 99 ports pour 1037 fichiers JavaScript actifs. Les
reçus `52601172397`, `52601904173` et `52602527133` ont été
réconciliés. Le contrôle `verifier-rejeu-apres-retrait.py` a été
vérifié sur trois suites Node et deux suites Vitest déjà portées.
L’audit groupé attend l’intégration de la quatrième vague. La
consolidation de la cinquième est en file après le rejeu de ses offres.


Le harnais Playwright est poussé sur `e16280a6f`. Sur 101 parcours
étudiés, 78 ont moins de diagnostics et quatre en ont davantage.
La baisse nette est de 710. Les 25 cas des trois suites du harnais,
le lint et le strict qualité passent. Aucun parcours n’est encore
porté par ce changement.

Les groupes de corrections `52603236483` et `52603888159` sont
réconciliés. Leurs 16 offres n’ont livré aucun port admissible.
La cinquième vague préparée élimine les 26 candidats dont le
compilateur signalait un Buffer transmis directement au parseur
JSON. Le nouveau plan conserve 50 sources publiques distinctes,
vérifiées sur `de105178`, avec 409 cas de référence. Son SHA-256 est
`8aee1709a40c86ab76bbf771b71e25aaa64eea41ef3eb71ed7acf97097dc25f6`.
L’ancien plan est conservé dans `reservation-p09-cinquieme-avant-filtre-buffer`.
Aucune offre n’a été envoyée pour cette cinquième vague.


La sixième vague est prête dans `vague50-lot-sixieme`. Ses 50 sources
publiques correspondent à `1aded72d9` et représentent 349 cas. Une
source a déjà changé sur la branche publique de migration et ses neuf
cas Vitest ont été confirmés sur ce code. La sélection ne contient
aucun diagnostic lié au Buffer transmis au parseur JSON. Son SHA-256
est `6e5feaac5164dbeb5c842efef93b50751268673103d07930e9f693179b7b3c4c`.
Le lanceur attend le règlement et le rejeu de la cinquième vague.
La consolidation attend les preuves et le relais de la cinquième.

Sur `e16280a6f`, les quatre derniers ports ERA et l’inventaire
passent leurs 16 cas sans saut. Le rapport TAP local
`rejeu-era-preparation-e16280a6f.tap` porte le SHA-256
`234c258444a45a73660883d354fc6fe4f27a204a07967179664423ebd1780edb`.


Six outils P08 hors de la première sélection sont préparés dans
`preparation-p08-suite`. Les sources correspondent à la branche
publique P09 et à la copie `f1f5eda45`. Les 52 cas de leurs 13
suites passent sur cette copie, avec les mêmes noms et résultats.
Les deux rapports de données manquants ont été lus depuis Git et
le module MUI a été généré localement à partir des sources.
Le SHA-256 du plan est
`1d335fb0e19a3a685c2cc9c01980349bc06d9fea59e59899333a92e79439388a`.
Le lanceur `run-suite-p08-apres-sixieme.sh` attend le dernier reçu
P09 réconcilié et vérifie à nouveau les six sources avant envoi.


Le plan d’intégration P08 a été testé sur une copie de contrôle
de `f1f5eda45`. Le port témoin de capture vérifie six fichiers
du contenu et ajoute les références G2 et les inventaires pour
dix fichiers au total. Le décompte de cette copie passe de 1064 à
1063 fichiers actifs. Le lint, le format et le strict qualité
passent. La copie a été rendue propre. Le rapport
`rejeu-contenu-p08-exact/integration-verifiee.json` porte le SHA-256
`b1b2aadd5f9a7fd686f5eaf70e5e064e1952209da9666c8631e4c57f9ce23e2d`.
La vérification du plan attend maintenant le reçu du lot P08.

La septième vague P09 prépare 50 sources publiques et 248 cas.
La suite de qualification modifiée sur la branche publique a
rejoué ses onze cas à l’identique. Le SHA-256 du plan est
`39cc23b97dfc328da755fae78fca62a4110cdc7933f237cce3e08d32cffd4a9d`.
Son lanceur attend le rejeu des six outils P08. La qualification
GitHub attend une révision intégrée qui atteint 150 ports et
vérifie l’état de `main` avant tout contrôle.

La vague `vague50-lot-quatrieme` a rejoué 4 ports et 7 cas à l’identique.
Le lot compte 94 ports et 1042 fichiers JavaScript actifs.
Les reçus GitHub vérifiés vont de `52595527146` à `52609683451`.
Les autres offres restent différées avec leurs diagnostics.
Poursuivre les vagues et qualifier le lot groupé avant publication.


Le contrôle après retrait de la quatrième vague confirme les quatre
ports et leurs sept cas sur `e6e33647d`. Les sources et reçus sont
identiques à ceux de la préparation. La réunion sur `5e4372aa5`
conserve 99 ports et 1037 fichiers JavaScript actifs. Les 46 autres
candidats sont différés avec leurs diagnostics. Le premier groupe
P08 est lancé sur `52610507400` après règlement du dernier reçu P09.


Le groupe P08 `52611434506` a porté
`scripts/import-era-resource-generation.mts` et
`scripts/import-tum.mts`. La branche isolée `6cd56b4dd` a rejoué les
cinq cas, puis `7c8c6d1dd` les a rejoués dans la préparation combinée.
Les projets stricts qualité et scripts, le lint et le format passent.
La préparation compte 101 ports et 1035 fichiers JavaScript actifs.
Le contenu vérifié du groupe P08 porte le SHA-256
`09389a189069e9072b2bd23c76e378c4ccd324bb19116ff36a6fc75bb6550d07`.
Dédupliquer ces deux ports lors de l’intégration de la réponse
complète P08. Le jeu reste publié sur `de105178`.


L’audit élargi a écarté les deux offres P08 auparavant préparées
et neuf suites P09. Le constructeur de page reste typé grâce
à la déclaration exacte du module de démarrage. Le JavaScript
gelé de ce module est identique octet pour octet. La préparation
auditée `f3526065a` est poussée, avec 90 ports et 1046 fichiers
JavaScript actifs. Les 119 nouveaux fichiers TypeScript passent
le contrôle des types non sûrs. Les 19 cas ciblés, le format,
le lint et les projets scripts et qualité passent. Les 1063 chemins
gelés sont vérifiés en comptant les deux côtés des renommages.
Le rapport local porte le SHA-256
`b689d4f21e7ea5c34688b57258071b9e88a43fd91fc0b1debc008dee3aa20930`.

Le même audit sur la révision publiée `de105178` signale 15
fichiers parmi les 173 nouveaux TypeScript du premier lot. Les
signalements concernent des valeurs `any` et des types non résolus.
Le rapport local `revue-types-non-surs-lot-publie.json` porte le
SHA-256 `eed46024f0f6df6e9b36fa17367bb819fef34cb7e530cce55fddda97d8d18a20`.
Corriger ces signalements avant la clôture P10. La prochaine
qualification doit utiliser la préparation auditée et ses suites.


La préparation `16076b5d3` reprend la base auditée sur les deux
branches de suivi. L’audit cumulé inspecte 292 fichiers TypeScript
et ne signale plus d’usage non sûr. Les 31 cas des suites corrigées
gardent leurs noms et résultats. Les corrections portent sur les
contrats et les validations des fixtures de test. Les modules
JavaScript gelés restent identiques octet pour octet. La préparation
compte 90 ports et 1046 fichiers JavaScript actifs. Le rapport
`revue-types-non-surs-cumulee.json` porte le SHA-256
`b7fd42509649f04b16952615afe380b911da25499136054ebdf5215411f4595d`.

Les 150 sources des trois vagues P09 en file ont été comparées à la
base auditée. La copie de travail P09 attend les reçus de la vague
P08 en cours avant de s’y rattacher. La qualification suivante
exige un descendant de cette base. Le jeu reste publié sur
`de105178` en attendant la qualification du lot complet.


Trois suites P09 écartées ont été récupérées avec des contrats
de types fidèles. Les profils Archer, la fermeture des dépendances
et le golem de mithril conservent leurs dix cas et leur AST
exécutable. Les trois modules JavaScript gelés restent identiques.
La préparation `570c8b38a` est poussée avec 93 ports et 1043
fichiers JavaScript actifs. L’audit cumulé inspecte 295 fichiers
TypeScript sans signalement. Son rapport
`revue-types-non-surs-preparation-93.json` porte le SHA-256
`a8e09049a214e9a43816435deebe62c7ea23fac3c92800b9effd0ce382fae8c1`. Réunir ces ports avec les prochaines vagues en
conservant la base auditée et les mêmes contrôles.

La revue de `de105178..570c8b38a` vérifie les 93 fichiers JavaScript
retirés et leur successeur TypeScript. Les 93 AST exécutables sont
identiques avec leurs imports d’origine. Le rapport local
`/private/tmp/goonk-261229-ast-audit-93.json` porte le SHA-256
`11c9fdc031fba33ea8f4de3bb7d7e993d98c05854aed2ecc61e7e4b09a54a556`.
Les 12 modules du jeu modifiés émettent le même JavaScript que la
révision publiée. Les 1063 chemins gelés restent intacts.

La passe mécanique avec lint sur 50 autres fichiers actifs
n’a proposé aucun port admissible. Les trois premiers groupes du
premier tour de corrections P08 ont été relus sans nouveau port.
Attendre leurs derniers reçus et intégrer les offres validées avant
de relancer la qualification au seuil de 150.

Les quatrième et cinquième groupes de corrections P08 sont relus.
Leurs offres restent différées. Parmi les 40 réponses déjà relues,
26 signalent un blocage, principalement des entrées JSON ou des
valeurs optionnelles qui exigent un contrôle à l’exécution.

Le préparateur poussé sur `8b29f0ac4` type les propriétés des
fixtures réutilisées et davantage de méthodes Playwright. Sur 27
suites mobiles, les diagnostics passent de 978 à 321. Trois suites
passent le strict et restent différées à cause de noms historiques
interdits par le lint TypeScript. Sur 101 parcours, les diagnostics
passent de 2245 à 2204. Deux suites WoG révèlent cinq diagnostics
supplémentaires. Les suggestions d’envoi restent filtrées par
fichier. Les 26 cas du préparateur passent, ainsi que le projet
qualité strict. Aucun nouveau port ne change le compteur de 93.

Le premier tour de corrections P08 termine sans port validé.
Le [dernier tour](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52623756281)
est lancé avant les vagues P09 déjà scellées. La réserve locale
`reserve-p09-apres-septieme-avec-lint.json` retient 25 suites et
172 cas. Elle diffère 145 suites avec des blocages déjà recensés,
dont les identifiants incompatibles avec le lint et les Buffer
transmis directement au parseur JSON. Son SHA-256 est
`cd41abd7786ab41f9011b6914d4f5f87f427294419e1c89edb5a824386cc878b`.

Les témoins P10 locaux d’origine ne sont plus au chemin consigné.
Les cinq empreintes publiques et les durées des déploiements
de [référence](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52418512363)
et du [lot A](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52455741985)
ont été récupérées, avec vérification SHA-256 des archives.
La durée de l’étape combinée tests et build reste de 100 s contre
76 s. Les deux paquets locaux conservés pour Chromium correspondent
sur trois empreintes chacun. Leurs deux pages HTML de test portent
une origine locale dans la politique de sécurité et ont une autre
empreinte. Reconstruire les paquets exacts et rejouer le démarrage
à froid et à chaud lors de la clôture P10. Les reçus récupérés sont
dans `/private/tmp/goonk-261229-p10-baseline-renouvelee`.

La branche de préparation `migration/zero-js-build-ui-261229` est
poussée sur `712aba737`. Le projet qualité strict couvre les futurs
ports de prototypes, notamment les imports publics `/web/ui/`.
La passe de ces 11 fichiers actifs produit 350 diagnostics après
résolution des trois imports concernés. Aucun port de prototype
n’est accepté à ce stade. Le rapport local
`/private/tmp/goonk-261229-prototypes-plan-avec-alias.ndjson` porte
le SHA-256 `51e86290801c78048f2e7a109ef7ab107a3f14b9bb696acf16f86cfaa6da66d2`.
Le premier groupe du dernier tour de corrections P08 reste sans
offre admissible. Poursuivre la revue des groupes et le rejeu
des offres retenues.

La cinquième vague P09 attend désormais l’adoption et le push de
`712aba737`. Le lanceur local
`adopter-preparation-p09-apres-p08.py` attend les 50 résultats P08.
Il vérifie les 150 sources des trois vagues P09, les 1063 chemins
gelés et le fichier de réglages local avant la transition. Les
sources ont déjà été comparées à la copie actuelle et à `712aba737`
octet pour octet. La réservation P08 en cours suit son déroulement
initial. Les deux premiers groupes de son dernier tour n’ont
livré aucun port admissible.

La réserve P09 de 25 suites a terminé sa passe gratuite sans port
admissible. Les diagnostics et signatures des 25 offres ont été
préparés localement. Le fichier porte le SHA-256
`a1983fc20bb2fef32f7e7fd5bbaaf91f6fc21751c78f0ff041dd08e2bd0d5aa5`.

Le dépôt privé a épuisé ses minutes et la première tâche suivante
a échoué avant le démarrage du runner. Le propriétaire a activé
un budget GitHub Actions de 10 USD. La génération et la
classification passent sur `ubuntu-slim`, avec dix minutes par
tâche. L’envoi unique a terminé en 6 min 24 s et son reçu est
réconcilié. La classification périodique devient manuelle pour
épargner les minutes. Les relances groupent jusqu’à deux séries
de huit requêtes sur le même runner, sans chevauchement.

Le lot des 93 ports validés est entré séparément en précontrôle
public sur demande. Le premier passage a relevé un import Vitest
non portable, un fichier absent des copies de test du lint et des
délais dépassés dans les tests TypeScript. Les imports et copies
ont été corrigés. Les shards limitent à deux les processus Vitest.
Les 14 puis les 18 cas ciblés passent. Le lot corrigé est
`9f26bda95`. L’audit y confirme les 93 AST identiques et les 1063
chemins gelés intacts. Le [précontrôle exact](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52630120710)
précède la qualification et la mise en ligne.

Le précontrôle a détecté deux liaisons historiques manquantes
pour le build UI typé et les mercenaires, ainsi qu’un délai
dépassé dans le test Playwright de typage. Les preuves conservent
les anciennes empreintes et valident les nouvelles sources
exactes. Le témoin Playwright vérifie les deux cas dans une même
compilation. Les huit cas natifs et les six cas du préparateur
passent localement. Les [suites](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52631785187)
et la [couverture](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52631560455)
sont rejouées avant la qualification du candidat `866810f90`.

Le premier lancement groupé sur slim a consommé son créneau
d’audit avant de réserver une requête. Le reçu a confirmé zéro
envoi. Le suivant adapte le délai fournisseur au temps restant
dans les dix minutes et reprend les 18 corrections P08 encore
non lancées. Les 32 reçus précédents du dernier tour sont
préservés. Les vagues P09 attendent la réconciliation complète.

## Retour au runner normal et reprise P09

Le dernier envoi sur `ubuntu-slim` a terminé avant le changement
de runner. Ses neuf réponses ont été réconciliées et relues
([52632964182](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52632964182)).
Le dernier tour P08 totalise 41 réponses relues et aucun port
accepté. Les neuf demandes restantes sont différées après un
refus du contrôle automatique pour risque de doublon.

Le workflow `generate` utilise `ubuntu-latest` avec une limite de
20 minutes depuis `1f09313`. Il regroupe jusqu’à 32 fichiers en
sous-groupes de huit, avec un audit complet du registre par lancement.
Le code et les écritures historiques du registre restent intacts.
La [cinquième vague P09](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52634935060)
a démarré sur cette configuration. Revoir ses réponses avec le strict,
l’AST effacé, le lint et le nombre exact de tests.

Le rejeu public des suites passe sur `bf48ba545`. Le lot de 93 ports
attend le précontrôle de `3db651b74` après répartition de la mesure de
couverture sur huit machines avec un processus Vitest par machine.
Les mêmes tests et seuils s’appliquent. Qualifier et publier ce lot
avant de comptabiliser les 1043 fichiers JavaScript actifs sur main.

Le premier lancement normal de 32 demandes P09 est terminé et
réconcilié. Le groupe de 18 a démarré après réception du premier
[reçu](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52634935060).
Une huitième sélection de 50 fichiers et 269 cas de référence est
préparée. Elle est disjointe des trois vagues précédentes et du
périmètre gelé. Elle attend leur revue avant envoi.

Le précontrôle du lot séparé tourne sur `95e672c9b`
([52636893460](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52636893460)).
Les deux contrats sur les huit shards et les sondes du compilateur
passent leurs 24 cas localement. Les huit cas des sondes passent
également sous collecte de couverture, avec le même délai de 20 s
par cas. Le suivi conditionnel attend le précontrôle sur cette
révision exacte avant de déclencher la qualification.

La cinquième vague P09 a livré ses 50 premiers résultats.
Aucun port n’a passé toutes les portes. Le modèle a signalé 30
blocages, le lint a écarté 16 offres, le strict en a écarté trois
et la comparaison d’AST en a écarté une. Le
[premier groupe de corrections](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52637997120)
est en cours, avec les deux corrections par fichier au maximum.

La branche `migration/p09-contrats-fixtures-261230` est poussée
sur `27d7a28b6`. La préparation locale joint neuf déclarations
versionnées à 27 offres de fixtures. Les signatures et le strict
qualité passent. Adopter le harnais dans la prochaine préparation
compatible avec la vague en cours.

Le précontrôle public du lot de 93 ports attend sur `c3f0979ec`
([52638288269](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52638288269)).
La comparaison vérifie encore les 93 AST exécutables et les
1063 chemins gelés. Les huit cas du préparateur passent sous
couverture locale après réduction du coût des diagnostics.
Le suivi conditionnel se poursuit sur cette révision exacte.

Les suites et les huit mesures publiques de `c3f0979ec` passent.
Le rapprochement de couverture demande trois mesures complètes.
Le [reçu natif du comparateur](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52640122697)
est authentifié avec l’artefact `18195531299` et 100 % aux quatre
mesures. Les 24 cas de l’espace visuel et les 20 cas de
l’inférence des affectations passent aussi avec 100 % pour leurs
modules. Le strict qualité passe. Le rapprochement G0 est vert après
classification de 15 fichiers et enregistrement des deux anciens
chemins retirés. Les 93 conversions et le périmètre gelé restent
identiques. Le [précontrôle public suivant](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52640870454)
tourne sur `f4c77aefa`. La qualification ne part qu’après son succès.

La branche P09 `migration/p09-contrats-fixtures-261230` est à
`f8b039b21`. Le port `battle-performance-budget.mts` conserve
l’AST, les limites et les deux cas, avec 100 % aux quatre mesures.
Le parcours natif vérifie le nouveau chemin à la prochaine
qualification. Le [deuxième groupe de corrections P09](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52639897923)
est en cours après le succès du groupe précédent.

Les contrôles publics de `f4c77aefa` ont conservé les 981
réussites Node et les 55 cas ignorés par la sélection existante.
Le lint a signalé trois lignes vides dans le témoin visuel et
le shard 6 a dépassé le délai sur un cas du lint virtuel.
Le correctif réunit les trois sondes dans un seul projet.
Les 27 cas ciblés et les signaux du navigateur passent localement.
Le [précontrôle public](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52642031706)
est lancé sur `164ff9d0a`, avec le même inventaire de 93 ports.

Le premier tour de corrections P09 a livré ses 50 résultats.
Le modèle a déclaré 34 blocages. Le lint a écarté 13 résultats,
le strict deux et l’AST un. Le
[dernier tour](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52641132611)
est en cours. La réserve locale de la neuvième vague contient
42 suites et 205 cas sur des sources vérifiées à l’octet près.
La sélection écarte les violations de nommage et d’accolades
déjà détectées. Compléter cette réserve avant son premier envoi.

La passe mécanique de 40 parcours actifs n’a validé aucun port.
Le parcours du joueur sans héros ni ville passe le strict après
annotation des paramètres. Il reste refusé par le contrôle des
types non sûrs aux frontières du jeu natif et des aides de prise
de siège. Reprendre ces contrats avant de reproposer le parcours.

Le [précontrôle public](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52642031706)
est vert sur `164ff9d0a`, avec les suites, les huit mesures et
le rapprochement G0. Le reçu de couverture préliminaire est
`18195158673`. La [qualification complète](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52643738720)
tourne sur le même SHA, avec le contrôle du précontrôle déjà vert.
Attendre la qualification et l’artefact exact avant publication.
La dernière version vérifiée en ligne reste `de105178`.

La neuvième vague P09 est prête localement dans
`/private/tmp/goonk-261229-deepseek-flash-v3/vague50-lot-neuvieme`.
Elle regroupe 50 suites disjointes et 266 cas sans saut.
Les cinq suites ERA ajoutées conservent 46 cas et utilisent
le pack TUM local au commit `120d8a6f` avec son archive vérifiée.
Le contrôle d’archive du site réussit ses quatre cas après
préparation du paquet moteur versionné. Le lanceur local
`rejouer-avec-temoins.sh` prépare ces mêmes entrées au rejeu.
Les diagnostics du compilateur et les signatures sont dans les
offres préparées. Aucun envoi de cette vague n’a été déclenché.

La cinquième vague est clôturée après deux corrections.
Le dernier tour totalise 31 blocages déclarés, 12 refus au lint,
six au strict et un écart d’AST. Les 50 fichiers sont différés.
Le registre a réconcilié le dernier groupe avant le
[premier lancement de la sixième vague](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52644290145).
Cette nouvelle sélection a 50 fichiers distincts et 349 cas
de référence. Le lot public de 93 ports poursuit sa qualification.

La [première qualification publique](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52643738720)
a exécuté source127 et produit le rapport natif vérifié
`18196791588`. Le parcours passe, avec zéro erreur du moteur.
Le job a ensuite cherché l’ancien chemin du témoin Node.
Le correctif `5cc027d94` appelle le témoin TypeScript et garde les
deux extensions dans le contrôle de réutilisation. Le témoin, les
14 cas de contrat et le strict qualité passent. Le
[précontrôle corrigé](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52645636971)
attend GitHub. Le suivi conditionnel recueille les autres résultats
de la première qualification avant de relancer sur le SHA exact.

La branche `migration/zero-js-prochain-lot-261230` est poussée sur
`891f2a1db`. Le budget de performance et les déclarations de
fixtures P09 sont appliqués à la base de qualification précédente.
Les trois cas ciblés, le strict, les signaux du navigateur et G0
passent. La préparation compte 1042 fichiers JavaScript actifs,
avec 94 AST vérifiés depuis le dernier commit publié et aucun
fichier gelé modifié. Rattacher la préparation à la base publiée
après Pages et Safari.

Le [précontrôle corrigé](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52645636971)
est vert sur `5cc027d94`. La première qualification s’est terminée
avec l’unique échec source127 déjà corrigé. La
[qualification suivante](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52647769045)
vérifie ce commit. Attendre la qualification complète avant de publier.

Les deux groupes du premier passage de la sixième vague P09
ont terminé. La revue des 50 offres relève 35 blocages explicites,
neuf offres bloquées au lint seul et six au strict et au lint.
Le [premier groupe de corrections](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52647569141)
tourne avec les mêmes limites et portes.

Sur `891f2a1db`, le contrôle de structure du dépôt a été
appliqué à l’extension TypeScript virtuelle de 511 fichiers
JavaScript actifs dans `tests/quality/`, avec les références
par chemin de leur source. Parmi eux, 403 dépassent la référence
sur les noms courts, les noms interdits, les fonctions en valeur
d’objet ou les raccourcis de déstructuration. Ces diagnostics
portent sur le code exécutable existant. Les fichiers peuvent
cumuler plusieurs règles. Après exclusion des offres déjà
recensées, 12 fichiers passent ces quatre règles et aucun ne
passe encore le contrôle mécanique complet. Leurs diagnostics
sont dans `/private/tmp/goonk-261230-tri-structure-p09-revue.ndjson`.
Traiter en priorité les contrats partagés démontrables et les
fichiers actifs qui passent les quatre règles, sans assouplir les
portes ni reprendre les demandes refusées.

Le [cas source127](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52647769045/job/162927960038)
passe dans la qualification corrigée. Les autres contrôles tournent.
Le lanceur des parcours de cycle de vie rejoint la préparation
`migration/zero-js-prochain-lot-261230` sur `7cbe3c798`.
Le strict, G0 et 22 cas de contrôle avant et après le port passent.
L’audit de la branche confirme 95 AST identiques depuis `de105178`,
aucun fichier gelé modifié et 1041 fichiers JavaScript actifs
préparés. Rattacher la préparation au lot publié puis rejouer les
parcours natifs dans le prochain lot complet.

La fixture des variantes mobiles rejoint la préparation sur
`7163a0460`. Les 18 cas G2 et de contrôle des scripts embarqués
passent avant et après. L’audit confirme 96 AST identiques depuis
`de105178`, aucun fichier gelé modifié et 1040 fichiers JavaScript
actifs préparés. Le comparateur et les trois entrées G2 suivent
la fixture typée. Les variantes multijoueur, combat stratégique
et recrutement groupé restent à rejouer sur le lot complet.

Les fixtures des réponses de campagne et des accusés de notification
sont poussées sur `f5528ce6e` dans la même préparation. L’audit
confirme 98 AST identiques depuis `de105178`, aucun fichier gelé
modifié et 1038 fichiers JavaScript actifs préparés. Les 18 cas G2
et scripts embarqués, le strict, les signaux et G0 passent. Rejouer
leurs deux preuves navigateur avec les trois variantes mobiles.
Le [second groupe du premier tour de corrections P09](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52649732361)
tourne après la fin du premier groupe.

## Deuxième lot publié et vérifié

Le deuxième lot de 93 ports est publié sur `ea4532190`.
Il reste 1043 fichiers JavaScript actifs sur `main`.
[Qualification 52647769045](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52647769045) et
[Pages 52651498120](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52651498120) sont verts.
[Safari 52654753091](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52654753091) réutilise le
[reçu du parcours iPhone 52477415632](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52477415632)
pour un paquet et un pilote identiques. Les archives ont été vérifiées.
Le reçu Safari est `18127775339`.

La préparation P09 `migration/zero-js-prochain-lot-261230` est à
`c30010a72`, avec 18 ports et 1025 fichiers JavaScript actifs.
La rattacher à la publication vérifiée. Le report de style hérité
a récupéré six suites de la sixième vague. Le dernier groupe de
corrections de cette vague tourne. Les vagues 7 à 10 ont des
sélections distinctes et attendent les reçus de la vague précédente.

Le reçu Pages `18199222714` et le reçu Safari historique
ont été comparés sur l’empreinte `3524dada2f4bf63f0ae31fdd91690140a6017ea3ba1f5df414e923bedbf18efa`.
Le workflow d’origine a exécuté le parcours sur iPhone. Le workflow
du lot publié a vérifié l’égalité du paquet et du pilote. Le filtre
de style et les 18 ports suivants restent dans la préparation du
prochain lot. Regrouper 150 à 200 ports validés avant publication.

## Préparation rattachée à la publication

La branche `migration/zero-js-prochain-lot-261230` réintègre les
travaux P09 de `f8b039b21` au candidat `164ff9d0a`.
Le port du budget de performance maintient son AST, ses seuils
et ses deux cas. Le témoin des déclarations joint les contrats
versionnés aux futures offres. Les trois cas ciblés, le strict
qualité et G0 passent. La branche laisse 1042 fichiers JavaScript
actifs. Rejouer le parcours natif et la qualification complète
lorsque le prochain lot sera assemblé sur la version publiée.

Le lanceur `work/browser-tests/lifecycle-suite.mts` précise la forme
des entrées pour les parcours et les deux moteurs. Son AST exécutable
est identique après retrait des types. La commande locale et la
qualification utilisent le nouveau fichier. La preuve de découverte
reconnaît aussi l’ancien chemin pour les références historiques.
Les 22 cas ciblés passent avant et après le port, ainsi que TypeScript
strict et G0. Aucun fichier gelé n’a changé. L’inventaire préparé
compte 1041 fichiers JavaScript actifs. Les parcours réels restent
à vérifier dans la qualification du prochain lot.

La fixture `work/browser-tests/mobile-variant-fixture.mts` précise les
types de Playwright, des requêtes reçues et des erreurs remontées.
Le comparateur et les trois entrées G2 suivent cette source et ses
types. L’AST exécutable et les cinq accès de script historiques
sont identiques. Les 18 cas de contrat passent avant et après, avec
le strict qualité, les signaux du navigateur et G0. Aucun fichier
gelé n’a changé. L’inventaire préparé compte 1040 fichiers JavaScript
actifs. Rejouer les variantes multijoueur, combat stratégique et
recrutement groupé sur le lot complet avant publication.

Les fixtures des réponses de campagne et des accusés de notification
passent en TypeScript avec leurs comparateurs existants. Les preuves
G2 suivent les nouveaux fichiers et la déclaration du contrat de
requête. Les deux AST exécutables et les cinq accès de script par
fixture sont identiques. Les 18 cas G2 et scripts embarqués, le
strict qualité, les signaux du navigateur et G0 passent. Aucun
fichier gelé n’a changé. L’inventaire préparé compte 1038 fichiers
JavaScript actifs. Rejouer les deux témoins visuels avec les trois
variantes mobiles lors de la qualification de ce lot.

## Report de style P08/P09

La mesure du prédécesseur actif sous l’extension TypeScript virtuelle
sert aux passes mécanique et DeepSeek. Le contrôle Git recalcule les
droits de report sur les seules paires à AST exécutable vérifié.
La commande du registre de style est dans le point d’entrée.
Le premier passage de la sixième vague a été relu avec ce filtre
sans nouvel envoi. Sept offres franchissent les contrôles statiques.
Le rejeu exact conserve cinq ports et écarte les deux autres.
Les cinq ports sont intégrés dans la branche de préparation. La
sixième vague poursuit la réconciliation des groupes existants.
Le prompt des trois vagues suivantes demande le typage strict et
laisse le style hérité au contrôle public. Le relais est groupé
et les prochaines publications visent 150 à 200 ports validés.

La relecture automatique du premier tour de corrections récupère
une sixième suite après rejeu. Le contrôle des références couvre
la borne du prédécesseur, un nouveau fichier et le refus d’une
nouvelle règle. Les cinq modules touchés par le report ont leurs
quatre mesures de couverture à 100 % dans les suites ciblées.
La qualification du lot de 93 ports est verte et la publication
Pages tourne. Le prochain lot conserve les six suites récupérées.

La passe mécanique, avec le report de style, a examiné 158 fichiers
hors des demandes recensées. Elle accepte trois ports qui passent
le strict et l’AST exécutable. Les 18 cas de la boîte de dialogue du
commandant et du comparateur natif gardent leurs noms et résultats.
Le comparateur charge son observateur TypeScript et Vitest charge
le transport TypeScript depuis sa configuration habituelle. G0 et
le contrôle des références passent. La branche prépare 1029
fichiers JavaScript actifs. Poursuivre les vagues et grouper la
qualification après le lot déjà publié.

Les actions des témoins G2 de navigation du stockage et de transfert
d’armée passent en TypeScript avec les mêmes AST exécutables.
Les 17 cas du registre G2 et de la qualification conservent leurs
noms et résultats. Les scripts de comparaison et leurs dépendances
G2 suivent les nouveaux chemins. Le strict et G0 passent. La
préparation compte 1027 fichiers JavaScript actifs. Les deux
comparaisons navigateur restent à rejouer sur le prochain lot complet.
La dixième vague distincte est préparée avec 50 fichiers et 322 cas
de référence. Elle attend la réconciliation de la neuvième.

Les deux horloges de test passent en TypeScript. Les anciens
fichiers de déclaration sont remplacés par les types de la source.
Leurs AST exécutables sont identiques et les 233 cas des 42 suites
gardent leurs noms et résultats. Le strict, G0 et le contrôle des
références passent. La préparation compte 1025 fichiers JavaScript
actifs. Lors de l’intégration des réponses déjà préparées, réécrire
les imports de ces deux horloges sur les ports dont l’AST le permet.

Le lot est rattaché à `ea4532190`, avec les deux preuves de
publication. Le dernier rejeu de la sixième vague a ajouté un
septième port, le témoin de la source Sulfide. Les sept suites
ont conservé leurs cas et résultats. Le premier groupe de la
septième vague tourne avec le prompt ajusté et le runner normal.
Le regroupement prépare 19 ports et compte 1024 fichiers
JavaScript actifs. Poursuivre les vagues pour former le prochain
lot complet, puis le qualifier avant publication.

La passe mécanique a révélé une annotation invalide sur le deuxième
paramètre de certaines fonctions fléchées. L’inférence utilise
désormais les parenthèses de l’AST. Le test ciblé échoue avant le
correctif et passe après, avec les huit autres cas du préparateur
et le strict. Sur 291 fichiers réexaminés, 46 ont moins de
diagnostics. D’autres révèlent des erreurs strictes jusque-là
masquées par l’annotation invalide. Aucun port supplémentaire ne
franchit encore toutes les portes. Les vagues déjà scellées
conservent leur copie source.

Les deux modules des témoins de confirmation de sort et de mouvement
stratégique sont en TypeScript. Leurs AST exécutables sont identiques
avec la réécriture de l’import entre ces modules. Les 18 cas G2 et
scripts embarqués gardent les mêmes noms et résultats. Le strict,
G0 et le contrôle des références passent. Les deux comparaisons
navigateur restent à jouer avec le lot complet. La préparation
compte 21 ports et 1022 fichiers JavaScript actifs.

Les actions des témoins du bonus de campagne, des listes et du
menu passent en TypeScript avec les mêmes AST exécutables. Les 17
cas G2 et qualification gardent leurs noms et résultats. Le strict,
G0 et le contrôle de références passent. Les preuves G2 suivent
les modules et leurs types, et les parcours restent à rejouer
sur le lot complet. La préparation compte 23 ports et 1020 fichiers
JavaScript actifs. Le premier groupe de la septième vague est
terminé et le second groupe tourne.

La fixture du curseur de rang et le témoin mobile du deuxième doigt
rejoignent la préparation. Les deux AST sont identiques après
effacement des types. Les sept cas de rang gardent leurs noms et
résultats. Les deux cas mobiles du premier groupe de la septième vague
sont rejoués à l’identique. Le strict et le registre de périmètre passent.
La préparation compte 25 ports et 1018 fichiers JavaScript actifs.
Poursuivre les corrections de la vague avant de regrouper la qualification.

La passe mécanique ciblée retient quatre suites pour 20 cas identiques.
Le test du relais et la fixture JSON5 rejoignent aussi le lot. Les
21 cas Vitest et les trois cas natifs associés conservent leurs noms
et résultats. Le contrôle strict, le périmètre et les 31 AST
exécutables du lot passent. Il reste 1012 fichiers JavaScript actifs
sur cette préparation. Quatre essais d’anciens candidats des échanges
de héros restent différés sur des erreurs strictes, dont la nullabilité
du DOM et des doublures Canvas partielles. Attendre les résultats de
la septième vague pour la consolidation.

Le premier passage de la septième vague a terminé ses 50 réponses
avec [le dernier groupe réconcilié](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52657269790).
Quatre suites et 22 cas passent. Le témoin tactile avait déjà rejoint
la branche. Les trois autres suites ont rejoué 20 cas identiques sur
la base de regroupement. Dix suites mobiles de la passe mécanique
gardent chacune leur cas. La préparation compte 44 ports et
999 fichiers JavaScript actifs. Le [premier groupe de corrections](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52659517025)
tourne. Le lot complet reste à regrouper et à qualifier.

Les témoins du recrutement hebdomadaire et des limites OPFS sont
portés. Les deux cas du recrutement et les parcours OPFS Chromium
et WebKit gardent les mêmes résultats. Le projet qualité résout
l’URL publiée du worker vers son contrat source. Les paramètres de
lecture facultatifs reflètent le protocole et les fichiers natifs
générés sont identiques octet pour octet. La configuration Storybook
reste différée à cause du retour non typé de `mergeConfig` dans le
test utilisateur. La préparation compte 46 ports et 997 fichiers
JavaScript actifs.

## Arrêt du premier tour de corrections de la vague 7

Le [reçu 52659517025](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52659517025)
authentifie le groupe de 32 demandes. Le contrôle automatique refuse
la reprise de huit requêtes qui avaient déjà acquis une réservation.
Les 24 autres résultats du reçu ont repassé les contrôles automatiques.
Le test mémoire du paquet d’assets conserve son cas à l’identique et
rejoint la branche. La vague 7 totalise cinq ports et 23 cas identiques.
Quatorze corrections prévues restent en attente avec les vagues 8 à 10.
Le registre conserve son historique. La réserve suivante a 44 suites
avec une référence exacte de 259 cas verts, en attente d’un lot complet.
La branche prépare 47 ports et 996 fichiers JavaScript actifs.
Poursuivre la passe locale et vérifier le reçu avant toute nouvelle
action sur la file DeepSeek.

La passe locale porte les suites du masquage CSS, du pont de la
colline fortifiée et du comparateur Storybook. Les 72 cas gardent
leurs noms et résultats. Le contrat du double du pont utilise la
signature de la fabrique réelle. Le compilateur strict, le périmètre
et les 50 AST passent. La préparation compte 993 fichiers JavaScript
actifs. La configuration Storybook et les vagues DeepSeek restent
différées. Continuer les ports locaux avant la qualification du lot.

Le point d’entrée du contrôle de masquage et la suite de rejeu G2
passent en TypeScript. Les 17 cas ciblés et l’exécution directe du
contrôle gardent leurs résultats. Le point d’entrée conserve 100 %
sur les quatre métriques de couverture. Le contrat du module de
masquage représente ses diagnostics textuels pour les appelants.
La préparation compte 52 ports et 991 fichiers JavaScript actifs.
Poursuivre les conversions locales pendant l’attente DeepSeek.

Les fixtures des limites réseau et de la reprise de session passent
en TypeScript. Les 32 suites du réseau et les 23 suites de reprise
gardent les mêmes 340 cas réussis. Les deux rejeux réseau affichent
le même diagnostic préexistant de jsdom sur `Node`. Les adaptateurs
de test utilisent les signatures de reprise existantes. Le contrôle
strict valide le typage de la sélection de partie personnalisée.
Les 54 AST de conversion et le registre du périmètre passent.
La préparation compte 989 fichiers JavaScript actifs. Continuer les
ports locaux et regrouper la qualification avant publication.

La suite des lignes du catalogue de scénarios passe en TypeScript.
Ses trois cas gardent leurs noms et résultats. Le contrôle strict
global diffère la suite du scanner d’imports après trois diagnostics
dans ses appelants existants. La préparation compte 55 ports et
988 fichiers JavaScript actifs. La
[vague 8](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52664955486)
tourne sur 50 nouvelles suites, après vérification du reçu terminal
de la vague 7. Poursuivre les ports locaux pendant la génération.

La fixture commune des contrôles de couverture et du ratchet Git
passe en TypeScript. Les deux suites gardent les mêmes six cas
réussis avec Node 22 et un chemin temporaire canonique sur macOS.
Le contrôle strict passe. La préparation compte 56 ports et 987
fichiers JavaScript actifs. Intégrer le rejeu de la vague 8 à
réception des résultats.

Le contrôle des changements visuels passe en TypeScript avec ses
chemins de comparateurs et de preuves G2. Les 82 cas ciblés gardent
leurs résultats et les quatre métriques de couverture du module
atteignent 100 %. Le strict et les 57 AST passent. La préparation
compte 986 fichiers JavaScript actifs. Le contrôle CSS reste différé
sur trois accès indexés que TypeScript considère optionnels. La
fixture de capture reste différée car le changement du chemin du
chargeur `new URL` invalide l’AST déjà vérifié de l’observateur.
Le groupe initial de la vague 8 a achevé ses 32 envois sans port
accepté. Rejouer le deuxième groupe après authentification du reçu.

La fixture commune des mises à jour hors ligne décrit les doubles
du worker, de son enregistrement et du navigateur. Les deux suites
gardent les mêmes 19 cas réussis et le contrôle strict passe. Les
58 AST et le registre de périmètre passent. La préparation compte
985 fichiers JavaScript actifs. Les brouillons du catalogue de
composants et du linter d’identifiants restent différés sur la taille
formatée et le contrat des positions de l’AST ESLint. Poursuivre
les ports locaux jusqu’au reçu du deuxième groupe de la vague 8.

Le parcours du code de partie enregistrée passe en TypeScript avec
les types Playwright et le contrat de sauvegarde existant. Les deux
cas locaux sur fixture Chrome gardent leurs résultats à la souris
et au toucher. Le contrôle strict, le périmètre et les 59 AST
passent. La préparation compte 984 fichiers JavaScript actifs.
Le [deuxième reçu de la vague 8](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52667354049)
est authentifié. La suite du catalogue de scénarios garde ses trois
cas et était déjà incluse. Le [groupe de corrections](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52669264778)
a démarré.

Les contrôles des scripts intégrés, des valeurs en dur et du
balisage textuel passent en TypeScript avec le contrat commun de
comptage. Les 70 cas ciblés gardent leurs noms et résultats. Les
quatre mesures de couverture atteignent 100 % pour chacun des trois
modules. Le strict, les 62 AST et le périmètre passent. La préparation
compte 981 fichiers JavaScript actifs. Les corrections DeepSeek de la
vague 8 sont en cours.

Deux règles de masquage natif passent en TypeScript. Les 241 cas
concernés gardent leurs noms et résultats, avec 100 % de couverture
sur les deux règles. Le cliquet tient compte de l’ancien chemin pour
distinguer un renommage d’une première installation. Le test natif
exerce les deux chemins. La préparation compte 64 ports et 979
fichiers JavaScript actifs. Le rejeu authentifié du premier groupe
de corrections de la vague 8 est en attente du reçu.

Les étapes partagées des parties hébergées passent en TypeScript.
Création et participation gardent leurs résultats dans un parcours
Chrome sur fixture locale. Le contrôle strict et les 65 AST passent.
La préparation compte 978 fichiers JavaScript actifs. Les lanceurs
des vagues suivantes sont suspendus. Le [groupe déjà en cours](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52671957244)
continue de tourner. Dès sa fin, passer à 40 minutes. Sous 15 ports
acceptés sur 50, classer les refus et évaluer la demande retouchée
sur dix fichiers avant toute reprise des grosses vagues.

La vague 8 clôture à un fichier accepté sur 50. Les grosses vagues
sont suspendues. Le pilote de dix après classement des refus a
terminé avec la limite `generate` de 40 minutes. Les 58 cas de
référence passent, aucune offre ne satisfait les portes de conversion.

Les déclarations jsdom `28.0.3` sont épinglées dans le paquet qualité.
La suite des détails de classes avancées passe en TypeScript avec les
42 cas ciblés identiques. La préparation compte 66 ports et 977
fichiers JavaScript actifs. Continuer les ports locaux et les contrats
partagés avant qualification du lot.

La reprise locale a vérifié deux brouillons supplémentaires. La
suite grimoire et compagnons passe le strict et conserve les mêmes
42 cas ciblés. Prettier fait dépasser les limites de taille du fichier
et de deux tests. Le rapport visuel conserve ses trois cas et passe
`tsc`, mais le linter refuse la lecture du JSON sans validation.
Ces deux ports sont différés. Les contrôles et les seuils restent
bloquants. Les brouillons et les rapports avant/après sont conservés
localement dans `/private/tmp/goonk-261230-jsdom-types`.

La préparation reste à 66 ports vérifiés et 977 fichiers JavaScript
actifs. Sur ces fichiers, le dernier relevé mécanique compte 610
fichiers avec un diagnostic `unknown`, 527 avec un diagnostic de
nullabilité ou d’indexation, 398 avec un diagnostic de type implicite
et 23 avec des types de module introuvables. Les familles se
recouvrent. Prioriser les déclarations et signatures partagées
avant les suites dont le JSON ou les accès DOM demandent une
validation d’exécution.

Les étapes partagées du multijoueur local passent en TypeScript. Les
deux parcours Chromium existants gardent exactement leur résultat
sur le même paquet local avec le moteur WebAssembly `904f99baf5b1250b`.
Le joueur sans héros ni ville termine son tour. La troupe hypnotisée
obéit à l’autre joueur local. Le strict qualité, les 67 AST, les deux
imports des parcours et le périmètre passent. Il reste 976 fichiers
JavaScript actifs sur la branche de préparation. Poursuivre les
contrats communs avant qualification du lot.

Le démarrage du worker de test OPFS passe en TypeScript. Le contrat
natif vérifie les transferts, l’ordre des messages, l’acquittement et
le nettoyage. Les deux parcours existants rejouent les mêmes
assertions sous Chromium, et le module OPFS passe aussi sous WebKit.
Les deux rapports gardent les empreintes des sources et les mêmes
compteurs de couverture. Les 68 renommages, les trois appels du
helper et le contrôle strict qualité passent. La préparation compte
975 fichiers JavaScript actifs. La fixture d’armée reste en attente
sur les champs optionnels des héros et les contrôles indexés de son
test typé. Poursuivre les autres contrats partagés.

La passe mécanique ajoute les imports effaçables de `Browser`,
`Locator`, `Page` et `PageScreenshotOptions` dans les parcours qui
passent par un helper Playwright. Elle privilégie les modules déjà
importés et laisse les noms ambigus en revue. Sur la même sélection
de 28 parcours, les noms de types Playwright introuvables passent de
41 à 2. Les 28 fichiers restent différés sur d’autres contrôles.

La fixture d’entrepôts passe le strict, conserve son AST et produit
35 777 octets identiques. Le parcours de référence expire au
chargement du moteur avec le paquet local. Le renommage reste dans
`/private/tmp/goonk-261230-jsdom-types/entrepots-brouillon.patch`.
La préparation reste à 68 ports vérifiés et 975 fichiers JavaScript
actifs. Rejouer ce parcours sur un paquet dont le démarrage est validé.

Le parcours des entrepôts est vérifié sur un paquet reconstruit en
copie de contrôle avec l’étape `prepare:web`, l’archive moteur
vérifiée et `GOONK_TEST_ORIGIN`. L’ancienne copie portait la politique
de scripts du site publié sans l’origine de test, ce qui bloquait le
démarrage. Chromium passe le même scénario avant et après renommage
sur le même paquet. Les 35 777 octets produits, le code exécutable et
les imports des deux appelants restent équivalents. Le strict qualité
et les 69 AST passent. Il reste 974 fichiers JavaScript actifs sur
la préparation. Poursuivre les autres contrats partagés.

Les helpers des scènes de ville et de démolition passent en TypeScript
avec le même code exécutable. Les trois parcours de ville produisent
40 captures et le parcours de démolition en produit 24. Les rapports
avant/après sont identiques, y compris les empreintes des captures,
sous Chromium et WebKit, en français et en anglais, aux deux tailles
prévues. Le rejeu de démolition reprend la preuve moteur locale dont
l’empreinte est celle de `attest-cave-demolition.py`. Le strict, les
71 AST et le périmètre passent. La préparation compte 972 fichiers
JavaScript actifs. Poursuivre les autres contrats partagés.

Les suites du préchargement des illustrations facultatives et des
valeurs en dur passent en TypeScript. Les 16 cas ciblés gardent leurs
noms et leurs résultats. Le contrôle strict qualité, les 73 preuves
d’AST et le périmètre passent. Il reste 970 fichiers JavaScript
actifs sur la branche de préparation. Le helper G2 de recrutement
reste différé sur les types de l’import direct de PNG et le contrat
des arguments de commande. Poursuivre les autres ports avant la
qualification du lot.

Les suites de couverture et de revue G2 passent en TypeScript avec les
signatures du contrôle et de sa fixture. Les 29 cas des trois suites
concernées gardent leurs noms et résultats. Le contrôle distinct du
registre a relevé quatre témoins qui citaient les anciens chemins des
helpers de ville et de démolition. Le registre suit leurs sources et
leurs dépendances de types. Les six cas de cohérence passent. Le
strict qualité, les 75 renommages vérifiés et le périmètre passent.
La préparation compte 968 fichiers JavaScript actifs. Poursuivre les
ports et vérifier les références de preuve de chaque renommage.

Les suites des règles d’écriture et des doublons visuels passent en
TypeScript. Le strict et le lint indexé passent. Les 53 cas ciblés
gardent les mêmes noms et résultats. Le contrôle cumulé vérifie
77 AST exécutables identiques et aucun changement sur le périmètre
gelé. La préparation compte 966 fichiers JavaScript actifs. La suite
des règles de qualification reste différée sur les contrats de ses
fixtures et sur les accès indexés. Poursuivre les ports avant de
qualifier le lot groupé.

La suite de précision des combats mobiles réutilise les types de retour
des fixtures de scène, de joueur et d’environnement. La découverte des
parcours suit le nouveau chemin. Les 56 cas du rejeu groupé des dix
suites gardent les mêmes noms et résultats, dont les trois cas portés.
Le strict qualité et les 78 AST cumulés passent. Il reste 965 fichiers
JavaScript actifs sur la préparation. Les neuf autres candidats sont
différés sur les valeurs DOM absentes, les signatures de mocks et les
contrats des états natifs. Poursuivre les ports avant qualification.

L’inférence mécanique applique les signatures des fabriques avant les
corrections génériques du compilateur. Le test de régression vérifie
qu’une fixture conserve son type de canvas, son AST exécutable et
passe le strict. À révision et fichiers identiques, les neuf suites
mobiles restantes passent de 93 à 65 diagnostics, et 50 autres
candidats de 452 à 408. Trois suites du second groupe ont chacune un
diagnostic de plus sur un paramètre local resté `unknown`.
Les 42 cas du harnais passent. Les deux groupes restent différés sur
les contrôles stricts. La préparation reste à 78 ports et 965 fichiers
JavaScript actifs.

Deux suites passent en TypeScript avec les signatures des commandes
Git et le contrat du dossier de référence visuelle. Les 30 cas rejoués
gardent leurs noms et résultats, dont 17 cas portés. Le contrôle
qualité strict et les 80 AST cumulés passent. Le test du pré-commit
est différé car sa fixture ESLint a changé depuis la dernière
publication. Son brouillon conserve le code de la version de
préparation. Le test du cache visuel reste différé sur la valeur
potentiellement absente renvoyée par `Array.pop`. La préparation
compte 963 fichiers JavaScript actifs.

Les suites de demande de carte au lobby, d’analyse des imports et de
couverture C++ passent en TypeScript. La demande reprend le tuple et
les types du lobby. Le contrôle de couverture expose les signatures
de ses fonctions de calcul et lie le lecteur aux chemins du test.
Le strict qualité et les 83 AST cumulés passent. Les 11 cas rejoués
gardent les mêmes noms et résultats. La préparation compte 960
fichiers JavaScript actifs.

La suite des compilateurs de services ERA passe en TypeScript. Les
signatures déclarent le rejet sans cible, comme le fait le code
existant. Les sept cas rejoués conservent les mêmes noms et résultats,
dont les trois cas portés. Le strict et les 84 AST cumulés passent.
La préparation compte 959 fichiers JavaScript actifs.

Quand une fonction fléchée transmet directement un paramètre à une
API typée, le convertisseur peut reprendre les types simples de
l’argument. Sur les mêmes 49 candidats, il retire trois diagnostics,
de 403 à 400, dans les suites des dialogues, de la ville et du menu
mobile. Ces candidats restent sous les mêmes contrôles. Les 45 cas
du harnais passent. Le renommage de la configuration ESLint reste
différé car son chargement actuel et les témoins de couverture
utilisent son chemin JavaScript. La préparation reste à 84 ports et
959 fichiers JavaScript actifs.

La passe mécanique sur les 959 candidats actifs du point de départ
ne valide aucun port automatique. Les diagnostics se recoupent.
845 fichiers touchent des signatures, 590 une valeur `unknown`
et 563 une valeur potentiellement absente. La suite du plan de
matrice visuelle passe ensuite avec un contrat partagé décrivant
les formats et les groupes. Les 29 cas rejoués gardent leurs noms
et résultats, dont les quatre cas portés. Le strict et les 85 AST
cumulés passent. La préparation compte 958 fichiers JavaScript
actifs. Les trois brouillons de compilateurs natifs restent différés
car l’ajout d’une surcharge globale de filtre dégradait un autre
contrat de tableau. Cette surcharge a été retirée.
Le contrôle élargi a relevé trois diagnostics de style dans
l’inférence des paramètres du lot précédent. Les séparations de
blocs et la condition ont été corrigées sans ajouter de référence.

La consigne P08/P09 autorise désormais les gardes d’affinement
minimaux. Le prompt du pilote a été mis à jour. La génération de
20 fichiers auparavant différés sur des valeurs optionnelles est en
cours sur le workflow 52686403138. La référence instrumentée compte
99 cas réussis et 590 appels à `expect`. Le rejeu confronte les noms,
les résultats et le compte de chaque cas. La preuve porte les
empreintes des deux versions et de la trace d’assertions. Deux
corrections au plus restent possibles. L’enchaînement devient
éligible à dix ports acceptés. Le registre de dépenses conserve son
historique.

La conversion locale des préférences de clic carte valide de bout en
bout la nouvelle porte. Une garde vérifie que le double a reçu
l’événement avant la lecture de son premier appel. Les deux tests et
les neuf appels à `expect` sont identiques au rejeu. La preuve est
rattachée aux deux fichiers dans l’inventaire. La préparation compte
86 ports et 957 fichiers JavaScript actifs.
Les fixtures de combat partagent le contrat des mocks de capture
de pointeur. Le préparateur fournit ces signatures aux corrections.

Le reçu du pilote 52686403138 a été vérifié après récupération de
son artefact. Au premier passage, zéro fichier est accepté sur 20.
La première correction tourne sur 52688881054 avec les diagnostics
individuels. Les vagues de 50 attendent toujours dix réussites.
Le rejeu exige désormais que chaque cas du rapport possède une
mesure à son nom. Les nouveaux alias de garde sont limités à une
valeur évaluée une fois au même point et utilisée immédiatement.

Cinq suites supplémentaires passent en local. Les bâtiments
et la guilde des mages utilisent des gardes d’affinement.
Les suites de créature, de refus de dialogue et d’armée reprennent
les contrats des fixtures. Le montage de fixture vérifie le panneau
HTML après le retour à l’état carte. Les 172 tests concernés par les
fixtures conservent 5 214 appels à `expect`. Les cinq conversions
conservent leurs 10 cas et 113 appels. La préparation compte
91 ports et 952 JavaScript actifs. Continuer les corrections
du pilote et les suites qui partagent les mêmes fixtures.

La première correction DeepSeek valide un port sur 20. Le reçu
52688881054 est conservé. Le lecteur local a été repris avec
`/opt/homebrew/bin/python3` pour `zip(strict=True)` et a retrouvé
le lancement exact sans nouvelle requête. La dernière correction
des 19 fichiers restants est en cours sur 52691387626. Le pilote
et ses preuves restent dans `/private/tmp/goonk-261230-deepseek-gardes-20`.
Le contrôleur `enchainement.py` reprend les lancements scellés dans
ce dossier. Il déclenche les groupes de 50 à partir de dix
réussites. Conserver le port reçu en réserve jusqu’à son bilan
groupé pour que le contrôleur puisse vérifier son original.

La passe locale a examiné 191 tests actifs sur des diagnostics de
nullabilité et vérifié la suite de relance des téléchargements.
Les commandes d’équipement différées et la configuration TypeScript
stricte passent aussi. Les trois suites conservent 14 cas et 84
appels à `expect`. Le rejeu écarte les suites en échec, y compris si
leurs cas sont individuellement réussis. Une flèche peut prendre un
bloc pour une garde que le harnais retire avant de comparer son
expression identique. Le serveur du catalogue reste différé sur
son ternaire imbriqué. La préparation est à 94 ports et 949 fichiers
JavaScript actifs. Continuer les contrats partagés et conserver la
cible de 150 à 200 ports avant la qualification et Pages.

Le contrat des fixtures d’équipement établit le type du panneau et
des états partiels utilisés par les tests. La suite WoG rejoint le
lot avec trois cas et 26 appels à `expect` identiques. La préparation
compte 95 conversions et 948 JavaScript actifs. Le cas du compagnon
est validé localement et attend le résultat du pilote pour laisser
son fichier d’origine disponible au contrôleur.

Le harnais reconnaît un alias de garde appliqué au premier argument
d’un `expect` importé de Vitest. Une liaison redéfinie dans une portée
locale bloque cette transformation. Un rejeu des reçus déjà obtenus
valide un deuxième fichier distinct du pilote, en réserve. Les deux
preuves se trouvent dans `essai-1/valides.ndjson` sous le dossier du
pilote et dans `goonk-261230-rejeu-garde-observation.LzGfVn/0/valides.ndjson`
sous `/private/tmp`. Réunir les preuves sans doublons après la dernière
correction et compter le total avant de déclencher les vagues.

Les 50 références de la vague 9 sont prêtes avec 246 cas réussis et
4 566 appels à `expect`. Elles sont disponibles dans
`vague-09/reference-0` sous le dossier du pilote. Aucun appel de la
vague 9 n’est engagé avant le seuil. Le lot local de 95 ports passe
le strict qualité, les 43 tests ciblés et les contrôles de style.

Le harnais ajoute les lignes vides demandées autour des gardes
avant de revérifier le code et de lancer le lint. Quatre nouveaux
ports locaux passent, avec 13 cas et 56 appels à `expect` identiques.
La préparation compte 99 ports et 944 JavaScript actifs.

Les rejeux sans nouvel envoi valident six fichiers distincts du
pilote au total. Le contrôleur `reunir-preuves.py` attend le dernier
reçu 52691387626, associe les empreintes des fichiers aux preuves,
déduplique les résultats et écrit `valides-regroupes.ndjson`. Il
enchaîne la vague 9 si les preuves réunies atteignent dix alors que
le contrôleur principal est resté sous ce seuil. Appliquer le lot
DeepSeek après cette consolidation.

Le pilote est clôturé à six réussites sur 20 après deux corrections.
Les six conversions intégrées conservent 17 tests et 218 appels à
`expect`. Les 14 autres candidats sont différés. Le groupe de 50
reste soumis au seuil de dix réussites sur un pilote de 20. Le reçu
de la dernière correction a été conservé et rejoué localement
après correction de l’inventaire, sans réenvoyer la requête.
Les preuves consolidées sont dans `valides-regroupes.ndjson` sous
le dossier du pilote. Le nouveau pilote sélectionne des fichiers
distincts et décrit les gardes acceptées par les contrôles.

P08 inclut maintenant le contrôle des commentaires C++ en TypeScript.
La commande garde sa sortie `PASS C++ comment ratchet` et ses 1 474
commentaires recensés. Les trois cas et huit appels à `expect` de
la suite de commande sont identiques. Les appels du workflow et
l’inventaire pointent sur le chemin TypeScript. Le décompte de la
préparation est à 106 conversions, soit 937 JavaScript actifs.

Le pilote recalibré est lancé sur 52694418330. Les entrées, la
référence des 101 cas et 2 919 appels à `expect`, le lanceur et
le reçu sont dans `/private/tmp/goonk-261230-deepseek-pilote2.2KS8WT`.
La demande décrit les garde-fous du harnais sur les flèches et les
constantes locales. Les sources du premier pilote sont exclues.
Le lanceur réutilise la même branche scellée après une interruption.
Reprendre par `/opt/homebrew/bin/python3 lancer.py` dans le checkout
de préparation si nécessaire. Les 37 cas ciblés et le strict qualité
sont verts. Le fichier gelé du contrôle de commentaires C++ est
identique à la référence et conserve son ancien libellé de commande.

Le contrôle G0 complet est vert après inscription des huit modules
de harnais et du témoin de couverture C++. Un cas indépendant
couvre le rejet d’une erreur hors contrat. Les trois cas et huit
assertions historiques du contrôle C++ sont conservés. Le script
`check-cpp-comments.mts` revient à 100 % aux quatre mesures. Le
brouillon du vérificateur de relais reste différé sur la couverture
des gardes. Son rejeu est conservé dans
`/private/tmp/goonk-261230-p08-relais.wlL5w6`.

Les deux stories de confirmation et de quantité passent en TSX.
L’AST après effacement des types, les cinq identifiants Storybook,
les dix cas et les 72 appels à `expect` sont identiques sous Chromium
et WebKit. Les preuves sont dans
`/private/tmp/goonk-261230-stories-strict.RoofP6`. Le serveur local
utilisait une configuration de rejeu temporaire pour les dépendances
installées hors du checkout. La préparation compte 108 conversions
et 935 JavaScript actifs.

Le pilote recalibré valide cinq ports au premier envoi. La
correction 52696871367 valide un sixième port. La dernière correction
52698982045 valide deux fichiers de plus. Le pilote termine à 8 sur
20, avec 33 cas et 2 315 assertions préservés. Les vagues de 50
attendent dix réussites. Sur les 12 refus, six touchent au code hors
gardes reconnues, trois échouent au lint, un au strict et deux sont
bloqués côté modèle.

Le garde partagé `required` conserve le point d’évaluation de la
valeur. Le harnais reconnaît seulement son import connu pour les
suites qualité et les deux outils concernés. Une substitution
dans une assertion ou un autre import est refusée. Le test d’audit
ERA conserve un cas et six assertions. La configuration Vitest
Storybook conserve sept cas et 51 assertions, dont les deux cas
et neuf assertions rejoués après leur changement d’import. Les
stories exécutées avec la configuration TypeScript conservent
10 cas et 72 assertions. La configuration est à 100 % aux quatre
mesures.

Le vérificateur de relais est repris avec le garde réutilisable.
Les neuf cas historiques, leurs 22 assertions et les sorties
de commande sont identiques. Le témoin séparé couvre un rejet
hors contrat et permet de garder les quatre seuils à 100 %.
La matrice de rapport visuel garde ses trois cas et 14 assertions.
La garde s’exécute uniquement pour la preuve issue du cache.
La préparation compte 112 conversions et 931 JavaScript actifs.

Le groupe suivant porte le témoin de publication et la fixture de
qualification, puis trois suites DOM sur l’annulation de sauvegarde,
la taverne et les panneaux détachés. Le témoin de publication garde
3 cas et 24 assertions. Les deux suites utilisatrices de la fixture
gardent 15 cas et 97 assertions. Les trois suites DOM rejouent 5 cas
et 63 assertions. Le regroupement atteint 117 ports et laisse
926 fichiers JavaScript actifs. Les diagnostics d’ESLint et ceux du
contrat typé des règles de qualification restent à traiter.

Les huit résultats publiables du pilote sont intégrés à la préparation.
Elle compte 125 conversions et 918 fichiers JavaScript actifs. Les
12 refus restent séparés. Reprendre en priorité les gardes de nettoyage
de fichiers temporaires et les signatures des doubles réutilisés.

Le garde partagé peut conserver un résultat indexé ou retiré d’une
liste exactement dans son appel d’origine. Un alias d’import distinct
est reconnu si aucune liaison antérieure ne peut le masquer. Les
reprises locales des ressources du mod, des transports et de l’écran
de lancement passent leurs 13 cas et 33 assertions. Elles portent
le regroupement à 128 conversions et 915 JavaScript actifs. Elles
restent comptées à part du résultat DeepSeek de 8 sur 20.

Le nouveau pilote 52702230855 utilise 20 sources distinctes avec le
garde partagé, 133 tests et 2 895 assertions de référence. Le même
seuil de reprise des vagues reste à dix. Le brouillon du serveur de
catalogue reste dans le worktree initial avec sa couverture à 100 %
et ses quatre cas et 20 assertions. ESLint bloque encore son ancien
ternaire imbriqué. La préparation se poursuit dans le worktree
`/private/tmp/goonk-261230-p09-apres-pilote`.

Huit chemins de témoins déjà portés ont été recollés dans la matrice
des parcours. Ses onze cas et les huit cas voisins passent. Le
témoin d’impact visuel conserve 15 tests et 26 assertions. Le garde
peut désormais vérifier la première valeur d’un tableau attendu
quand sa réinsertion garde l’ordre d’évaluation. Une valeur qui
suivait un autre calcul reste refusée.

Les ports Node des archives de données, des notifications et
des commandes de jeu gardent 4 cas et 22 assertions. Le nouveau préchargement
`tests/quality/node-assertion-replay.mts` compte les appels à
`node:assert` par fichier, pour les imports ESM des tests du dépôt.
Le vérificateur compare ces comptes et les résultats des cas.
L’essai négatif refuse une assertion ajoutée au compteur. La
déclaration de stockage des notifications accepte le retour
`undefined` de la fixture. Le code exécutable reste identique après
effacement des types. La préparation atteint 132 conversions et
911 JavaScript actifs.

Les quatre témoins DOM du démarrage, du recrutement différé, des
placements de combat et de l’échange conservent 9 cas et
110 assertions. Les gardes distinguent les boutons et les champs
réels du navigateur. Les témoins Node de l’écran
de démarrage et du sort 253 gardent 3 cas et 21 assertions. Le lot
préparé atteint 141 conversions et 902 fichiers JavaScript actifs.
Les trois suites Node des commentaires, de l’expérience et du
recrutement ajoutent 14 cas et 58 assertions identiques. Le comparateur
reconnaît le premier argument de l’assertion Node importée directement
et refuse un argument déplacé devant un autre calcul ou un alias
masqué. Le brouillon du lanceur de reprise
navigateur porte ses signatures en TypeScript. Sa preuve Linux
native doit être régénérée avant toute intégration.

Le contrôle des commentaires compare les chemins reconnus depuis
`ea4532190`. Les 908 commentaires ont les mêmes empreintes après
rattachement des chemins, sans ajout ni retrait. L’outil de
préparation reporte aussi ces entrées pour les prochaines conversions.

Le pilote 52702230855 valide 2 fichiers au premier envoi. Ils
gardent 12 cas et 153 assertions, y compris dans la branche
de préparation. La première correction 52706007708 poursuit les
18 refus sans modifier le seuil. La préparation atteint 143 ports
et laisse 900 JavaScript actifs. Le lint complet avait repéré quatre
déclarations temporaires remplacées par leur source TypeScript.
Elles sont retirées du périmètre versionné et conservées avec les
preuves locales. Le témoin des signatures garde ses contrôles avec
la déclaration encore active de la fixture mobile.

Les deux dernières reprises locales couvrent les gestes de la
carte et l’introduction de campagne. Elles gardent 11 cas et
234 assertions. Le harnais reconnaît une garde sur un double
Vitest uniquement avec l’import connu. Il conserve aussi l’ordre
d’évaluation quand deux gardes validées contrôlent une même
valeur. Le regroupement atteint 145 ports et laisse 898 fichiers
JavaScript actifs. Ce volume entre dans l’objectif d’environ
150 ports pour lancer le précontrôle exact, puis la qualification
si ce premier contrôle passe. Le suivi des chemins CLI reconnaît
le chemin relatif résolu avec `fileURLToPath` et `import.meta.url`.
Il laisse intacts les chemins dont les liaisons sont masquées.
Les 145 renommages sont reconnus face à la version publiée.

Le premier précontrôle du commit `79054d86f` signale un dépassement
du délai de 20 secondes dans le test d’inférence des types Playwright
au groupe de couverture 3. Les sources positive et négative partagent
maintenant un programme de diagnostic initial. Le candidat garde son
programme indépendant et l’assertion sur tous ses diagnostics. Le même
précontrôle doit passer sur le commit corrigé avant qualification.

Le précontrôle 52710789212 confirme le test d’inférence et le parcours
navigateur. La réconciliation exige des mesures à jour pour neuf
modules. Le candidat de 141 ports (902 JavaScript actifs) diffère
`visual-changes`, `hosted-library-code-interactions`,
`no-hidden-native-ui` et `no-hidden-native-template`. Leurs ports et
leurs consommateurs restent conservés dans le commit `55d03599b`.
La configuration Vitest a 16 cas verts et 100 % aux quatre mesures
après ajout du témoin de rejeu. Le démarrage du worker de stockage
passe le témoin natif existant à 100 %. Sa mesure fait désormais
partie du rapprochement GitHub du commit exact.

Trois suites rejoignent le candidat sur sa base de publication, avec
15 cas et 90 assertions identiques. Deux viennent du pilote et une
du reçu de campagne. Le candidat comprend maintenant 144 ports et
899 fichiers JavaScript actifs. Le lot initial est conservé sur
`55d03599b`, avec les quatre ports différés.

Le troisième pilote clôture à 7 sur 20 après le rejeu de la dernière
correction 52709662428. Les trois derniers ports conservent 8 cas et
131 assertions. Le candidat intègre 147 conversions et laisse 896
fichiers JavaScript actifs. Aucun départ de vague de 50 sous le seuil
fixé à 10. Les refus restants sont consignés dans le point d’entrée.

Le candidat de 147 passe TypeScript strict et garde les 908
empreintes de commentaires. La suppression historique du comparateur
de bibliothèque reste rattachée au fichier JavaScript différé.

La qualification complète 52714697539 du commit `05601760d` passe.
Le rapport intégral et son attestation GitHub ont été authentifiés.
Le commit de publication rattache ces références à Pages. Le code
applicatif, les tests et les outils sont identiques au commit qualifié.
Vérifier maintenant GitHub Pages et le reçu Safari du même déploiement.

Le commit `379183283` a été poussé sur `main` après la qualification
complète 52714697539. Pages 52719158952 vérifie le déploiement. La
préparation suivante regroupe sept conversions et 889 JavaScript
actifs. TypeScript strict et les 154 tests des 17 suites ciblées
passent. Les preuves authentifiées rétablissent deux ports de règles
de visibilité. Les mesures du CLI CSS, du lanceur navigateur, de
l’outil Git et du rapprochement des règles restent liées aux sources
exactes. La mesure dédiée Prettier 52719673466 reste à authentifier.

La preuve [Prettier 52720088338](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52720088338)
est authentifiée sur `e351107fe`, artefact `18228720415`, pour le CLI et
la configuration. La configuration a six instructions couvertes et
aucune fonction exécutable. Les quatre métriques de chaque source
sont à 100 %.

Quatre ports du pont OPFS rejoignent la préparation suivante avec
un contrat partagé pour le double Chromium. Le rejeu du scénario
complet conserve les 68 appels d’assertions, dont six dans les
quatre fichiers convertis. La comparaison AST confirme les gardes
et le report des suppressions historiques conserve les mêmes comptes.
TypeScript strict, lint indexé et contrôles de style passent. La
préparation compte onze ports et laisse 885 fichiers JavaScript
actifs. Continuer les parcours du pont de stockage.

Le quatrième pilote DeepSeek conserve 103 cas et 2 587 assertions
de référence. Le reçu `52713665775` a été authentifié avec Python 3.13
après une incompatibilité locale avec Python 3.9. Le rejeu donne
zéro port accepté sur 20. La correction `52718344125` s’est arrêtée
sur des réservations encore ouvertes après rapprochement. Aucun
nouvel envoi n’a été relancé sur ces réservations.

Pages 52719158952 et Safari 52723888914 sont verts sur `379183283`.
Les cinq fichiers publics concordent avec l’artefact `18226823691`.
L’artefact Safari `18127775339` a été authentifié sur le paquet et le
pilote identiques. Il reste 896 JavaScript actifs sur `main`.

Quatre scénarios de stockage rejoignent la préparation suivante, qui
compte quinze ports et 881 JavaScript actifs. Les appels et résultats
par fichier restent identiques. Le pont natif compte 68 appels et le
pont autonome 31. Chaque parcours de concurrence garde son refus
capturé par la course de promesses. Toutes les suites navigateur
aboutissent. Le comparateur accepte le report d’une clé de chaînes
constantes du même bloc dans une garde d’index. Ses cas couvrent
aussi les clés dynamiques et les portées imbriquées refusées. Les
89 cas ciblés, les cinq cas du hook et les quatre métriques du
comparateur de clés à 100 % sont vérifiés.

La persistance des fichiers atteint 81 lignes utiles après typage
et gardes, au-dessus du lint. La persistance automatique conserve
son assertion, mais l’alias lu dans le bloc `try` vient d’un autre
bloc. Les deux brouillons sont gardés dans
`/private/tmp/goonk-261230-opfs-replay.RwkmCW`. Aucun transfert de
baseline n’est appliqué à ces fichiers. Poursuivre les autres ports.

Six conversions rejoignent la préparation, qui compte 21 ports et
875 JavaScript actifs. Les doubles d’armée et de toucher gardent
les mêmes résultats dans quatre suites. Avec le rapprochement
d’inventaire, le cache visuel, le paquet moteur et la mise à jour
hors ligne, le rejeu cumule 54 cas et 678 assertions à l’identique.
Les gardes sur un résultat attendu conservent la position de la
première lecture après `await`. Le comparateur refuse de déplacer
cette lecture devant un autre appel. TypeScript strict et lint
indexé passent. Le signal navigateur hérité de la suite hors ligne
reste compté une fois sur son nouveau chemin.

Le test du menu garde 13 cas et 33 assertions, mais son bloc principal
atteint 81 lignes utiles après typage et gardes. Son brouillon est
conservé dans `/private/tmp/goonk-261230-rejeu-commandes.IydFK7`.
Le fichier JavaScript reste actif. La vérification en lecture seule
des tâches DeepSeek confirme que la dernière correction demeure
arrêtée. Continuer les ports locaux.

Cinq suites de plus rejoignent la préparation, qui compte 26
ports et 870 JavaScript actifs. Les 91 cas et 802 assertions
du rejeu élargi conservent leurs résultats. Le contrat de reprise
ne demande que les propriétés de fenêtre qu’il lit. Le code
exécutable de la reprise et des deux adaptateurs d’événements et
de commandes reste identique après effacement des types. Les
gardes des boucles d’assertions conservent l’unique instruction
d’origine. Le périmètre est vert après retrait des deux entrées
de déclarations et sélection du comparateur de clés pour la
couverture. Les vérifications strictes du navigateur et des outils
qualité, le lint et le transfert des styles passent. Continuer les
ports locaux et regrouper la prochaine qualification.

Cinq suites supplémentaires entrent en préparation. Le total est de
31 ports et 865 fichiers JavaScript actifs. Le rejeu des suites de
langue, réglages de carte, pincement, widgets et incidence CSS
conserve les 15 cas exécutés et les 132 assertions. Le contrat de
capture conserve 4 cas et 13 assertions dans son rejeu local. Son
prédécesseur diffère de celui sur main et empêche le report des styles
sur la base du lot. Son brouillon est conservé dans
`/private/tmp/goonk-261230-capture-port.GsWpXL`. Continuer avec les
outils P08 et les suites P09 avant le contrôle complet.

Deux ports de l’outillage portent la préparation à 33 conversions et
863 fichiers JavaScript actifs. Le témoin Prettier conserve un cas et
trois assertions. La partition V8 native de la configuration produit
des rapports avant et après identiques, avec une couverture à 100 %.
Le module des écarts visuels conserve le même AST après effacement
des types. Les comparateurs et la qualification visuelle gardent
26 cas et 151 appels d’assertion. La couverture ciblée du module est
à 100 %. Le strict, le lint et le périmètre passent. Les styles
hérités sont comptés sur le nouveau chemin. Le test du validateur
anonyme reste différé car son alias indexé ne passe pas encore le
comparateur. Son brouillon est conservé dans
`/private/tmp/goonk-261230-anonymous-proof.BjXxgA`.
Le dernier contrôle en lecture seule du registre confirme que la
correction DeepSeek demeure arrêtée. Poursuivre les ports locaux.

Les tests du bouton à menu et du passage en plein écran portent la
préparation à 35 ports et 861 fichiers JavaScript actifs. Les deux
suites migrées conservent quatre cas et huit assertions. Leurs rejeux
élargis conservent 28 cas et 309 appels. Les reçus lient chaque trace
au JavaScript et au TypeScript exacts. La comparaison après effacement
des types vérifie aussi le bouton et le passage en plein écran côté jeu.
Les configurations strictes de l’interface, du navigateur et des outils
qualité ainsi que le lint indexé passent. Le rapprochement du périmètre
est vert. Le prochain groupe traite les doubles partagés de l’échange
de héros. Le contrôle complet et la publication attendent le regroupement.

Le double partagé de l’échange de héros et son test de portrait
portent la préparation à 37 ports et 859 fichiers JavaScript actifs.
Le rejeu des 19 suites conserve les 111 cas et 2 767 assertions.
La vérification du panneau se fait à sa première recherche. Le cas
réservé à la vue classique conserve ainsi son panneau absent. La
garde de la cible d’un clic est reconnue uniquement pour le double
rejoué. La déclaration séparée du double est remplacée par les
types de son implémentation. Continuer avec les autres doubles
d’interaction et regrouper avant la qualification.

Le double des signaux porte la préparation à 38 ports et
858 fichiers JavaScript actifs. Les 62 importeurs passent au chemin
TypeScript. L’AST du double reste identique après effacement des types.
Les 183 suites conservent leurs 899 cas réussis. Une répétition
supplémentaire d’une assertion du grimoire au rejeu initial se
répercute sur trois relevés. Les trois rejeux isolés de chaque version
produisent les mêmes résultats et les mêmes relevés. Le double conserve
ses 22 signaux hérités et les comptes concordent sur les 68 fichiers
surveillés. Les six diagnostics hérités de structure ont été reportés.
Le strict, le lint et le périmètre passent. Le lot continue
avec les doubles des interactions tactiles et des lecteurs.

Le double tactile porte la préparation à 39 ports et 857 fichiers
JavaScript actifs. Les 116 importeurs passent au chemin TypeScript. Les empreintes
de 19 tests déjà migrés suivent leurs seuls changements d’import.
Le rejeu conserve 155 suites, 719 cas et 4 827 appels d’assertion.
Les trois comparaisons isolées de la suite des sauvegardes reproduisent
exactement ses 12 appels. Sa comparaison en parallèle donnait parfois
un passage de moins dans l’assertion réessayée de mise au point.
Les deux signaux hérités du double restent comptés.

Le compteur Vitest est remis à zéro avant chaque cas. Selon la suite,
le précédent relevé global pouvait cumuler les appels de plusieurs cas.
Le rejeu des deux versions du double a été refait avec le compteur
corrigé. Un test local démontre que trois cas avec 2, 1 et 3 assertions
globales ou locales sont comptés séparément. Un cas qui promet deux
assertions et n’en exécute qu’une échoue toujours. Employer ce compteur
pour les prochains reçus et la qualification préparée.

Le double d’interaction de l’échange, le test des droits de la
garnison et le test de taille portent la préparation à 42 ports et
854 fichiers JavaScript actifs. Les rejeux de l’échange de héros et
du suivi de taille conservent 133 cas et 732 assertions. Les gardes
s’appliquent aux contrôles et aux dimensions attendus par les doubles.
Le code exécutable qui met les dimensions en cache reste identique.
Les reçus identifient le prédécesseur exact sur la base de qualification.
Les imports déjà migrés de ces prédécesseurs ont été vérifiés.
Le seuil de qualification du lot reste inchangé.

La nouvelle passe mécanique sur 96 suites dépendant des doubles
typés n’a produit aucun port immédiatement validable. Les sources
restent à reprendre par groupes de contrats partagés. Les diagnostics
de la passe restent dans `/private/tmp/goonk-261230-mecanique-apres-doubles.awHfo3`.

Le test de démarrage, deux suites de l’échange de héros et le double
de jeu mobile portent la préparation à 46 ports et 850 fichiers
JavaScript actifs. Les rejeux conservent 246 cas et 1 503 assertions
avec le compteur par cas. Les gardes sont limitées aux données
requises par les tests. Les globales de démarrage et le remplacement
de la méthode de défilement gardent leur code exécutable. Les 35
importeurs du double ne changent que d’extension. Trois empreintes
de rejeu suivent ce déplacement après comparaison des assertions.

Sur 89 suites du dernier échantillon avec des diagnostics
d’accès ou de paramètres optionnels, deux avaient exclusivement
ces diagnostics après inférence. Une seule proposition avec garde
atteint le strict et elle reste bloquée au lint. Les ports locaux
continuent. Le registre DeepSeek est inchangé en lecture seule.

Le double de l’environnement mobile porte la préparation à 47 ports
et 849 fichiers JavaScript actifs. Les 77 suites conservent 272 cas
et 1 710 assertions. Les gardes couvrent la lecture des dimensions et
l’itération des styles. Les formes navigateur et moteur sont décrites
par les seules capacités utilisées par le double. Les 75 importeurs
migrent par extension seule. Les reçus des tests déjà convertis
suivent ce changement après le rejeu. Les deux signaux hérités,
le strict, le lint et le périmètre restent verts.

Les tests de carte et d’amélioration de troupes portent la
préparation à 49 ports et 847 fichiers JavaScript actifs. Les deux
suites Vitest conservent 8 cas et 49 assertions. Le validateur trace
l’ordre d’évaluation jusque dans le premier argument de `within`
importée depuis `storybook/test`. Ses 33 cas couvrent aussi les
liaisons différentes et l’appel optionnel.

La commande ERA est différée. Son brouillon strict et ses rejeux
Vitest et Node conservent cinq cas et 26 assertions. Le lint signale
des écarts lorsque la source quitte `scripts/era-bridge`, à résoudre
avant d’intégrer cette conversion.

Le double du menu de construction porte la préparation à 50 ports
et 846 fichiers JavaScript actifs. Ses types reprennent le contrat
du menu. Les champs du double et la méthode de décodage image
facultative de JSDOM sont décrits sans ajout de code exécutable. Les
neuf suites importatrices gardent 48 cas et 301 assertions. Utiliser
ces types pour reprendre les suites du menu dans le lot suivant.

Le double des commandes du menu de construction et le test de son
actualisation au redimensionnement portent la préparation à 52 ports
et 844 fichiers JavaScript actifs. Un garde vérifie que le bouton
existe et un autre vérifie la première observation de taille. Le
rejeu des six suites conserve 33 cas et 173 assertions. Le test
converti en représente trois et huit respectivement. Continuer avec
les autres suites du même menu.

Les suites de cycle du menu de construction et de libération mémoire
portent la préparation à 54 ports et 842 fichiers JavaScript actifs.
Leurs 13 cas et 47 assertions passent au rejeu. Les six suites
du menu conservent 33 cas et 173 assertions. Le double du minuteur
décrit les deux opérations exercées. Le contrat des commandes accepte
les expressions régulières déjà reçues par les requêtes accessibles.
Ce changement de type préserve le code exécutable. Reprendre les
suites d’inventaire et de projets du menu.

Les suites de liste et de projets du menu de construction portent
la préparation à 56 ports et 840 fichiers JavaScript actifs. Leurs
10 cas et 59 assertions sont préservés. Les types reflètent les
valeurs déjà traitées par le menu, dont une référence de ville nulle
et une liste de bâtiments absente. La comparaison après effacement
confirme l’identité du code exécutable des cinq modules concernés
et du double de test. Les neuf suites conservent 48 cas et
301 assertions. Poursuivre avec la suite de détail du menu.

Le détail du menu de construction porte la préparation à 57 ports
et 839 fichiers JavaScript actifs. Ses sept cas et 59 assertions
restent identiques. Poursuivre avec les doubles de combat tactile.

La suite `timed-wait` conserve sa source JavaScript. Le candidat
retenait une référence forte après l’annulation du signal. Le test
de collecte a détecté cette rétention. La conversion de sa fixture
mémoire passe le rejeu, mais le lint refuse l’appel d’une valeur
externe affinée seulement en `Function`. Les deux candidats sont
différés le temps de décrire un garde d’appel sûr et de limiter la
durée de vie du signal.

Le double des commandes de combat tactile porte la préparation à 58
ports et 838 fichiers JavaScript actifs. Ses 24 suites importatrices
conservent 76 cas et 467 assertions. Les gardes imbriqués du groupe
de confirmation conservent l’ordre de la requête et de l’index.
Le contrôle du harnais vérifie aussi le refus d’un changement
d’index. Reprendre le double de surface de combat et ses suites.

Le double de surface de combat porte la préparation à 59 ports
et 837 fichiers JavaScript actifs. Il garde le signal hérité.
Les 23 suites importatrices gardent 71 cas et 428 assertions.
Les gardes vérifient les canvas, le double du rendu et les
coordonnées du dernier dessin avant de rejouer le geste. Les quatre
reçus concernés suivent l’import. Poursuivre les suites de combat
qui utilisent les deux doubles typés.

Les suites du shell mobile, de la zone de jeu et de la carte
aléatoire portent la préparation à 62 ports et 834 fichiers
JavaScript actifs. Le rejeu exact garde 8 cas et 56 assertions.
La suite de compatibilité conserve ses deux signaux hérités de
redimensionnement. Poursuivre les suites de combat liées aux deux
doubles et préparer la qualification du lot après regroupement.

Les suites des limites tactiles et du plan vertical portent la
préparation à 64 ports et 832 fichiers JavaScript actifs. Le rejeu
garde 11 cas et 74 assertions. Les huit signaux hérités sont
conservés. Les 24 suites qui utilisent le double des commandes
gardent 76 cas et 467 assertions. L’affinement des doubles Vitest
reconnaît la lecture de leur minuteur en propriété de rappel.
Le contrôle du harnais vérifie aussi le refus d’une référence
sortie de son contexte.

La confirmation de combat est différée à cause de sa taille après
typage. La prévisualisation attend un contrat précis pour ses
doubles de canevas et de préférence de mouvement. Le double des
commandes d’échange reste en JavaScript. Le rejeu a détecté que
son candidat affirmait la présence d’un panneau que l’échange
classique laisse volontairement absent.

Les quatre suites Node du démarrage, de l’ABI WebAssembly, du Pit
Master et des portraits HD portent la préparation à 68 ports et
828 fichiers JavaScript actifs. Le rejeu par nom, résultat et
méthode d’assertion garde 10 cas et 155 assertions Node. Le contrôle
C++ embarqué dans la suite Pit Master passe aussi. Les trois sources
de portraits ont été matérialisées dans la copie de préparation à
partir des octets exacts de Git. Le rejeu final confirme les traces
avec l’instrumentation versionnée. Poursuivre les suites Node ciblées.

Les quatre suites Node des profils ERA, du Golem, de la Fée et du
Donjon portent la préparation à 72 ports et 824 fichiers JavaScript
actifs. Douze cas exécutés et 60 assertions Node sont préservés.
Le cas conditionnel du Golem garde le statut de la référence. Les
contrôles C++ du Donjon et de la Fée restent verts. Les déclarations
du lanceur de sorts et de ses projectiles reflètent les données
existantes. Poursuivre les suites de données et de contrats.

Les trois suites de combat automatique, de catégories ERA et
d’admission portent la préparation à 75 ports et 821 fichiers
JavaScript actifs. Le rejeu garde les 10 cas et 56 assertions
Node. La déclaration des paramètres ERA expose les bits résiduels
déjà produits.

Les deux sondes C++ de durée de vie des clones et du vampire
gardent leur source JavaScript. Leurs candidats stricts conservent
leurs deux cas et quatre assertions Node. Le formatage des
fonctions imbriquant les sondes C++ dépasse toutefois la limite
de 80 lignes. Garder la référence de rejeu pour reprendre le lot
de sondes quand le périmètre de leurs fixtures sera résolu.

Le contrôle de l’outillage a révélé une omission dans les copies
isolées du hook et du lint après l’extraction des liaisons de garde.
Le module est ajouté aux trois listes de copie. Les 48 cas Vitest
et les cinq cas Node ciblés passent. La référence de lisibilité
est remise aux chemins JavaScript des deux sondes différées.
La préparation conserve ses 75 ports et 821 fichiers JavaScript
actifs. Reprendre par la règle de restriction des identifiants.

La règle de restriction des identifiants reste en JavaScript après
deux essais. Ses sélecteurs ESLint exigent un contrat compatible
avec `RuleListener`. Le port mécanique du module de preuve des
scripts V8 anonymes porte la préparation à 76 ports et ramène
le JavaScript actif à 820 fichiers. Le typage strict passe et
l’AST exécutable est identique. Les 53 cas Node et les trois cas
Vitest restent verts, avec 23 appels à `expect` dans ces derniers.
Poursuivre les ports des contrats et de l’outillage de couverture.

Le port de la suite du pont ERA porte la préparation à 77 ports
et 819 fichiers JavaScript actifs. Son seul cas et son assertion
Node sont identiques au rejeu. Les 30 sondes C++ compilent et
passent avec ASan et UBSan. Le garde refuse un candidat de
compilateur absent avant son exécution.

Le recompositeur diagnostic des couvertures enfants référence
encore trois anciennes cibles de commandes migrées. Le rejeu
des chemins `.mts` montre que le protocole de preuve exige des
modules `.mjs` sans transformation. Les anciennes listes sont
conservées tant que la correspondance des compteurs et des
sources TypeScript n’est pas prouvée. Le contrôle final de
qualification continue d’utiliser la réconciliation publiée.

Le témoin Node des scripts V8 anonymes passe aussi en TypeScript.
Le rejeu garde un cas et huit assertions. Deux gardes vérifient
la présence des preuves avant lecture. Le total de préparation
atteint 78 ports, avec 818 fichiers JavaScript actifs. Les
références des dossiers de tests et du harnais baissent du nombre
de ports effectués.

Les deux suites des remplacements ERA et des options de
recrutement portent la préparation à 80 ports et 816 fichiers
JavaScript actifs. Les contrats des compilateurs décrivent leurs
résultats sans modifier les sources JavaScript. Le rejeu garde
cinq cas, 13 assertions Node et le statut du cas conditionnel
dépendant de l’archive source. La sonde native des remplacements
est verte sous UBSan.

Le serveur statique passe le rejeu de trois cas et 23 assertions.
Les six réponses HTTP de ses deux configurations sont identiques.
Le contrôle d’approbation a refusé la modification du vérificateur
de renommage à cause de la protection du périmètre historique.
Le candidat reste en attente avec sa preuve et les règles
demeurent intactes. Les suites de confirmation mobile et de
qualification conservent 24 cas au rejeu. Le formatage des
candidats TypeScript dépasse toutefois la limite de taille. Le
code JavaScript de ces deux suites reste actif.

Les tests des fiches de combat, du score et du contrôle des
commentaires C++ portent la préparation à 83 ports et 813
fichiers JavaScript actifs. Les quatre cas et 23 assertions Node
ainsi que les cinq cas et 21 assertions Vitest sont préservés.
La projection d’inspection et le résultat de défaite sans requête
ont des contrats TypeScript. Leurs AST exécutables sont identiques.
Les suites du lancement de partie et de la présentation de combat
restent en JavaScript à cause de la limite de taille après
formatage.

Le propriétaire a autorisé la clôture au coût maximal des réservations
expirées depuis plus d’une heure. La tâche existante
[52761515493](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52761515493)
a fermé trois réservations en 9 min 07 s sur `ubuntu-slim`.
Il reste zéro réservation ouverte après cette clôture. Le propriétaire
a demandé de passer immédiatement la tâche de clôture sur
`ubuntu-latest` avec une limite de 40 minutes. Le `main` privé
`2e09faa` contient uniquement ces deux changements dans le workflow.
Le déclenchement reste manuel. L’audit
empêche de relancer l’ancienne correction, qui a ouvert huit
réservations. L’artefact 18227602093 contient cinq réponses
dont l’empreinte correspond au reçu durable. Les trois autres
réservations sont classées. Le
[lot distinct 52763302801](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52763302801)
a démarré avec 20 fichiers. Conserver cette taille tant que le
seuil de 10 réussites sur 20 n’est pas atteint. Les règles et
l’historique du registre sont conservés.

Le port des gardes de commandes en ville a été récupéré parmi
les cinq réponses attestées de la correction interrompue.
Après report des quatre imports déjà migrés, ses six cas et
30 assertions passent sur la préparation. La suite des actions
de garnison conserve deux cas et 24 assertions. La suite des
immunités de créatures conserve quatre cas et 32 assertions
Node, avec le contrôle natif sous UBSan. La préparation atteint
86 ports et 810 fichiers JavaScript actifs. Le signal navigateur
hérité est reporté à quantité constante. Le nouveau lot de 20
fichiers poursuit sa génération en parallèle.

Le double du portrait de ville passe en TypeScript. Le contexte
Canvas décrit les seules méthodes et propriétés utilisées pour
le dessin. Les trois suites appelantes gardent neuf cas et 63
assertions. Les AST exécutables du dessin et du double ne
changent pas. Les deux signaux hérités et les six diagnostics
de lisibilité suivent le fichier. La préparation atteint 87
ports et 809 fichiers JavaScript actifs.

Les fixtures du joueur hébergé passent en TypeScript strict.
Le dialogue de suppression affine sa référence après une garde
explicite. Les 13 suites appelantes gardent les mêmes 71 cas
et 716 assertions. La préparation atteint 88 ports et laisse
808 fichiers JavaScript actifs. Poursuivre les contrats partagés
et intégrer les réponses DeepSeek après rejeu.

Le candidat du catalogue de sorts conserve ses trois cas au
rejeu. Le ternaire imbriqué reste bloquant au lint. Cette
source reste en JavaScript dans l’attente d’un port compatible.

La préparation atteint 90 ports et 806 fichiers JavaScript actifs.
La fixture de capture conserve 47 assertions du contrat Node et
les 16 cas avec 94 assertions Vitest. Le contrat Storybook garde
ses cinq assertions et cible la configuration TypeScript. La
couverture native de cette configuration atteint 55 lignes sur
55 et deux branches sur deux. Le contrôle strict passe.
La première correction DeepSeek 52766906278 termine à 0 sur 20.
Le dernier essai 52769731888 a démarré. Poursuivre les lots de
20 et intégrer les réponses validées après rejeu. Le double du
ramasse-miettes reste différé, le contrôle des appels non sûrs
refuse le type Function renvoyé après la garde typeof.

La préparation atteint 91 ports et 805 fichiers JavaScript actifs.
Le test du cadrage de créatures réutilise les types du script source
via la déclaration du module généré. Ses trois cas et 12 assertions
Node sont identiques. Les quatre cas Node de cadrage et les quatre
cas Vitest du script et de la commande passent. La fixture d’échange
de héros reste différée. Le mode classique accepte un panneau absent
et le rejeu refuse la garde qui exigerait ce panneau dès le montage.
Poursuivre les autres contrats et reprendre les résultats de la
dernière correction DeepSeek après validation.

La préparation atteint 93 ports et 803 fichiers JavaScript actifs.
La déclaration du module ERA généré reprend les types de la source.
Le test PAC garde trois cas et onze assertions Node. Le catalogue
de ressources garde cinq cas et dix assertions Vitest. Une icône
de mod peut omettre la clé réservée aux ressources de base.
Le code exécutable reste identique après effacement des types.
Les deux projets TypeScript stricts, la synchronisation navigateur
et les treize cas Vitest ciblés passent. Le catalogue fait partie
du groupe DeepSeek en cours. Écarter son éventuel doublon au
rapprochement et continuer les autres tests de ressources.

## Capture stable et première série de vingt après reprise

La préparation atteint 97 conversions et 799 fichiers JavaScript actifs.
La dernière correction GitHub Actions `52769731888` a validé trois
fichiers sur vingt. Le rejeu local sur les imports actualisés conserve
dix cas et 60 assertions. Le contrat de capture stable accepte le double
du navigateur et conserve six cas et douze assertions. Les noms, succès
et comptes par cas concordent. TypeScript strict et G0 passent. Aucun
des 1 063 fichiers gelés ne figure dans les changements depuis la base.

Le deuxième groupe de vingt a démarré dans `52773064171`. Rapprocher
les résultats après les corrections et poursuivre vers 150 à 200 ports.
Reprendre `browser-capture-contract.test.mjs` après publication des
changements de fixture du lanceur. Sa conversion conserve quatre cas
et treize assertions sur la préparation, mais le contrôle cumulatif
depuis main inclut aussi le changement de fixture. Le test des noms
de sorts attend une validation du JSON lu par le traducteur.

## Quatre modules partagés de P08

La branche de préparation atteint 101 conversions reconnues depuis
`379183283`. Le registre G0 recense 795 fichiers JavaScript actifs.
La comparaison avec les 1 063 chemins gelés ne donne aucun changement.
Les 23 suites appelantes conservent 93 cas réussis et 863 assertions,
comparés par chemin et par nom de test. La double vue de combat garde
8 cas et 63 assertions, les importations TUM et l’inventaire ERA en
gardent 10 et 46, les notifications en ligne 75 et 754.

La double vue vérifie que le canevas existe après synchronisation.
La préparation des alertes vérifie le bouton de connexion avec
`required`. Seul ce module supplémentaire rejoint la liste des
modules rejoués dans `migration-required-guard.mts`. Les 30 tests du
validateur passent. Cinq essais négatifs confirment le rejet d'un
autre module, d'un appel supprimé, d'un texte modifié, d'un faux import
et d'une étiquette calculée. Les deux signaux navigateur existants
changent de chemin à nombre constant.

Pour les prochaines propositions DeepSeek, tenir compte des imports
de ces quatre modules maintenant en `.mts`, dont les suites de
notifications tardives et d’inventaire ERA dans le deuxième groupe.
Rejouer les propositions retenues sur cette branche et viser 150 à
200 conversions avant qualification, publication Pages et Safari.

## Preuves G2 et rapports de comparaison

La préparation atteint 104 conversions et 792 fichiers JavaScript actifs.
Les trois suites G2 conservent 29 tests et 74 assertions. Les deux
suites des rapports conservent 11 tests et 81 assertions, dont les
sept cas du rendu écarté par la dernière correction du premier groupe.
Le contrat partagé de rapport distingue les résultats avec et sans
mesure de pixels. Aucun seuil visuel ni texte de rapport ne change.

La simulation des commandes GitHub rejoint la liste des modules
rejoués qui utilisent la garde `required`. Les 30 tests du validateur
et cinq contre-exemples passent. Le contrôle rejette les modifications
des conditions, des textes et de la source de la garde. Les appels
GitHub réels et les preuves publiées restent inchangés.

Le test de la file visuelle reste en JavaScript. Le prochain travail
sur son contrat doit traiter le résultat nullable de `nextJob` dans
les assertions, sans les modifier. Poursuivre les conversions du
deuxième groupe et des outils visuels avant la qualification groupée.

## Planification des captures et consentement aux notifications

Le lot en préparation sur `379183283` atteint 107 conversions et
789 fichiers JavaScript actifs. Le rejeu groupé retrouve les mêmes
noms, succès et comptes d’assertions par test. Les 16 cas de répartition
des captures conservent 94 assertions. Les cinq cas du planificateur en
conservent 29 et les deux cas de consentement en conservent 22.
Le contrat de comparaison représente aussi une liste de captures absente,
que le test vérifie comme non capturée. Aucun seuil ni scénario ne change.

TypeScript strict, lint des candidats et G0 passent. Les 1 063 chemins
gelés sont intacts. Le deuxième envoi de vingt est en cours de traitement
sur GitHub Actions `52773064171`. Vérifier ses résultats et ses corrections
avant l’intégration, en tenant compte des imports de fixtures migrés.
Poursuivre la préparation vers 150 à 200 conversions puis qualifier,
publier sur Pages et vérifier Safari.

## Montage des dialogues et remplacement du curseur

La préparation atteint 109 conversions et 787 fichiers JavaScript actifs.
Le premier passage du deuxième groupe, `52773064171`, a admis un fichier
sur vingt. Le test de montage des dialogues reprend l’import déjà migré
de la simulation des gestes. Sur la base du générateur le compteur
cumulatif donnait 15 puis 20 pour les deux versions. Sur la préparation,
le compteur remis à zéro entre les tests donne 15 puis 5 pour chacune.
Le test du curseur retiré conserve les 13 assertions du cas initial.
Le rejeu groupé retrouve trois cas et 33 assertions avec les mêmes noms.

La première correction `52777231607` est en cours. Ne pas réintégrer
la suite des dialogues. Rejouer les autres candidats admis sur les
imports de la préparation. Poursuivre les lots de vingt tant que le
groupe reste sous dix réussites. Qualification et publication groupées
à partir de 150 conversions, puis Safari.

## Archives temporaires et contrats ERA

La préparation atteint 113 conversions sur la base de `379183283`.
Il reste 783 fichiers JavaScript actifs sur cette branche et 896 en ligne.
Les quatre suites Vitest de lecture XHR, de décodage DEF, de génération
de ressources et de compatibilité ERA conservent 10 cas et 53 assertions.
Le rejeu compare les noms, résultats et compteurs individuels. Le contrôle
des gardes, TypeScript strict, ESLint, le formatage et la réconciliation
de l’inventaire passent. Aucun des 1 063 chemins gelés ne change.
La règle de nommage du résultat de rendu garde son unique occurrence
dans le test de compatibilité après changement d’extension.

Le préchargement attend un contrat pour la lecture directe dans la Map.
Les parseurs restent différés pour le retrait de répertoire par pop()
dans l’appel de nettoyage et les tableaux numériques non typés.
La correction `52777231607` est toujours en cours au dernier contrôle.
Intégrer les prochains résultats après rejeu, sans doublon avec les
dialogues. Viser 150 à 200 conversions avant qualification, Pages et Safari.

## Mana et scénarios de la matrice mobile

La branche de préparation atteint 119 conversions, avec 777 fichiers
JavaScript actifs contre 896 publiés. Le test du mana utilise le type
de JSDOM installé dans le dossier qualité. Le rejeu Node garde cinq cas
et 22 assertions. Les appels du moteur dans la matrice reprennent les
six paramètres de la commande déclarée dans les types du moteur.

Sous Chromium en français à 430 px, les deux passages avant et après
conversion donnent des rapports identiques, géométrie comprise, sans
anomalie. Les scénarios des troupes gardent 23 assertions sur cinq cas,
la connexion 18 sur trois, les avis du salon 17 sur quatre, les résultats
de combat 14 sur trois et la progression 12 sur trois. Deux cas de
chargement restés en JavaScript ont également servi de témoins.
Les compteurs des modules excluent les assertions communes du lanceur.
Les références de style ont conservé les diagnostics hérités.
TypeScript strict, lint, formatage et inventaire passent. Aucun des
1 063 fichiers gelés ne change.

Le compagnon sans identifiants, les textes éventuellement absents dans
les assertions du ciblage et la taille de fenêtre nullable du chargement
restent à traiter. Reprendre les contrats des autres parcours navigateur
et les corrections du deuxième groupe DeepSeek, en cours sur `52777231607`
au dernier contrôle. Il manque 31 conversions pour atteindre 150 avant
qualification complète, publication groupée et vérification Safari.

## Services de ville, construction et barre du héros

La préparation atteint 122 ports et 774 fichiers JavaScript actifs.
Sur Chromium en français à 430 px, les 17 scénarios de ville en mode
stable, forge comprise, produisent des rapports identiques, sans
anomalie. Les services gardent 25 assertions et la construction 22.
Le parcours de la barre du héros garde ses 82 assertions sur les cinq
formats paysage dans Chromium et WebKit. Le lanceur de reprise résout
le nouveau chemin TypeScript. Les 29 références obsolètes de la matrice
des parcours et le nouveau chemin de la barre sont à jour. Les 11 tests
du contrat des parcours gardent 30 assertions avec la barre en JS puis
en TS. Types stricts, style, formatage et inventaire vérifiés. Les
1 063 chemins gelés restent intacts.

Avant qualification, vérifier les liaisons historiques ERA. Le fichier
`scripts/era-bridge/compatibility/source-bindings.json` cite encore
`tests/era-roster-options.test.mjs`. Le port a deux gardes et sa preuve
de rejeu est dans l’inventaire. Le reçu réservé au simple effacement des
types ne le couvre pas. Préserver les empreintes historiques et vérifier
les autres références des douze suites ERA avec gardes.

La première correction DeepSeek `52777231607` n’a ajouté aucun port.
La deuxième `52781364290` est en cours. Rejouer les candidats admis
et poursuivre les groupes de vingt sous dix réussites. Il manque 28
ports avant le seuil de 150 pour qualification, Pages et Safari.

## Liaisons ERA et menu d’échange de la carte

La préparation atteint 123 conversions et laisse 773 fichiers JavaScript
actifs, contre 896 en ligne. Sur les douze tests ERA migrés dans ce lot,
seul `era-roster-options` apparaît dans les sources de l’inventaire ERA.
Ses quatre références gardent l’empreinte historique de `379183283`.
Le rejeu du JS et du TS avec deux gardes conserve 3 cas et 12 assertions.
Les neuf tests de compatibilité passent avec les sources TUM, y compris
la régénération à l’octet près. Les six cas Vitest des outils d’inventaire
et de ligne de commande passent également.

Le contrôle exhaustif des 35 anciens reçus a trouvé deux changements
ultérieurs au port initial. Les suites des niveaux initiaux et des
options WoG ont reçu des schémas Zod dans `2e8d05389`. Le JS antérieur
à `08b2983a3`, le premier port et les suites actuelles gardent les mêmes
4 cas et 34 assertions, avec exécution des sondes natives sous UBSan.
Les 7 liaisons de calcul et les 15 des options mithril sont vérifiées.
Le reçu `guarded-test-revalidation.json` complète les reçus de type
inchangés et vérifie les empreintes, les compteurs par méthode et la
correspondance avec l’inventaire. Les 36 couples sont vérifiés.
Les essais négatifs rejettent notamment une cible altérée, un intermédiaire
absent et un compte d’assertions modifié. Aucun chemin gelé ne change.

Le menu d’échange a été rejoué en français et anglais sur Chromium et
WebKit en portrait et paysage. Les huit rapports avant et après sont
identiques. Les trois cycles par combinaison donnent 160 assertions
directes et 24 du pont. La référence des scripts de page conserve ses
trois occurrences. Poursuivre les conversions et le suivi de la deuxième
correction DeepSeek `52781364290`. Il manque 27 ports pour atteindre
150 avant qualification, publication Pages et vérification Safari.

### Parcours de combat et de recrutement du 30 décembre

La préparation atteint 125 ports et 771 fichiers JavaScript actifs.
Avant et après conversion, Chromium et WebKit reproduisent les 16 cas
des libellés de combat (128 assertions) et les 64 cycles du menu
(648 assertions) en français et anglais. Le contrat couvre les 146
entrées de la matrice. TypeScript strict, lint, format et inventaire
passent. Le commentaire de wasm-constant suit le renommage avec la
même empreinte, le contrôle maintient 908 commentaires.

La fermeture privée sur main utilise ubuntu-latest et 40 minutes
depuis 2e09faa. Seuls ces deux réglages ont changé. Suivre la dernière
correction 52781364290 et poursuivre par groupes de 20 sous 10 succès.
Il manque 25 ports avant le seuil de qualification, Pages et Safari.

### En-têtes et navigation au clavier du 30 décembre

La branche de préparation atteint 127 conversions et 769 fichiers
JavaScript actifs. Chromium et WebKit reproduisent les 692 assertions
des 16 cas d’en-têtes en français et anglais. Les 18 écrans, dans
deux orientations sur les deux moteurs, conservent 4 316 assertions,
dont 2 880 contrôles du focus. Le contrat partagé décrit les entrées
de focus, les commandes et les états de la matrice. TypeScript strict,
comparaison après retrait des gardes, format, lint et inventaire passent.
Les trois entrées de lisibilité gardent leurs sept occurrences.
Les 1 063 fichiers gelés restent intacts.

Le deuxième lot DeepSeek a terminé à 1/20 après 52781364290.
Le seul succès est déjà intégré. Le troisième lot de 20 a démarré
automatiquement sous 52785797096. Continuer les conversions en parallèle.
Il manque 23 ports pour atteindre 150 avant qualification, Pages et Safari.

### Banques, archives ERA et réception des transferts du 30 décembre

La préparation atteint 132 conversions. Il reste 764 fichiers JavaScript
actifs et 18 conversions avant le seuil de qualification. Les archives
et emplacements de gardes conservent 7 cas et 39 assertions. Les deux
suites de compilation des banques conservent 7 cas et 38 assertions.
La réception immédiate des transferts entre héros conserve 3 cas et
12 assertions. Le rejeu groupé confirme les mêmes 17 cas et 89 assertions.
Les contrats de compilation décrivent les sorties après validation des
poids et des gardes. Les déclarations ont aussi été contrôlées avec
skipLibCheck désactivé. TypeScript strict, comparaison après retrait des
gardes, lint, format, transfert du style hérité et inventaire passent.
Aucun des 1 063 fichiers gelés ne change.

Différer scripts-era-reports-100 et recruitment-summary pour la taille
des fonctions. Sur touch-choice et touch-ghost-focus, le compteur Vitest
seul ignore les assertions de storybook/test. La sonde locale séparée
remet le compteur Storybook à zéro par cas et retrouve 10 et 7 assertions
sur 7 et 4 cas. Les promesses de ces assertions manquent d’attente dans
les originaux. Les deux brouillons sont écartés sans toucher au lint ni
aux tests. Pour les imports mixtes comme mobile-hero-carousel, mesurer
les deux compteurs séparément. Poursuivre le suivi de 52785797096 et
les autres conversions avant qualification, Pages et Safari.

### Renforts, équipement, salon, listes et jauges du 30 décembre

137 conversions sur la branche de préparation. Le registre compte
642 tests, 69 outils, 37 sources et 11 prototypes, soit 759 fichiers
JavaScript actifs. Le rejeu des cinq suites DOM conserve les 19 cas
et 81 assertions. Les gardes de présence conservent les lectures
d’origine. TypeScript strict, lint, format, comparaison du code après
retrait des gardes, transfert des diagnostics hérités et inventaire
passent. Aucun fichier gelé modifié.

Différer ui-menu-entries pour le rôle explicitement indéfini. Reprendre
les tests des permissions de partage, cartes des machines de guerre
et actions des troupes. Références Vitest locales de ces suites dans
le dossier temporaire goonk-army-D6cn4o. Suivre le troisième envoi
52785797096. Il manque 13 conversions avant le seuil de qualification.
La révision publique 379183283 reste verte sur Pages 52719158952.

## 30 décembre — Candidat P08 et P09 de 149 conversions

Base publiée `379183283`, branche `migration/p08-p09-apres-147-261230`.
L’inventaire passe de 896 à 747 fichiers actifs. Les 12 dernières suites
gardent les noms, résultats et nombres d’assertions par cas. Armées et
machines de guerre, 16 cas et 131 assertions. Archives et rapports
visuels, 7 et 26. Portraits, 4 et 13. Relances et scripts de page,
16 et 47. Balisage et signaux navigateur, 34 et 58. L’unique signal
des portraits mobiles suit le renommage à plafond identique.
TypeScript strict, lint, format, rapprochement G0 et contrôle des
908 commentaires passent. Aucun changement dans les 1 063 fichiers gelés.

Différer temporary-assets-prefetch pour le contrat de lecture du système
de fichiers. Conserver les assertions d’origine. Le troisième groupe
DeepSeek de 20 fichiers n’a rien validé au premier passage 52785797096.
Suivre la correction 52789410646 puis le rejeu du groupe suivant.
Lancer le précontrôle du candidat, puis sa qualification au même SHA.
Publier après authentification des preuves et vérifier Pages et Safari.

### Correction du candidat après le précontrôle 52791675729

Le contrôle natif source127 détecte une différence d’empreinte sur
SplitButton.tsx. Le composant, son contrat et son test tactile sont
rétablis à l’identique de `379183283`. Le port différé reste dans
`431f760be`. Les liaisons ERA et les fichiers gelés restent inchangés.
Le contrôle des signatures DeepSeek interroge maintenant une déclaration
suivie de hero-equipment-army-fixtures, puisque mobile-fixtures est
déjà typé. Les cinq assertions passent, dont la signature complète
de setupArmyEquipment. Les quatre assertions tactiles et le témoin
natif source127 passent également. TypeScript strict et lint passent.

Candidat corrigé de 148 conversions, 748 fichiers actifs. Relancer
le précontrôle sur cette révision et attendre son succès avant qualify.
Le grimoire est préparé séparément pour le prochain lot dans
`goonk-spell-vidKhc`. Les 12 scénarios Chromium et WebKit à 430 px
en français et anglais donnent 56 assertions et des rapports identiques.

### Dépendances G2 et parcours joueur du lot de 148 conversions

Le dernier groupe de couverture du précontrôle 52791675729 signale
des chemins JavaScript périmés. Le candidat intermédiaire `8bde07657`
n’intégrait pas ce résultat. Les deux parcours de partage et de gestion
d’armée désignent les suites TypeScript. Les dépendances G2 suivent
huit renommages et l’import de progression-screen-cases.types.mts.
Aucun contrôle ni témoin retiré. Les 17 tests des deux registres
passent avec 816 assertions. Vérifier le nouveau précontrôle de la
branche `preflight/p08-p09-148-261230` au SHA corrigé avant qualify.

### Candidat de 146 conversions après rapprochement natif

Claude prend en charge la 3D sur une branche distincte. Continuer P08
et P09, anciens tests compris, sans intervenir sur la 3D.

Le précontrôle 52793374385 passe les suites et les huit groupes Vitest.
Le rapprochement 163417657065 refuse cinq comparateurs, child-merge,
merge-actual-cli et rule-recompose. Les imports de visual-changes et
anonymous-coverage avaient changé. Conserver leurs ports sur `4422a276c`
pour une mesure native complète des consommateurs. Les sept premiers
consommateurs retrouvent les octets qualifiés de `05601760d`. Le dernier
correspond à la mesure native 52715100782. Aucun seuil modifié.
Le test des scripts anonymes reste en TypeScript avec un cas et huit
assertions identiques. Les 27 tests ciblés passent avec TypeScript
strict et le lint. Le registre reconnaît les 146 renommages. Les 1 063
fichiers gelés restent intacts. Reprendre le précontrôle de
`preflight/p08-p09-146-261230`, puis qualifier le SHA exact après succès.
Préparation suivante séparée sur `migration/p08-p09-apres-148-261230`.
La rattacher à la version publiée avant de qualifier le prochain lot.

## Publication des 146 conversions

Le précontrôle 52795812271 et la qualification 52797500631 passent
sur `2288a2e4ac871ddc04f4db1823578c0b3738bdd6`. Le job reconcile
163430078396 a produit l’archive 18260354181. Son empreinte vérifiée
est `edad6f6127244197185bad2bbe1dd52cba073b3dae25dd8fe20be7eb6cc9cca0`.
Le rapport couvre les 33 659 lignes, 38 418 instructions, 8 557 fonctions
et 23 041 branches des 1 121 modules. Le rapprochement G0 est vert.
Seuls les identifiants et empreintes de couverture, le nombre exact de
modules et les deux documents de relais changent pour la publication.
Vérifier Pages, les fichiers servis puis le reçu Safari sur le même SHA.
La suite est préparée sur `migration/p08-p09-apres-148-261230`.

## Préparation séparée après les 146 conversions

Le précontrôle 52795812271 a réussi sur `2288a2e4a`. La qualification
52797500631 a validé sa provenance. Vérifier sa conclusion avant
tout changement sur main. Le quatrième groupe DeepSeek de vingt
fichiers a démarré dans 52797383261. Écarter les doublons, notamment
le test des limites de notifications, et rejouer les offres retenues.

Huit conversions sur la branche suivante, avec 742 fichiers actifs
restants. Les tests de notifications, de couverture des workers, du
lanceur navigateur et des rapports de couverture gardent les mêmes
19 cas et 120 assertions. Les 17 suites de la fixture de notifications
gardent 75 cas et 754 assertions, dont les cas de notifications déjà
comptés. Pour la couverture du relais fictif, employer le même TMPDIR
dédié sous /private/tmp avant et après. Le premier rejeu JS dans le
répertoire temporaire système ne retrouvait pas sample.mjs.

Échange de troupes, grimoire et inspection du combat gardent les
mêmes rapports sous Chromium et WebKit, français et anglais à 430 px.
Les 44 scénarios ont 172 assertions propres et 64 assertions de la
matrice et de l’audit. Le comparateur reconnaît le premier argument
attendu de assert importé depuis node:assert/strict. Les tests refusent
une autre provenance, une méthode ou une attente modifiée.
Le contrôle strict, le lint indexé, le format et 81 tests ciblés passent.
G0 concorde et aucun des 1 063 fichiers gelés ne change.
Différer battle-presentation, recruitment-summary et menu-launch
pour la taille des fonctions, ainsi que memory-fixture pour le type
de la fonction obtenue par runInNewContext. Ne pas assouplir les règles.
Continuer les groupes sur cette branche et intégrer le commit de
publication des 146 avant la prochaine qualification.

## Contrats de test du navigateur, du tactile et du cache

Le groupe suivant complète les huit conversions de `355f1b6e0`.
Sur les écrans de lancement, 8 scénarios en français et anglais sur
Chromium et WebKit à 430 px gardent les mêmes rapports, 32 assertions
du module et 8 de la matrice. La suite qui appelle finishLaunch garde
6 cas et 11 assertions. Les autres ports gardent les mêmes résultats
par cas, 11 cas et 15 assertions pour la géométrie tactile, 4 et 19
pour les repères de combat, 6 et 16 pour les flux du cache.

Le contrat de dessin décrit uniquement les méthodes utilisées et les
propriétés écrites. Le contrat tactile accepte les surfaces mesurables
et les fenêtres sans VisualViewport. Les réponses HTTP en erreur ne
nécessitent pas de contenu. Le manifeste et ses deux consommateurs
acceptent une URL explicitement absente. La réémission des sept modules
correspond octet pour octet aux fichiers générés. Les deux compilations
strictes, le lint et le format passent avec 103 tests ciblés. Le contrôle
des styles exigeait la baisse de groupedTypeImports de battle-guidance,
appliquée. Les 1 063 archives sont intactes. G0 laisse 738 fichiers
sur cette préparation, contre 750 sur le candidat de qualification.

Attendre le résultat de 52797500631 et vérifier Pages et Safari avant
de rattacher la préparation. Garder de côté campaign-media-screen-cases
et les deux essais natifs sur les clones pour la taille des fonctions.
Le contrôle sur pre-commit-quality confond les appels Git de command
avec des ordres moteur. Aucun contrôle désactivé. Reprendre le groupe
DeepSeek 52797383261 en dédupliquant les tests déjà convertis.

## Préparation des tests de chargement et du bandeau du royaume

Le lot suivant atteint 14 conversions et laisse 736 fichiers actifs.
Le bandeau conserve deux cas et onze assertions. Le chargement conserve
huit scénarios, 48 assertions du module et huit de la matrice sur
Chromium et WebKit en français et anglais à 430 px. Rapports identiques.
Les trois dépendances G2 incluent le contrat de page configurée.
Les 105 tests ciblés passent avec les deux compilations strictes,
le lint, le contrôle du transfert de style et le rapprochement.
Aucune des 1 063 preuves gelées ne change.

Différer hero-exchange-player-fixtures. La garde à la création du
panneau casse le scénario où l’écran classique garde le panneau fermé.
Conserver ce scénario et le montage d’origine. Reporter aussi la lecture
du cache dans une assertion de temporary-assets-prefetch et le contrat
de bindEvents pour le test de l’inventaire ERM. Rattacher `06f8b169a`
après vérification de Pages et Safari, puis intégrer les prochains
résultats du harnais après dédoublonnage et rejeu.

## Contrôles de la publication et préparation suivante

Le lot de 146 conversions est publié sur `06f8b169a`.
Il reste 750 fichiers JavaScript actifs sur `main`. Les 1 063 preuves
gelées sont intactes. La qualification 52797500631 de `2288a2e4a`
couvre intégralement les 1 121 modules. Le déploiement 8965535453
de [Pages 52802475119](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52802475119)
est vert. Les cinq fichiers servis en HTTPS correspondent aux empreintes
de l’archive 18261353689. [Safari 52806252204](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52806252204)
réutilise l’essai iPhone 52477415632. Le reçu 18127775339 concorde
avec le paquet 18260904642 et le pilote du commit publié.

Sur `migration/p08-p09-apres-148-261230`, 16 conversions laissent
734 fichiers actifs. Les dix suites Vitest conservent 47 cas et
195 assertions. Les six modules navigateur conservent 60 scénarios
de la matrice et 16 comparaisons de châteaux. Les 32 exécutions
de sélection de château conservent les 768 assertions Playwright,
les requêtes et les 48 paires d’images. Les 110 tests ciblés,
les deux compilations strictes, le lint et le transfert de style
passent. Poursuivre les anciens tests. La 3D reste chez Claude.

Le contrôle du stockage reste bloqué par le type du résultat de
node:events.once. Le parcours du joueur sans héros passe en JavaScript
dans les deux moteurs. Sa conversion attend le typage des appels
de native-battle-steps, qui utilise cinq ordres numériques du moteur.
Le parcours après combat demande le serveur de partie local.
Les brouillons restent hors du dépôt. Ne pas modifier les seuils.

La préparation inclut `06f8b169a` sans modifier les sources publiées.

## P08 et P09 — combat, canevas et échanges entre héros

Sur `migration/p08-p09-apres-148-261230`, 26 conversions laissent
724 fichiers actifs. Les vingt suites Vitest conservent 113 cas et
513 assertions. Les six modules navigateur conservent 60 scénarios
de la matrice et 16 comparaisons de châteaux. Les 32 exécutions
de sélection de château conservent les 768 assertions Playwright,
les requêtes et les 48 paires d’images. Les 243 tests ciblés,
les deux compilations strictes, le lint et le transfert de style
passent. Poursuivre les anciens tests. La 3D reste chez Claude.

Les dix dernières suites ajoutent 66 cas et 318 assertions vérifiés
avant et après, par cas. Les contrats des panneaux de combat et
du reçu d’échange acceptent les propriétés effectivement utilisées.
Les trois sorties JavaScript correspondent octet pour octet aux
modules générés. Les 1 063 preuves gelées restent intactes.

Le quatrième groupe DeepSeek a fourni la récupération du canevas.
Le contrôle du double utilise vi.isMockFunction. La suite du défilement
reste en JavaScript après deux corrections et un écart de structure.
Le typage des JSON de traduction demande une validation vérifiable.
Poursuivre les suites actives avant la qualification groupée.
La version publique reste `06f8b169a`.

## P08 et P09 — salons, composants Material et outils de construction

Sur `migration/p08-p09-apres-148-261230`, 38 conversions laissent
712 fichiers actifs. Les 32 suites Vitest conservent 167 cas et
826 assertions. Les six modules navigateur conservent 60 scénarios
de la matrice et 16 comparaisons de châteaux. Les 32 exécutions
de sélection de château conservent les 768 assertions Playwright,
les requêtes et les 48 paires d’images. Les 386 tests ciblés,
les compilations strictes, le lint et le transfert de style
passent. Poursuivre les anciens tests. La 3D reste chez Claude.

Depuis `c75fcf44d`, douze suites de plus conservent 54 cas et 313
assertions. Les contrôles comparent la trace de chaque cas avant et
après. Les champs et menus acceptent les paramètres facultatifs déjà
pris en charge par le rendu. Le module du menu conserve exactement
les octets publiés. Les 1 063 fichiers gelés restent inchangés.

Le quatrième groupe de 20 se termine à une acceptation, déjà intégrée.
Le cinquième a démarré. Vérifier les traces de chaque résultat sur la
branche courante et dédupliquer avant de compter une conversion.
Le défilement du carrousel et les données de héros incomplètes restent
en JavaScript. Les tests de la commande de vérification des commentaires
demandent encore un type sûr pour lstatSync.bind. Poursuivre les tests
actifs avant la qualification groupée, sans toucher à la 3D.

## P08 et P09 — sept suites supplémentaires, 30 décembre

Sur `migration/p08-p09-apres-148-261230`, 45 conversions laissent
705 fichiers actifs. Les 39 suites Vitest conservent 191 cas et
1 037 assertions. Les six modules navigateur conservent 60 scénarios
de la matrice et 16 comparaisons de châteaux. Les 32 exécutions
de sélection de château conservent les 768 assertions Playwright,
les requêtes et les 48 paires d’images. Les 418 tests ciblés,
les compilations strictes, le lint et le transfert de style
passent. Poursuivre les anciens tests. La 3D reste chez Claude.

Les sept suites conservent 24 cas et 211 assertions, vérifiés par cas.
Elles couvrent les gestes tactiles, les audits et profils, les apparences
de créatures, les alertes et la connexion, les portraits et les composants.
Le contexte de dessin des portraits ne requiert que les trois membres
utilisés. La sortie JavaScript du module est identique après compilation.
Le contrôle reconnaît le garde instanceof HTMLSelectElement et rejette
un constructeur personnalisé. Deux nouveaux cas vérifient cette limite.
Les 1 063 preuves gelées restent intactes. Le lot attend sa qualification
groupée. Le cinquième groupe automatisé n’a rien validé au premier passage.
Vérifier ses corrections. Le test de démarrage des notifications dépasse
300 lignes après typage. Le garder en attente avec les lectures JSON
des tests de reprise et de création tardive.

## P08 et P09 — outils de test React, 30 décembre

Sur `migration/p08-p09-apres-148-261230`, 47 conversions laissent
703 fichiers actifs. Les 39 suites Vitest conservent 191 cas et
1 037 assertions. Deux outils React partagés ont aussi été convertis.
Les six modules navigateur conservent 60 scénarios
de la matrice et 16 comparaisons de châteaux. Les 32 exécutions
de sélection de château conservent les 768 assertions Playwright,
les requêtes et les 48 paires d’images. Les 439 tests ciblés,
les compilations strictes, le lint et le transfert de style
passent. Poursuivre les anciens tests. La 3D reste chez Claude.

Les cinq suites utilisant react-player-fixtures conservent leurs
20 tests et 157 assertions. Les cinq qui utilisent src-ui-fixtures
conservent leurs 20 tests et 141 assertions en série. Les deux groupes
se recoupent, ne pas additionner ces résultats. En parallèle les
réessais de waitFor ont donné 135 puis 140 assertions. Le rejeu en
série vérifie chaque cas avant et après, sans modifier les attentes.
Le contrôle des imports ne change que les extensions des deux outils.
Le test de montage Material reste à part car un cas atteint 83 lignes
une fois typé. La limite reste de 80 lignes. Continuer les anciens tests
et attendre les résultats du cinquième groupe avant de les intégrer.

## P08 et P09 — fiches de créatures, 30 décembre

Sur `migration/p08-p09-apres-148-261230`, 49 conversions laissent
701 fichiers actifs. Les 40 suites Vitest conservent 194 cas et
1 044 assertions. Trois outils de test partagés sont aussi convertis.
Les six modules navigateur conservent 60 scénarios
de la matrice et 16 comparaisons de châteaux. Les 32 exécutions
de sélection de château conservent les 768 assertions Playwright,
les requêtes et les 48 paires d’images. Les 473 tests ciblés,
les compilations strictes, le lint et le transfert de style
passent. Poursuivre les anciens tests. La 3D reste chez Claude.

La fixture commune a été rejouée sur 27 suites. La comparaison par
cas conserve les 137 tests et les 819 assertions avec le compteur actuel.
Les 111 tests des échanges font partie de ce total. Garder les traces
historiques des anciennes conversions, qui précèdent la correction
du compteur. La suite du rang des créatures donne 14 puis 4 assertions
sur ses deux cas avant et après le changement d’import. Le nouveau
rejeu groupé est attaché à la fixture. La suite de combat conserve
ses trois cas et sept assertions après la conversion de la fixture.
Le garde partagé required vérifie le contrôle avant le clic.
Les déclarations provisoires de ces trois outils ont été remplacées
par les types stricts des sources. Les 1 063 preuves gelées sont intactes.
La correction du cinquième groupe a démarré sur GitHub Actions.
Poursuivre les conversions sans toucher à la branche 3D.

## P08 et P09 — gestes tactiles et persistance OPFS, 30 décembre

Sur `migration/p08-p09-apres-148-261230`, 51 conversions laissent
699 fichiers actifs. Les 40 suites Vitest conservent 194 cas et
1 044 assertions. Trois outils de test partagés sont aussi convertis.
Les six premiers modules navigateur conservent 60 scénarios
de la matrice et 16 comparaisons de châteaux. Les 32 exécutions
de sélection de château conservent les 768 assertions Playwright,
les requêtes et les 48 paires d’images. Les deux autres modules
couvrent les gestes tactiles et la persistance OPFS. Les 487 tests ciblés,
les compilations strictes, le lint et le transfert de style
passent. Poursuivre les anciens tests. La 3D reste chez Claude.

Le pont libopfs a rejoué 68 appels aux assertions sous Chromium.
La fixture de persistance déclare les opérations de flux utilisées.
Le validateur reconnaît une clé fixe dans un bloc try si son préfixe
est une constante littérale déjà déclarée dans le bloc parent direct,
sans redéclaration locale. Les dix cas supplémentaires couvrent aussi
les refus. Le fichier du validateur atteint 100 % sur les 53 instructions,
58 branches, deux fonctions et 53 lignes avec V8.

Les huit parcours qui importent touch-gestures sont gelés.
Deux imports ont été modifiés le temps d’un essai local puis rétablis
à l’octet près. Aucune modification des 1 063 archives sur la branche.
Le rejeu final utilise les huit sources inchangées avec le résolveur
du dépôt. Lancer les parcours via work/browser-tests/retry-browser-crash.mts
ou avec node --import ./work/browser-tests/register-migrated-fixtures.mts.
Un appel direct sans ce résolveur chercherait encore touch-gestures.mjs.
Chromium et WebKit conservent 15 319 appels aux assertions par comparaison
des traces de chaque suite. Sur 74 paires PNG, 45 sont identiques en
octets et 29 passent le comparateur du projet sans écart bloquant.
La préparation attend toujours une qualification groupée, Pages et Safari.
Poursuivre les tests P09 et vérifier les résultats du cinquième groupe.

## Stockage et reprise du salon en ligne

Sur `migration/p08-p09-apres-148-261230`, 54 conversions laissent
696 fichiers actifs. Les 41 suites Vitest conservent 199 cas et
1 080 assertions. Trois outils de test partagés sont aussi convertis.
Les six premiers modules navigateur conservent 60 scénarios
de la matrice et 16 comparaisons de châteaux. Les 32 exécutions
de sélection de château conservent les 768 assertions Playwright,
les requêtes et les 48 paires d’images. Les quatre autres modules
couvrent les gestes tactiles, les deux ponts OPFS et le serveur de test
hors ligne. Les 510 tests ciblés,
les compilations strictes, le lint et le transfert de style
passent. Poursuivre les anciens tests. La 3D reste chez Claude.

Les cinq cas du salon conservent leurs 36 assertions. Libopfs et OPFS
conservent leurs 99 appels aux assertions pour trois exécutions.
Les six cas d’installation hors ligne ont un résultat JSON identique.
Avec les deux parcours de mise à jour et de retour du réseau sous
Chromium et WebKit, ils conservent leurs 26 assertions. Le chargeur
existant résout le serveur typé sans modifier les deux parcours gelés.
La déclaration du script gelé de préparation du worker reprend le contrat
OfflineRelease, avec la valeur nulle utilisée par le serveur local.

Le validateur reconnaît le premier accès dans la première propriété
statique d’un objet et la première interpolation, sans déplacer un appel
devant une clé calculée ou une autre valeur. Les 79 cas des gardes
couvrent les 138 branches du validateur d’alias. Les 54 renommages
sont reconnus. Aucune des 1 063 preuves gelées ne change.
La qualification groupée, Pages et Safari restent à faire.

## Contrats de la file visuelle et schéma de combat

Sur `migration/p08-p09-apres-148-261230`, 56 conversions laissent
694 fichiers actifs. Les 43 suites Vitest conservent 217 cas et
1 115 assertions. Trois outils de test partagés sont aussi convertis.
Les six premiers modules navigateur conservent 60 scénarios
de la matrice et 16 comparaisons de châteaux. Les 32 exécutions
de sélection de château conservent les 768 assertions Playwright,
les requêtes et les 48 paires d’images. Les quatre autres modules
couvrent les gestes tactiles, les deux ponts OPFS et le serveur de test
hors ligne. Les 573 tests ciblés,
les compilations strictes, le lint et le transfert de style
passent. Poursuivre les anciens tests. La 3D reste chez Claude.

Les deux suites converties conservent chacune 9 cas. Le schéma de
combat garde 12 assertions, la file visuelle en garde 23. Le rejeu par
cas compare tous les noms et compteurs. Trois déclarations décrivent
la file, son exécution et les contrôles des parcours joueur. La dernière
résout les six exports absents dans deux suites. Les 33 tests des six
suites qui l'importent passent. Les modules JavaScript correspondants
restent à convertir et à décompter séparément.

Reprendre les propositions du groupe de 20 sur leur source d’origine.
Le premier passage du sixième groupe n’a rien validé. La première
correction est lancée, sans répétition des envois. Le pilote local relit
le registre partagé chaque minute pendant 80 minutes au plus.
Ne pas relancer un lot déjà enregistré.

Deux pistes mises de côté. Le brouillon de qualification-workflow
compile et conserve son exécution après effacement des types mais
compte 314 lignes utiles pour une limite de 300. Dans le test Node
era-dwelling-flat-health, l’indice de rang mutable laisse une lecture
potentiellement absente. Garder les originaux tant que le contrôle
complet du port ne passe pas. Les 1 063 preuves gelées sont intactes.
La qualification groupée, Pages et Safari restent à faire.

## Événements clonables et cible de fermeture native

Sur `migration/p08-p09-apres-148-261230`, 58 conversions laissent
692 fichiers actifs. Les 43 suites Vitest conservent 217 cas et
1 115 assertions. Quatre outils de test partagés sont aussi convertis.
Le port Node du dialogue conserve 2 cas et 55 assertions.
Les six premiers modules navigateur conservent 60 scénarios
de la matrice et 16 comparaisons de châteaux. Les 32 exécutions
de sélection de château conservent les 768 assertions Playwright,
les requêtes et les 48 paires d’images. Les quatre autres modules
couvrent les gestes tactiles, les deux ponts OPFS et le serveur de test
hors ligne. Les 590 tests Vitest ciblés,
les compilations strictes, le lint et le transfert de style
passent. Poursuivre les anciens tests. La 3D reste chez Claude.

Les six suites utilisatrices de cloneable-event-fixtures conservent
23 cas et 194 assertions, avec la même trace par cas. Les imports de
react-player-fixtures et de town-views suivent la nouvelle extension.
Pour native-dialog, la surcharge ne permet une géométrie incomplète
que lorsque l’état exclut la taverne. Sept contre-exemples refusés et
trois états hors taverne acceptés par le compilateur. Le JavaScript émis
est identique. Les deux tests Node conservent 51 appels directs
à assert et 4 égalités. Les 1 063 preuves gelées restent inchangées.

DeepSeek, lot 6. La première correction 52827841699 est terminée
sans acceptation. La dernière correction 52831334801 a démarré.
Reprendre les résultats enregistrés, sans renvoyer les mêmes requêtes.
Si town-views est sélectionné pour une future vague, préparer sa source
depuis le nouvel import et vérifier son empreinte avant envoi.
Le contrat des doubles de battle-floor reste à traiter après un échec
de compatibilité de surcharge. L’original est conservé.
Poursuivre la préparation avant qualification groupée, Pages et Safari.

## Téléchargement du moteur, sauvegardes et vues mobiles

Sur `migration/p08-p09-apres-148-261230`, 62 conversions laissent
688 fichiers actifs. Les 43 suites Vitest conservent 217 cas et
1 115 assertions. Quatre outils de test partagés sont aussi convertis.
Les cinq suites Node conservent 22 cas et 374 assertions.
Les six premiers modules navigateur conservent 60 scénarios
de la matrice et 16 comparaisons de châteaux. Les 32 exécutions
de sélection de château conservent les 768 assertions Playwright,
les requêtes et les 48 paires d’images. Les quatre autres modules
couvrent les gestes tactiles, les deux ponts OPFS et le serveur de test
hors ligne. Les 606 tests Vitest ciblés,
les compilations strictes, le lint et le transfert de style
passent. Poursuivre les anciens tests. La 3D reste chez Claude.

La série Node ajoute 20 cas et 319 assertions. Le téléchargement
conserve 3 cas et 9 assertions, les sauvegardes 4 et 19, la double vue
de combat 4 et 71, la mise en page mobile 9 et 220. Les titres, résultats
et comptes par méthode d’assertion concordent. Les types des flux
réseau décrivent les opérations réellement lues par le moteur.
L’état de sauvegarde accepte les informations de tour et de dialogue.
JavaScript émis identique pour les deux modules. Les références des
parcours et de l’inventaire suivent les nouveaux chemins. Les 112 suites
Vitest ciblées passent après correction des chemins des parcours.
Les 1 063 preuves gelées sont intactes.

Conserver les originaux de quatre suites mises de côté. Le contrôle
strict refuse l’appel d’une fonction de signature inconnue dans la VM
du test Vitest de démarrage et le double de fenêtre de touch-geometry.
Le test Node du conseiller dépasse 300 lignes après formatage.
Pour src-ui-game-battle, le code et les contrôles statiques passent
mais trois rejeux appariés donnent 44/43, 43/44 et 43/44 assertions
JS/TS. Les réessais de waitFor varient aussi sur l’original. Rechercher
une exécution déterministe sans retirer d’assertion ni changer de seuil.

Le pilote DeepSeek poursuit le lot 6 avec la deuxième correction
52831334801. Reprendre sur les reçus du pilote, sans doublon.
Continuer les conversions avant qualification groupée, Pages et Safari.

## Planification des sauvegardes, transitions et caméra de combat

Sur `migration/p08-p09-apres-148-261230`, 65 conversions laissent
685 fichiers actifs. Les 43 suites Vitest conservent 217 cas et
1 115 assertions. Quatre outils de test partagés sont aussi convertis.
Les huit suites Node conservent 47 cas et 550 assertions.
Les six premiers modules navigateur conservent 60 scénarios
de la matrice et 16 comparaisons de châteaux. Les 32 exécutions
de sélection de château conservent les 768 assertions Playwright,
les requêtes et les 48 paires d’images. Les quatre autres modules
couvrent les gestes tactiles, les deux ponts OPFS et le serveur de test
hors ligne. Les 611 tests Vitest ciblés,
les compilations strictes, le lint et le transfert de style
passent. Poursuivre les anciens tests. La 3D reste chez Claude.

Les trois suites ajoutées conservent leurs titres, résultats et nombres
d’assertions par méthode. La planification des sauvegardes compte 5 cas
et 15 assertions, les transitions entre écrans 12 et 120, la caméra de
combat 8 et 41. Les doubles de stockage reprennent les paramètres de
persistSaveFiles. Le type des images de transition précise les champs
des instantanés. La caméra accepte une pile active explicitement absente
sans modifier le schéma de validation des événements du moteur.
La transpilation de battle-director donne le même JavaScript.
Les 113 suites Vitest ciblées passent. Le contrôle reconnaît les 65
renommages. Aucun des 1 063 fichiers gelés n’a changé.

Poursuivre les ports avec les résultats classés du lot DeepSeek 6
et les groupes suivants. Ne pas répéter les envois déjà enregistrés.
La qualification groupée, Pages et Safari restent à faire.

## P08 et P09 — fin du groupe 6 et reprise partagée

Sur `migration/p08-p09-apres-148-261230`, 67 conversions laissent
683 fichiers actifs. Les 43 suites Vitest conservent 217 cas et
1 115 assertions. Quatre outils de test partagés sont aussi convertis.
Les dix suites Node conservent 52 cas et 598 assertions.
Les six premiers modules navigateur conservent 60 scénarios
de la matrice et 16 comparaisons de châteaux. Les 32 exécutions
de sélection de château conservent les 768 assertions Playwright,
les requêtes et les 48 paires d’images. Les quatre autres modules
couvrent les gestes tactiles, les deux ponts OPFS et le serveur de test
hors ligne. Les 611 tests Vitest ciblés,
les compilations strictes, le lint et le transfert de style
passent. Poursuivre les anciens tests. La 3D reste chez Claude.

Les tests ERA des propriétés de créatures et des transformations neutres
conservent respectivement 2 cas et 30 assertions, puis 3 cas et 18
assertions. Les 67 renommages sont reconnus et les 1 063 preuves
gelées sont intactes.

Le groupe 6 a terminé ses trois passages (52824419156, 52827841699,
52831334801). Aucun des 20 fichiers n’est accepté. Au dernier tour,
7 blocages déclarés, 10 écarts de structure, 2 refus TypeScript et
1 refus lint. Les résultats sont enregistrés. Le pilote local relit le
registre occupé chaque minute pendant 80 minutes au plus. Huit contrôles
locaux passent. La clôture au coût complet reste réservée aux expirations
de plus d’une heure. Aucun changement de registre ou de workflow.

Suivre le groupe 7 commencé par 52835126644 sans réémettre les offres.
La qualification groupée, Pages et Safari restent à faire.

## P08 et P09 — commandes et portraits de ville

Sur `migration/p08-p09-apres-148-261230`, 69 conversions laissent
681 fichiers actifs. Les 43 suites Vitest conservent 217 cas et
1 115 assertions. Quatre outils de test partagés sont aussi convertis.
Les douze suites Node conservent 62 cas et 2 429 assertions.
Les six premiers modules navigateur conservent 60 scénarios
de la matrice et 16 comparaisons de châteaux. Les 32 exécutions
de sélection de château conservent les 768 assertions Playwright,
les requêtes et les 48 paires d’images. Les quatre autres modules
couvrent les gestes tactiles, les deux ponts OPFS et le serveur de test
hors ligne. Les 627 tests Vitest ciblés,
les compilations strictes, le lint et le transfert de style
passent. Poursuivre les anciens tests. La 3D reste chez Claude.

Les commandes conservent 4 cas et 15 assertions. Les portraits de ville
conservent 6 cas et 1 816 assertions. Les trois modules de portrait
produisent le même JavaScript octet pour octet. La détection d’une ville
ne lit que la faction et les clés des bâtiments. Une famille sans base
explicite conserve le bâtiment lui-même. Les cinq diagnostics de lisibilité
du test sont transférés sans augmentation. Les 69 renommages sont reconnus,
les 117 suites Vitest ciblées passent et les 1 063 preuves sont intactes.

Poursuivre le groupe 7 à partir de ses résultats enregistrés.
La qualification groupée, Pages et Safari restent à faire.

## P08 et P09 — expérience défensive et déclarations groupées

Sur `migration/p08-p09-apres-148-261230`, 70 conversions laissent
680 fichiers actifs. Les 43 suites Vitest conservent 217 cas et
1 115 assertions. Quatre outils de test partagés sont aussi convertis.
Les treize suites Node conservent 64 cas et 2 437 assertions.
Les six premiers modules navigateur conservent 60 scénarios
de la matrice et 16 comparaisons de châteaux. Les 32 exécutions
de sélection de château conservent les 768 assertions Playwright,
les requêtes et les 48 paires d’images. Les quatre autres modules
couvrent les gestes tactiles, les deux ponts OPFS et le serveur de test
hors ligne. Les 645 tests Vitest ciblés,
les compilations strictes, le lint et le transfert de style
passent. Poursuivre les anciens tests. La 3D reste chez Claude.

La suite ERA de défense conserve deux tests et huit assertions.
La comparaison réunit les déclarations const séparées par des gardes
validées dans un même bloc avant de comparer l’arbre exécutable. Elle
préserve les initialisations, leur ordre et les assertions. Les 18
nouveaux cas incluent les refus en cas de changement de valeur, d’effet
de bord ou de suppression d’assertion. Les 97 tests ciblant les gardes
couvrent les deux modules modifiés à 100 % sur les quatre mesures.
Les 118 suites ciblées passent. Le contrôle reconnaît les 70 conversions.
Aucun fichier gelé n’a changé.

Suivre le groupe 7 sans refaire un envoi enregistré. La qualification
groupée, Pages et Safari restent à faire.

## P08 et P09 — niveaux, animations, artefact et connexion

Sur `migration/p08-p09-apres-148-261230`, 74 conversions laissent
676 fichiers actifs. Les 44 suites Vitest conservent 220 cas et
1 142 assertions. Quatre outils de test partagés sont aussi convertis.
Les seize suites Node conservent 71 cas et 2 639 assertions.
Les six premiers modules navigateur conservent 60 scénarios
de la matrice et 16 comparaisons de châteaux. Les 32 exécutions
de sélection de château conservent les 768 assertions Playwright,
les requêtes et les 48 paires d’images. Les quatre autres modules
couvrent les gestes tactiles, les deux ponts OPFS et le serveur de test
hors ligne. Les 661 tests Vitest ciblés,
les compilations strictes, le lint et le transfert de style
passent. Poursuivre les anciens tests. La 3D reste chez Claude.

Les trois suites ERA conservent 7 cas et 202 assertions. Le test
de connexion garde ses 3 cas et ses 27 assertions, y compris au second
rejeu après typage des fonctions. Le module de connexion produit le
même JavaScript. Les trois signaux navigateur changent de chemin.
Il reste un diagnostic de structure sur les quatre mesurés en .mts
virtuel avant conversion, la fonction de simulation du moteur.
Les 105 tests des gardes couvrent à 100 % les trois modules modifiés.
Le contrôle d’une lecture indexée dans une boucle conserve le nombre
d’itérations, l’ordre et la valeur de l’index. Les 74 renommages sont
reconnus et les 1 063 preuves gelées sont intactes.

Le groupe 7 a enregistré un premier résultat accepté sur 20 dans
52835126644 (campagne, quatre tests). Le pilote s’est arrêté avant
l’envoi de correction pendant le recalcul local des contrats. Le recalcul
sous Node 22 a réussi, sans cause initiale certaine. La reprise
52838963736 porte sur les 19 autres fichiers. Préserver les sources
jusqu’au dernier passage du pilote, puis intégrer les offres validées.
La qualification groupée, Pages et Safari restent à faire.

## Garde partagée devant une assertion et lancement du menu

Sur `migration/p08-p09-apres-148-261230`, 75 conversions laissent
675 fichiers actifs. Les 45 suites Vitest conservent 233 cas et
1 175 assertions. Quatre outils de test partagés sont aussi convertis.
Les seize suites Node conservent 71 cas et 2 639 assertions.
Les six premiers modules navigateur conservent 60 scénarios
de la matrice et 16 comparaisons de châteaux. Les 32 exécutions
de sélection de château conservent les 768 assertions Playwright,
les requêtes et les 48 paires d’images. Les quatre autres modules
couvrent les gestes tactiles, les deux ponts OPFS et le serveur de test
hors ligne. Les 690 tests Vitest ciblés,
les compilations strictes, le lint et le transfert de style
passent. Poursuivre les anciens tests. La 3D reste chez Claude.

Le validateur reconnaît une constante locale contrôlée par le vrai
`required` avant son unique emploi en première position dans
l’instruction suivante. Il reconstitue la lecture et compare l’AST.
Les déclarations `using` restent exclues. Les 121 tests couvrent les
trois modules contrôlés à 100 % (342 instructions, 364 branches,
37 fonctions, 339 lignes). Les 16 cas ajoutés au validateur sont
comptés séparément du rejeu de la suite du menu, identique sur les
13 cas et les 33 assertions. Le diagnostic de style sur la fonction
`clock` était présent sur la source sous extension TypeScript virtuelle.
Les 75 renommages sont reconnus et les 1 063 preuves gelées intactes.

Poursuivre les conversions hors sélection du groupe 7 jusqu’à la fin
des corrections. Conserver les résultats du pilote entre les reprises.
La qualification, Pages et Safari restent à faire sur le lot groupé.

## Tests de préparation de partie et de commandes

Sur `migration/p08-p09-apres-148-261230`, 77 conversions laissent
673 fichiers actifs. Les 47 suites Vitest conservent 241 cas et
1 230 assertions. Quatre outils de test partagés sont aussi convertis.
Les seize suites Node conservent 71 cas et 2 639 assertions.
Les six premiers modules navigateur conservent 60 scénarios
de la matrice et 16 comparaisons de châteaux. Les 32 exécutions
de sélection de château conservent les 768 assertions Playwright,
les requêtes et les 48 paires d’images. Les quatre autres modules
couvrent les gestes tactiles, les deux ponts OPFS et le serveur de test
hors ligne. Les 694 tests Vitest ciblés,
les compilations strictes, le lint et le transfert de style
passent. Poursuivre les anciens tests. La 3D reste chez Claude.

Les deux suites converties gardent respectivement 4 cas et 26 assertions
pour la préparation de partie, 4 cas et 29 assertions pour les commandes.
Le contrôle de quantité désactive déjà la saisie sans gestionnaire.
Le type de TransferPanel accepte donc le mode lecture seule testé.
La liste des huit codes est un tuple en lecture seule. La compilation
produit les mêmes instructions pour ces deux sources. Le double de clic
du test garde l’écouteur réel et le contrat de cible de createActionFeedback.
Les 7 diagnostics de structure hérités du test des commandes ont été
vérifiés sous extension virtuelle, puis transférés. Le signal navigateur
reste unique. Les 77 renommages sont reconnus et les 1 063 preuves
gelées sont intactes.

Le groupe 7 reste à un fichier accepté après la correction 52838963736.
La dernière correction des 19 autres fichiers a démarré dans 52842715819.
Conserver leurs sources jusqu’à la fin des envois. Continuer les tests
hors sélection, puis qualifier et publier le lot groupé avec Safari.

## Menus, notifications de tour et copie des codes

Sur `migration/p08-p09-apres-148-261230`, 80 conversions laissent
670 fichiers actifs. Les 50 suites Vitest conservent 252 cas et
1 330 assertions. Quatre outils de test partagés sont aussi convertis.
Les seize suites Node conservent 71 cas et 2 639 assertions.
Les six premiers modules navigateur conservent 60 scénarios
de la matrice et 16 comparaisons de châteaux. Les 32 exécutions
de sélection de château conservent les 768 assertions Playwright,
les requêtes et les 48 paires d’images. Les quatre autres modules
couvrent les gestes tactiles, les deux ponts OPFS et le serveur de test
hors ligne. Les 705 tests Vitest ciblés,
les compilations strictes, le lint et le transfert de style
passent. Poursuivre les anciens tests. La 3D reste chez Claude.

Le rejeu avant et après conversion conserve les noms et le nombre
d’assertions de chaque cas. Les barres de commandes gardent 3 cas
et 23 assertions, les menus contextuels 4 et 41, les notifications
et la copie des codes 4 et 36. Les trois signaux navigateur du menu
sont transférés à l’identique. Les 22 diagnostics de structure
sont hérités de la mesure virtuelle. Les 80 renommages sont reconnus
sur la base publiée. Aucun des 1 063 fichiers gelés n’a changé.

Contrôle local sans envoi supplémentaire des 52 réponses rejetées
pour divergence de l’AST sur les trois passages du groupe 6 et les deux
premiers du groupe 7. Aucune ne passe avec le validateur actuel.
Suivre la dernière correction 52842715819 puis le groupe suivant.
Préserver les sources sélectionnées jusqu’à la fin des envois.
Qualification groupée, Pages et Safari restent à faire.

## Navigation mobile, réglages, dialogues et transferts

Sur `migration/p08-p09-apres-148-261230`, 85 conversions laissent
665 fichiers actifs. Les 55 suites Vitest conservent 289 cas et
1 578 assertions. Quatre outils de test partagés sont aussi convertis.
Les seize suites Node conservent 71 cas et 2 639 assertions.
Les six premiers modules navigateur conservent 60 scénarios
de la matrice et 16 comparaisons de châteaux. Les 32 exécutions
de sélection de château conservent les 768 assertions Playwright,
les requêtes et les 48 paires d’images. Les quatre autres modules
couvrent les gestes tactiles, les deux ponts OPFS et le serveur de test
hors ligne. Les 742 tests Vitest ciblés,
les compilations strictes, le lint et le transfert de style
passent. Poursuivre les anciens tests. La 3D reste chez Claude.

Les cinq suites gardent 37 cas et 248 assertions à l’identique.
La navigation couverte en compte 15 et 69, les réglages de partie 6
et 57, les menus et la carte 7 et 58, les dialogues et la ville 4 et 30,
les transferts d’armée 5 et 34. Le double du moteur reprend les trois
paramètres de la commande de salle en ligne. Les six signaux navigateur
des menus et des dialogues sont transférés sans augmentation.
Les 85 renommages sont reconnus et les 1 063 preuves gelées intactes.

Après deux corrections, laisser mobile-native-controls en JavaScript.
La lecture de drawImage avant mockClear ne passe pas la comparaison
de l’AST. Reprendre avec un contrat partagé du contexte de dessin simulé.
La correction 52842715819 reste à suivre. Les 20 prochains candidats
ont leur empreinte de départ. Après ce groupe, recalculer la sélection
et vérifier les sources déjà modifiées, dont town-views. Préserver les
envois antérieurs. Qualification groupée, Pages et Safari restent à faire.

## Groupe 7 intégré et catalogue des scénarios

Sur `migration/p08-p09-apres-148-261230`, 89 conversions laissent
661 fichiers actifs. Les 58 suites Vitest conservent 303 cas et
1 645 assertions. Quatre outils de test partagés sont aussi convertis.
Les dix-sept suites Node conservent 72 cas et 7 386 assertions.
Les six premiers modules navigateur conservent 60 scénarios
de la matrice et 16 comparaisons de châteaux. Les 32 exécutions
de sélection de château conservent les 768 assertions Playwright,
les requêtes et les 48 paires d’images. Les quatre autres modules
couvrent les gestes tactiles, les deux ponts OPFS et le serveur de test
hors ligne. Les 748 tests Vitest ciblés,
les compilations strictes, le lint et le transfert de style
passent. Poursuivre les anciens tests. La 3D reste chez Claude.

Les envois 52835126644, 52838963736 et 52842715819 ont livré
3 suites sur 20. Les empreintes des trois sources et des trois réponses
concordent. Le rejeu par cas conserve 14 tests et 67 assertions.
La sélection ciblée passe de 130 à 132 suites. Les 8 tests de
hero-exchange figuraient déjà parmi les consommateurs des fixtures.
Les aperçus des scénarios conservent un cas Node et 4 747 assertions.
Les deux occurrences de noms courts et la condition complexe de ce test
changent de chemin à effectif constant. Le contrôle reporte aussi les deux diagnostics
func-style présents sur les originaux sous extension TypeScript virtuelle.
Les 1 063 preuves restent gelées.

Suivre le groupe 8 commencé par 52845851933. Les 20 empreintes et
la référence du groupe 8 sont indépendantes des sources du groupe 7.
En cas de reprise, partir des résultats du groupe 8 et exclure les groupes
6 et 7 terminés. Ne pas relancer la sélection depuis le groupe 6.
Après le groupe 8, 16 suites Vitest inédites restent prêtes avec 105 tests
et 679 assertions. Traiter generic-cumulative-303 à part car il emploie
aussi des assertions Node. Poursuivre les conversions avant qualification,
publication Pages et vérification Safari groupées.

## Contrats de dessin et de recrutement des tests mobiles

Sur `migration/p08-p09-apres-148-261230`, 91 conversions laissent
659 fichiers actifs. Les 60 suites Vitest conservent 323 cas et
1 755 assertions. Quatre outils de test partagés sont aussi convertis.
Les dix-sept suites Node conservent 72 cas et 7 386 assertions.
Les six premiers modules navigateur conservent 60 scénarios
de la matrice et 16 comparaisons de châteaux. Les 32 exécutions
de sélection de château conservent les 768 assertions Playwright,
les requêtes et les 48 paires d’images. Les quatre autres modules
couvrent les gestes tactiles, les deux ponts OPFS et le serveur de test
hors ligne. Les 768 tests Vitest ciblés,
les compilations strictes, le lint et le transfert de style
passent. Poursuivre les anciens tests. La 3D reste chez Claude.

Le type SceneDrawing décrit les appels de dessin et les méthodes
facultatives du double Vitest. Le contrat de ville reprend HallUnit
pour les garnisons. Ces deux changements concernent les types des
fixtures. Le jeu reste identique.

Le second passage sur mobile-native-controls conserve 13 cas et
55 assertions. Le test des dialogues natifs et des quantités recrutées
conserve 7 cas et 55 assertions. Les deux traces concordent par cas.
Les 134 suites ciblées passent. Le contrôle de style reporte 17
diagnostics présents sur les deux sources sous extension virtuelle.
Les 1 063 preuves gelées restent intactes.

Poursuivre le groupe 8 commencé par 52845851933 sans le renvoyer.
Les 16 suites Vitest suivantes sont séparées des suites à assertions
mixtes. Qualification groupée, Pages et Safari restent à faire.

## Galerie, dialogue et construction

Sur `migration/p08-p09-apres-148-261230`, 94 conversions laissent
656 fichiers actifs. Les 60 suites Vitest conservent 323 cas et
1 755 assertions. Quatre outils de test partagés sont aussi convertis.
Les dix-sept suites Node conservent 72 cas et 7 386 assertions.
Les six premiers modules navigateur conservent 60 scénarios
de la matrice et 16 comparaisons de châteaux. Les 32 exécutions
de sélection de château conservent les 768 assertions Playwright,
les requêtes et les 48 paires d’images. Les quatre modules suivants
couvrent les gestes tactiles, les deux ponts OPFS et le serveur de test
hors ligne. La galerie, le dialogue et les deux parcours de construction
conservent 2 276 assertions sur Chromium et WebKit. Les 768 tests Vitest ciblés,
les compilations strictes, le lint et le transfert de style
passent. Poursuivre les anciens tests. La 3D reste chez Claude.

La galerie ouvre les 96 captures dans les quatre formats, avec 387
assertions par navigateur. La vérification du dialogue et de son menu
en conserve 19 par navigateur. La déclaration du pont autorise un événement
sans détail, comme inspect et dispose. Les deux parcours de construction
gelés utilisent le module typé via register-migrated-fixtures. La chaîne
de 26 étapes conserve 242 assertions par navigateur et le défilement
510 dans Chromium et 470 dans WebKit. Les dix factions sont couvertes
en français et en anglais. Le contrôle compare les traces par méthode et
par navigateur. Les trois chemins de la référence des scripts de page
conservent leurs 37 occurrences. Les 1 063 preuves sont intactes.

Le groupe 8 a retenu une suite sur 20 au premier passage 52845851933.
Les 19 corrections ont démarré dans 52849597123. La suite tactile
split-button-opening-touch conserve sa référence d’un test et quatre
assertions. Le contrôle source127 passe sans modifier SplitButton.
Attendre la fin du groupe pour intégrer ses résultats sans doublon.
Qualification, Pages et Safari restent à faire sur le lot complet.

## P08/P09 — Gestes et retour au salon

Sur `migration/p08-p09-apres-148-261230`, 96 conversions laissent
654 fichiers actifs. Les 60 suites Vitest conservent 323 cas et
1 755 assertions. Quatre outils de test partagés sont aussi convertis.
Les dix-sept suites Node conservent 72 cas et 7 386 assertions.
Les six premiers modules navigateur conservent 60 scénarios
de la matrice et 16 comparaisons de châteaux. Les 32 exécutions
de sélection de château conservent les 768 assertions Playwright,
les requêtes et les 48 paires d’images. Les quatre modules suivants
couvrent les gestes tactiles, les deux ponts OPFS et le serveur de test
hors ligne. La galerie, le dialogue et les deux parcours de construction
conservent 2 276 assertions sur Chromium et WebKit. Les parcours tactiles
et le retour des sélecteurs en conservent 220. Les 768 tests Vitest ciblés,
les compilations strictes, le lint et le transfert de style
passent. Poursuivre les anciens tests. La 3D reste chez Claude.

Les sélecteurs restent en JavaScript. Le port de lobby-picker-layout-e2e
conserve 1 792 assertions mais 37 images sur 84 dépassent les seuils.
Deux exécutions du seul original divergent sur 67 images sur 84.
Identifier l’état stable avant de reprendre ce port. Le test original
lobby-visual-e2e échoue deux fois dans loadInFrench, bouton de chargement
désactivé après la sélection. Aucun seuil ni scénario modifié.
Le groupe 8 poursuit ses corrections dans 52849597123. Qualification,
publication et Safari restent à faire après assemblage du lot.

## P08/P09 — Événements de stockage et commandes tactiles

Sur `migration/p08-p09-apres-148-261230`, 98 conversions laissent
652 fichiers actifs. Les 61 suites Vitest conservent 329 cas et
1 796 assertions. Quatre outils de test partagés sont aussi convertis.
Les dix-sept suites Node conservent 72 cas et 7 386 assertions.
Les six premiers modules navigateur conservent 60 scénarios
de la matrice et 16 comparaisons de châteaux. Les 32 exécutions
de sélection de château conservent les 768 assertions Playwright,
les requêtes et les 48 paires d’images. Les quatre modules suivants
couvrent les gestes tactiles, les deux ponts OPFS et le serveur de test
hors ligne. La galerie, le dialogue et les deux parcours de construction
conservent 2 276 assertions sur Chromium et WebKit. Les parcours tactiles
et le retour des sélecteurs en conservent 220. Le parcours de stockage
conserve 37 assertions et une couverture Chromium identique.
Les 776 tests Vitest ciblés,
les compilations strictes, le lint et le transfert de style
passent. Poursuivre les anciens tests. La 3D reste chez Claude.

Le contrôle des gardes conserve la syntaxe de l’attente quand son résultat
initialise directement une déstructuration. Le regroupement des déclarations
ignore les variables déjà retirées avec la garde. Les deux nouveaux tests
vérifient aussi le refus d’un autre événement et d’un autre argument.
Les 123 tests du validateur couvrent à 100 % les quatre modules mesurés.
Le lanceur CI retrouve le parcours de stockage depuis son ancienne adresse.
Les traces et le rapport de couverture de dialogs.js sont identiques.

Le port mobile-town-and-battle reprend une proposition du groupe 6.
Il conserve six cas et 41 assertions. Le lint structurel sous extension
virtuelle mesure huit diagnostics identiques avant et après conversion.

L’ancien chemin du parcours dans player-journeys est corrigé. Au premier
passage, hero-exchange-joining a reçu une seule commande au lieu de deux.
Le rejeu des 776 tests passe sans changement du scénario.
Surveiller ce scénario lors de la qualification sans affaiblir son contrôle.

Le groupe 8 a terminé sa première correction 52849597123 sans nouveau
fichier accepté. La seconde correction des 19 autres tests est lancée
dans 52853475184. Attendre les résultats enregistrés avant l’intégration.
La sélection résiduelle de 16 tests distincts a une référence de 105 cas
et 679 assertions. Qualification, Pages et Safari restent à faire.

## P08/P09 — Équipement et huitième groupe DeepSeek

Sur `migration/p08-p09-apres-148-261230`, 101 conversions laissent
649 fichiers actifs. Les 63 suites Vitest conservent 337 cas et
1 830 assertions. Cinq outils de test partagés sont aussi convertis.
Les dix-sept suites Node conservent 72 cas et 7 386 assertions.
Les six premiers modules navigateur conservent 60 scénarios
de la matrice et 16 comparaisons de châteaux. Les 32 exécutions
de sélection de château conservent les 768 assertions Playwright,
les requêtes et les 48 paires d’images. Les quatre modules suivants
couvrent les gestes tactiles, les deux ponts OPFS et le serveur de test
hors ligne. La galerie, le dialogue et les deux parcours de construction
conservent 2 276 assertions sur Chromium et WebKit. Les parcours tactiles
et le retour des sélecteurs en conservent 220. Le parcours de stockage
conserve 37 assertions et une couverture Chromium identique.
Les neuf suites du double d’équipement conservent 37 cas et 291 assertions.
Les 788 tests Vitest ciblés,
les compilations strictes, le lint et le transfert de style
passent. Poursuivre les anciens tests. La 3D reste chez Claude.

Le groupe 8 a validé 2 suites sur 20. Les trois passages 52845851933,
52849597123 et 52853475184 ont ajouté respectivement 1, 0 et 1 suite.
Les tests split-button-opening-touch et ui-navigation-dock conservent
8 cas et 34 assertions. Aucun changement de SplitButton. La vérification
native source127 passe. Parmi les 18 refus, 8 blocages déclarés, 4 écarts
de structure, 3 réponses tronquées, 2 refus TypeScript et lint, 1 refus
lint seul. Ne pas renvoyer ces offres.

Le groupe 9 (52857272790) réunit les 16 derniers tests admissibles
encore inédits de cette sélection. Référence vérifiée de 105 tests et
679 assertions. Le pilote attend au plus 80 minutes si le registre est
occupé, avec une lecture par minute. La clôture au coût complet reste
réservée aux expirations de plus d’une heure. Attendre les résultats
enregistrés et vérifier les empreintes avant intégration.

Le double des commandes de troupe utilise les types des écrans et
les entrées partielles de test. La déclaration d’origine est toujours
requise par deepseek-reference-signatures. Ne pas la supprimer.
Les contrôles sur les deux premières cases de troupe précèdent les lectures.
Les 1 063 preuves gelées restent intactes. Poursuivre les tests P08/P09
avant la qualification groupée, Pages et Safari.

## P08/P09 — Routes de la matrice, dialogues et réveil mobile

Sur `migration/p08-p09-apres-148-261230`, 104 conversions laissent
646 fichiers actifs. Les 63 suites Vitest conservent 337 cas et
1 830 assertions. Cinq outils de test partagés sont aussi convertis.
Les dix-sept suites Node conservent 72 cas et 7 386 assertions.
Les six premiers modules navigateur conservent 60 scénarios
de la matrice et 16 comparaisons de châteaux. Les 32 exécutions
de sélection de château conservent les 768 assertions Playwright,
les requêtes et les 48 paires d’images. Les quatre modules suivants
couvrent les gestes tactiles, les deux ponts OPFS et le serveur de test
hors ligne. La galerie, le dialogue et les deux parcours de construction
conservent 2 276 assertions sur Chromium et WebKit. Les parcours tactiles
et le retour des sélecteurs en conservent 220. Le parcours de stockage
conserve 37 assertions et une couverture Chromium identique.
Les neuf suites du double d’équipement conservent 37 cas et 291 assertions.
Les routes de la matrice conservent quatre captures et le menu de
lancement six tests avec onze assertions. Les seize compositions de
dialogues conservent 1 468 assertions. Les contrôles après réveil
en conservent 472 sur cinq tailles dans Chromium et WebKit.
Les 788 tests Vitest ciblés,
les compilations strictes, le lint et le transfert de style
passent. Poursuivre les anciens tests. La 3D reste chez Claude.

Les quatre cas setup en 568 × 280 ont les mêmes images et les mêmes
quatre assertions en français et anglais. Le premier passage G2 a
détecté l’ancien chemin dans la liste des dépendances de la matrice.
Le module et son fichier de types sont désormais suivis ensemble.
Le test gelé modal-boundary-e2e charge le module typé par le résolveur
existant. Les seize comparaisons passent avec trois pixels tolérés au
total. Les cas de réveil couvrent la taverne, le coffre, le commandant
et le menu. Les trois diagnostics de lisibilité du module de dialogue
sont transférés à nombre constant. Aucun changement de seuil.

Le groupe 9 a enregistré les seize offres de 52857272790. La revue
locale a d’abord échoué pendant le renommage du module de dialogue.
L’index et l’inventaire concordent à nouveau. Reprise depuis les offres
sans nouvel envoi initial. Dix blocages déclarés et six écarts de
structure, zéro accepté au premier passage. La première correction
est 52860060949. Vérifier les reçus du pilote avant toute relance.

Deux points à reprendre. Le parcours JavaScript mobile-upgrade-e2e
échoue déjà sur la commande 95 avec trois zéros supplémentaires.
Ne pas changer la valeur attendue. La conversion du contrôle du code
des parties a passé 80 comparaisons et 880 assertions identiques,
mais le changement d’import du comparateur invalide la mesure native
51939327140. Garder la version d’origine jusqu’à une nouvelle mesure
authentifiée. Brouillon et preuves locales dans `/private/tmp/goonk-hostlib31-4y1qVI`.
Poursuivre les ports avant qualification, Pages et Safari.

## 31 décembre 2026 — P08/P09, trois parcours moteur

Sur `migration/p08-p09-apres-148-261230`, 107 conversions laissent
643 fichiers actifs. Les 63 suites Vitest conservent 337 cas et
1 830 assertions. Cinq outils de test partagés sont aussi convertis.
Les dix-sept suites Node conservent 72 cas et 7 386 assertions.
Les six premiers modules navigateur conservent 60 scénarios
de la matrice et 16 comparaisons de châteaux. Les 32 exécutions
de sélection de château conservent les 768 assertions Playwright,
les requêtes et les 48 paires d’images. Les quatre modules suivants
couvrent les gestes tactiles, les deux ponts OPFS et le serveur de test
hors ligne. La galerie, le dialogue et les deux parcours de construction
conservent 2 276 assertions sur Chromium et WebKit. Les parcours tactiles
et le retour des sélecteurs en conservent 220. Le parcours de stockage
conserve 37 assertions et une couverture Chromium identique.
Les neuf suites du double d’équipement conservent 37 cas et 291 assertions.
Les routes de la matrice conservent quatre captures et le menu de
lancement six tests avec onze assertions. Les seize compositions de
dialogues conservent 1 468 assertions. Les contrôles après réveil
en conservent 472 sur cinq tailles dans Chromium et WebKit.
Les trois parcours natifs du menu, du joueur sans héros et des archers
hypnotisés conservent 50 assertions sur les deux navigateurs.
Les 792 tests Vitest ciblés,
les compilations strictes, le lint et le transfert de style
passent. Poursuivre les anciens tests. La 3D reste chez Claude.

Le menu du jeu et les sauvegardes conservent 40 assertions, le passage
de tour sans héros en conserve six et le combat partagé quatre. Le moteur
WebAssembly est celui de la publication. Le site local `ed6958114226d413`
est commun aux deux relectures et distinct de la publication `8a9def6db2065cbe`.
Les cinq entrées des listes `services-2`, `online-1` et `combat-2` passent
aussi via `packaged-checks.sh`. Le contrôle des parcours résout les entrées
avec le même lanceur que la CI. Trois références du menu ont été actualisées.
Quatre nouveaux tests couvrent la présence du parcours et trois ruptures du
lancement. Les quinze lignes, les six branches et les trois fonctions du
nouveau module sont couvertes. Aucune modification du workflow, des assertions existantes ou
des 1 063 preuves gelées. Attendre la fin de la correction 52863327053 avant
de reprendre les résultats du groupe 9, sans nouvel envoi.

## 31 décembre 2026 — P08/P09, groupe 9 et variantes d’équipement

Sur `migration/p08-p09-apres-148-261230`, 111 conversions laissent
639 fichiers actifs. Les 64 suites Vitest conservent 348 cas et
1 870 assertions. Six outils de test partagés sont aussi convertis.
Les dix-sept suites Node conservent 72 cas et 7 386 assertions.
Les six premiers modules navigateur conservent 60 scénarios
de la matrice et 16 comparaisons de châteaux. Les 32 exécutions
de sélection de château conservent les 768 assertions Playwright,
les requêtes et les 48 paires d’images. Les quatre modules suivants
couvrent les gestes tactiles, les deux ponts OPFS et le serveur de test
hors ligne. La galerie, le dialogue et les deux parcours de construction
conservent 2 276 assertions sur Chromium et WebKit. Les parcours tactiles
et le retour des sélecteurs en conservent 220. Le parcours de stockage
conserve 37 assertions et une couverture Chromium identique.
Les neuf suites du double d’équipement conservent 37 cas et 291 assertions.
Les routes de la matrice conservent quatre captures et le menu de
lancement six tests avec onze assertions. Les seize compositions de
dialogues conservent 1 468 assertions. Les contrôles après réveil
en conservent 472 sur cinq tailles dans Chromium et WebKit.
Les trois parcours natifs du menu, du joueur sans héros et des archers
hypnotisés conservent 50 assertions sur les deux navigateurs.
Le tour à deux et les réglages de combat conservent 28 assertions Node
et huit assertions Playwright. Les six suites de variantes d’équipement
conservent 37 tests et 251 assertions.
Les 803 tests Vitest ciblés,
les compilations strictes, le lint et le transfert de style
passent. Poursuivre les anciens tests. La 3D reste chez Claude.

Le groupe 9 a épuisé les 16 derniers tests Vitest admissibles et inédits
de la sélection courante. Sur les 105 cas et 679 assertions de référence,
une suite a été acceptée, browser-modules, avec 11 cas et 40 assertions.
Les envois 52857272790, 52860060949 et 52863327053 ont validé respectivement
0, 1 et 0 fichier. Les 15 reports se répartissent en 6 réponses tronquées,
5 blocages déclarés, 2 écarts de structure et 2 refus ESLint. Les trois
reçus sont enregistrés. Ne pas relancer ces envois. Le pilote local a fini
normalement. Conserver la lecture du registre chaque minute pendant
80 minutes et la clôture au coût complet après plus d’une heure d’expiration.
Préparer une nouvelle sélection sur les contrats communs sans rejouer les
offres déjà closes. Aucun changement de registre ou de workflow.

Les deux parcours passent aussi via le lanceur du lot online-1. Les huit
diagnostics de structure et le diagnostic de nommage reportés sont identiques
aux diagnostics virtuels des deux prédécesseurs. Les trois types de retour
manquants du double sont corrigés. Les 1 063 preuves gelées restent intactes.
La confirmation de renvoi après changement de propriétaire a échoué une
fois sur l’absence de commande 113, puis a réussi trois fois seule et dans
les 803 cas avec trois processus Vitest. Cause non établie. Ne pas modifier
la valeur attendue ni les délais. Poursuivre avec builder-native-e2e,
dont la référence locale passe sur les deux navigateurs. Vérifier le contrat
de lecture de la carte et la présence du constructeur dans le rappel.
Qualification groupée, Pages et Safari restent à faire.

### 31 décembre 2026 — P08 et P09, constructeur, portail et chariot

Sur la branche de préparation, 114 conversions et 636 fichiers restant
dans le périmètre. Aucun changement dans les 1 063 preuves gelées.
Les trois nouveaux modules passent le lanceur natif ou le parcours WoG.
La démolition conserve dix assertions Node et deux Playwright sur les deux
navigateurs. Le portail conserve onze assertions Node et cinq Playwright sur
Chromium, le navigateur de combat-1. La mana après rechargement est identique
à la valeur du deuxième jour de chaque partie. L’essai WebKit supplémentaire
de la version JavaScript avait expiré au choix de la carte. Le coût de
déplacement du chariot reste de 100 puis 90, avec les deux mêmes assertions.

Le parcours du portail a aussi révélé les rejets OPFS du moteur publié.
Correctif distinct sur `03c3d3b81`, précontrôle public `52872960829` vert.
Intégrer la branche publiée et ses empreintes avant qualification groupée.
La preuve ERA d’Oblivion relie l’ancien fichier et son port. Rejeu des
deux cas avec quatre puis neuf assertions. Les 43 suites liées aux
empreintes donnent 104 succès et quatre exclusions existantes sur Mac.

Les modules henchman-magic, henchman-loss et henchman-spell-damage ont
conservé leurs rapports et 20 assertions sur Chromium. Le lint refuse
les numéros de commande hérités. Garder les sources JavaScript et les
brouillons locaux à part tant que les commandes ne peuvent pas être nommées
sans enfreindre la règle de conservation du code exécutable. Aucun seuil
modifié. Poursuivre les conversions des tests et outils.

La qualification OPFS `52874274741` vise le SHA précontrôlé. Pages compare
encore sept fichiers du lot à `65ce4d58a` et bloquera leur publication tant
que les références de couverture ne seront pas actualisées. Aucun workflow
ne doit être modifié sans nouvelle instruction. Ne pas pousser sur main.
DeepSeek Node 01 a enregistré les vingt offres de `52867967152`, aucune
acceptée au premier passage. La première correction est `52871640573`.
Ne pas renvoyer ces offres. Le pilote gère les deux corrections autorisées.

### 31 décembre 2026 — P08 et P09, mémoire et comparaisons visuelles

Sur la branche de préparation, 119 conversions et 631 fichiers actifs
restants. Les 1 063 preuves gelées restent inchangées. Le double de mémoire
utilise la signature de la seule expression V8 « gc ». Les trois suites
conservent neuf cas et 23 assertions. Sur Chromium et WebKit, les 80 paires
de la bibliothèque et les 64 du démarrage sont identiques octet par octet
avant et après port. Les compteurs restent à 100 et 400 assertions.
Les déclarations de changement visuel conservent 17 tests et 92 assertions
dans trois suites. La stabilité conserve quatre cas et 15 assertions.
L’ancienne empreinte de trace ne correspondait pas au format du rejeu.
Rejeu depuis la source originale de e381a5d09^ à empreinte vérifiée, puis
sur les deux versions de l’import, traces identiques par cas. Enregistrement
de ce seul outil dans les outils rejoués. Quatre altérations de logique
refusées, dont le changement du seuil de pixels. G2 suit les dépendances
réelles. Les 803 tests ciblés passent sur 141 suites. Poursuivre les
conversions avant la qualification groupée, sans toucher à la 3D.

La qualification OPFS 52874274741 a échoué sur installation-1 (séparation
du nom et de la progression dans le texte rendu). Le regroupement a refusé
la preuve moteur manquante. Installation verte localement sur Chromium et
WebKit, huit vérifications Chromium supplémentaires conformes. Relance des
tâches en échec sur 03c3d3b81 sans changer l’assertion. Vérifier le résultat.
La référence de couverture Pages reste bloquée sur 65ce4d58a. Ne modifier
aucun workflow. DeepSeek Node 01 a accepté zéro offre après la première
correction 52871640573. Dernière correction 52874760703 en cours. Lire ses
reçus avant toute reprise, ne rien renvoyer.

### 31 décembre 2026 — P08 et P09, couverture des comparateurs et fin du lot Node 01

La qualification OPFS 52874274741 est verte à la deuxième tentative
sur 03c3d3b814f8986b18ccfd9ce2617795b7a6fb01. Installation-1 et
regroupement réussis sans modification. La publication et Safari restent
à faire. Pages vérifie les sources par rapport à 65ce4d58a. L’interdiction
de changer les workflows reste en vigueur, ne pas pousser sur main.

Le dernier essai Node 01 (52874760703) est enregistré après deux
corrections. Zéro fichier accepté sur vingt. Sept blocages de typage,
une sortie tronquée, quatre déclarations globales ou de modules interdites,
six changements exécutables (dont cinq ajouts de l’encodage utf8),
deux échecs TypeScript et lint. Ne plus envoyer ces fichiers.
Les trois reçus sont sous /private/tmp/goonk-node31-4MKbmn/node-01.
Aucun test d’origine modifié dans ce lot.

Le changement des imports de comparaison invalide les anciennes mesures
natives. Cinq nouveaux contrats Vitest exécutent les comparateurs avec
des doubles du navigateur et des entrées-sorties. La reprise utilise le
vrai contrôleur de session. Trois cas supplémentaires vérifient les erreurs
de stabilité. Aucun seuil abaissé. Rejeu local de 53 cas dans 11 suites,
les six comparateurs, le rapport de matrice, les changements déclarés et
la stabilité atteignent 773 instructions, 281 branches, 131 fonctions et
696 lignes couvertes à 100 %. Ne pas confondre cette preuve locale avec
les captures réelles ou la qualification sur GitHub. Les 147 suites
ciblées passent avec 840 cas. Rapprochement actif valide et 1 063 preuves
gelées inchangées. Préparation toujours à 119 conversions, 631 fichiers
restants. Poursuivre les ports avant qualification groupée.

## P08 · Contrats JSON des tests Node

122 conversions en préparation, 628 fichiers actifs restants, 1 063 gelés
intacts. Adibou, expérience signée et résultats de combat des compagnons
sont distincts des vingt fichiers du pilote Node 01. Aucun de ces vingt
ne doit être renvoyé. Le contrat local de lecture JSON accepte un tampon
et renvoie une valeur inconnue. La garde vérifie sa structure et renvoie
l’objet original. Aucun changement de lecture, de scénario ou d’attente.

Les trois tests conservent 12, 144 et 90 assertions. Après ajout du reçu
de revalidation de l’expérience signée, la comparaison répétée à reçus
identiques donne 12, 147 et 92 dans les deux langages, soit 251 assertions.
Les cinq contrôles supplémentaires portent sur les preuves natives.
Les 862 tests Vitest ciblés passent dans 148 suites, dont 22 cas sur
les gardes et les refus. Typage strict, transfert de style, lint et
contrôles des renommages vérifiés localement. Continuer les contrats
communs du pilote, puis regrouper la qualification. Aucune publication.

## P08 · Contrats JSON pour Mithril, Peur et les traductions

127 conversions en préparation depuis 06f8b169a. Restent 623 fichiers
JavaScript actifs sur cette branche. Les 1 063 chemins gelés restent
intacts. Les tests Node des options Mithril, des tirages natifs et de
Peur conservent respectivement 127, 124 et 9 assertions après retrait
des originaux. Les deux suites de traduction conservent 9 cas et
100 assertions. Le rejeu des 30 suites associées confirme les 369 tests
réussis et 1 413 assertions, comparées cas par cas. Les 150 suites
Vitest ciblées passent avec 873 cas. Ces deux campagnes se recoupent.

Les gardes des fichiers de langue vérifient les données sans modifier
les objets. Le contrôle n’accepte que le module de test attendu et un
appel JSON.parse direct hors assertion. Le typage des fonctions réduit
les six diagnostics de structure des deux anciens fichiers relus comme
TypeScript à deux noms courts hérités. Les tests de rejet, les trois
compilations strictes, le lint et les 127 renommages passent.

Deux brouillons des cartes (double artefact et interdiction de tirer)
gardent leurs quatre cas et 352 assertions. Le formatage porterait deux
fonctions à 101 et 90 lignes. Les laisser de côté sans relever le seuil.
Autres reports pour les doubles de signaux, les promesses non suivies,
les ordres Git confondus avec le moteur et les contrats de campagnes
gelés. Le dépôt ne contient aucun de ces brouillons.

Navigateur 01, vingt modules inédits, génération 52881269789. Vérifier
son état et les résultats enregistrés avant toute reprise. Ne pas
réexpédier les entrées. Le contrôle statique ne suffit pas pour accepter
un module navigateur. Rejouer chaque parcours et ses assertions. Le
groupe navigateur 02 est préparé séparément, sans recouvrement. Garder
la qualification groupée et le verrou Pages sur les preuves OPFS.
Aucun workflow modifié, aucune mise en ligne.

## 31 décembre — 133 conversions en préparation

Six suites Node supplémentaires couvrent le choix du commandant, les prix,
les armées temporaires, le séminaire, la fée et la carte Goonks.
Les comparaisons initiales conservent dix tests et 907 assertions.
Après ajout des trois preuves de revalidation, les trois suites liées
au moteur passent de 622 à 643 assertions des deux côtés. L’ensemble
des 29 suites Node rejouées avec les preuves courantes donne 88 cas
et 8 843 assertions. Les contrôles stricts, le lint, les 873 cas Vitest
ciblés et le contrôle des 1 063 archives passent. Il reste 617 fichiers
actifs sur la branche de préparation. Aucun déploiement de ce lot.

DeepSeek navigateur 01, envoi 52881269789, a proposé 17 conversions
et signalé trois blocages. La seule proposition retenue statiquement
reste à part après trois échecs du parcours JavaScript de référence
(château initial ou chargement en français). Première correction des
19 autres en cours sous 52884304021. Attendre les résultats enregistrés
avant de poursuivre avec le groupe suivant. Ne pas renvoyer le lot.
Continuer les tests Node indépendants. La correction OPFS qualifiée
reste en attente de publication, sans modification des workflows.

## 31 décembre — 139 conversions en préparation

Les six suites supplémentaires couvrent les cartes sans voies de héros,
les yeux, les évolutions de dragons, le cadrage d’Adibou et l’expérience
des banques et des habitations. Les contrôles avant et après conversion
conservent 18 cas et 461 assertions. Les deux suites d’expérience utilisent
l’archive locale Third-Upgrade-Mod-Full/Data/AmeCre.pac depuis un répertoire
privé de contrôle pour exécuter les tests conditionnels, sans copie dans Git.
Les 33 autres suites utilisent la racine du dépôt pour leurs preuves de
sources natives. Le rejeu complet de ces 35 suites donne 106 tests et
9 304 assertions avec les revalidations actuelles. Aucun saut.

Les 139 renommages sont reconnus. Inventaire de 611 fichiers actifs,
1 063 archives intactes. Contrôles de style, lint, TypeScript strict,
interface et 873 cas Vitest ciblés verts. Pas de publication du groupe.
Le lecteur parseJsonc de scripts/era-bridge/artifacts/importer.mjs reste
à typer pour tum-content-links. Le premier correctif navigateur 52884304021
est en cours. Conserver ses résultats avant toute reprise, sans renvoi.
Continuer les anciens tests et vérifier les parcours retenus. La publication
OPFS reste suspendue. Ne pas changer les workflows ni la 3D.

## 31 décembre — 143 conversions en préparation

Les sons des créatures, les propriétés de terrain, les sources de jeu et
les mines de mithril conservent huit tests et 376 assertions lors du
rejeu initial. Deux preuves natives de revalidation ajoutent trois contrôles
chacune aux comparaisons des deux versions. Le rejeu des 39 suites avec
les preuves courantes donne 114 cas et 9 712 assertions sans saut. Garder
l’accès à l’archive locale pour les deux suites d’expérience.

Inventaire vérifié de 607 fichiers actifs et 1 063 archives intactes.
Les 143 renommages, TypeScript strict, lint, style et interface passent.
Vitest a signalé un appel de renvoi absent en français à la ligne 193 de
hero-exchange-edges.dom.test.mjs. Les huit cas isolés puis les 873 tests
sur 150 suites à deux processus passent sans changement. Cause non établie.
Le test des forts reste en attente, la garde du premier rang porte la
fonction à 82 lignes sur 80. Les deux tests tactiles utilisent les
assertions asynchrones Storybook sans attente. Ne pas les affaiblir.

La correction navigateur 52884304021 est toujours en génération au dernier
contrôle. Attendre la classification et les résultats enregistrés avant
toute reprise. Poursuivre les tests indépendants. Publication OPFS toujours
suspendue, aucun workflow modifié. Pas de publication de ce groupe.

## 31 décembre — 145 conversions en préparation

DeepSeek navigateur 01, génération 52881269789, corrections 52884304021 et 52887857472.
Le module shell-journey a passé ses huit parcours gelés sur Chromium
et WebKit (30 exécutions, 4 734 assertions Node et 7 912 Playwright).
Le chargeur register-migrated-fixtures retrouve le .mts depuis les imports
historiques inchangés. Inventaire de 605 fichiers actifs et 1 063 gelés.
Aucun changement du registre DeepSeek ni des workflows.

Conserver à part le lobby (trois échecs JS), les contours de la taverne
(huit PNG identiques, 45 assertions Node et 12 Playwright, mais G2 appelle
directement le .mjs) et le placement tactique. Le placement passe sur
Chromium, 24 assertions Node et 15 Playwright. Trois échecs WebKit avant
le placement, reproduits aussi en JavaScript. Le serveur local a reçu
le manifeste, mais pas la requête du fichier /assets/native-journey/
que le moteur dit indisponible. Revoir séparément le routage WebKit.


L’outil hero-exchange-player-fixtures dessert sept suites. Le premier rejeu
a échoué sur l’écran classique, où le panneau reste absent. Les requêtes
vérifient maintenant le panneau au moment de son utilisation. Le validateur
contrôle la liaison facultative de within et chaque usage de sa portée.
Le rejeu conserve les noms des 44 tests et les 267 assertions par cas,
dont celui de l’écran classique. Six tests du validateur passent.

Le groupe navigateur 01 se termine avec 4 présélections sur 20
(1 puis 3 puis 0). Seul shell-journey est intégré. Sur les 16 autres,
12 refus de syntaxe ou de réponse, dont 6 sans fichier, 1 TypeScript,
1 lint et 2 cumulant les deux. Aucun troisième correctif. Les groupes
02 et 03 portent chacun sur 20 autres scripts.
Le groupe 02 est lancé sous le numéro 52890957582. Ne pas le renvoyer.

## 31 décembre — 150 conversions en préparation

Les cinq suites de notifications (création tardive, invitations, nouvelle
tentative de suppression, démarrage et présence) conservent les 19 tests
et 262 assertions par cas. Les gardes valident les requêtes et les parties
mémorisées sans modifier les valeurs. Le validateur vérifie le premier
argument de JSON.parse et l’ordre des activations. Ses 130 tests passent.
Le contrôle du panneau a rejoint migration-guard-imports pour être présent
dans les copies de contrôle Git. Après reproduction de la dépendance
manquante, les six tests pré-commit passent avec 32 assertions.
Le transfert conserve les deux signaux navigateur de suppression.

Les trois échecs sur 958 tests de préparation renvoyaient à quatre chemins
devenus obsolètes dans player-journeys.json. Après leur correction, les
onze cas de la matrice passent. Inventaire de 600 fichiers JavaScript
actifs et 1 063 gelés. Aucun changement de workflow, de registre ou de 3D.
La reprise de partie reste à traiter après refus de la comparaison
structurelle. Conserver les trois suites de présentation trop longues
pour le formatage et la suite pré-commit dont les appels Git command
sont classés comme ordres moteur. Aucun seuil relevé.

Intégration depuis 30c252018, avec conservation du rendu actuel de la
ville. La comparaison de 28 sources confirme le même JavaScript émis
et quatre fichiers de types sans logique. Les 150 conversions sont
reconnues. Le premier essai dans le nouveau dossier manquait du module
MUI local. Exécuter build:ui avant les essais. Pages 52886323442 et
iPhone 52889703765 sont verts pour la base seule. La preuve de couverture
de pages.yml exige toujours cfa21f05d. Ne pas publier sur main avec
une preuve incompatible. Poursuivre les contrôles du lot et les conversions.
Le deuxième groupe navigateur est lancé sous 52890957582. Ne pas le renvoyer.

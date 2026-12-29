# Reprise de la migration le 29 décembre 2026

Base `08b83da7`, vérifiée par Pages `52418512363` et Safari `52421150808`.
Relais précédent `86d468bd`. La décision courante réintègre au périmètre le
worker Pages maintenu par le projet et reprend le port mobile par morceaux.
Le brouillon à 137 erreurs est préservé dans `/private/tmp/goonk-261228-mobile`.
La décision la plus récente lève les plafonds de dépenses et d’envois.
Le registre compte les envois, huit à la fois, et deux corrections par fichier.
Un pilote sous 15 réussites sur 20 est rejoué après amélioration de la demande.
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

### Préparation vérifiée du worker Pages

Le [précontrôle mobile](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52445827226)
a réussi. La [qualification](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52446827579)
porte sur le même commit `bab2de51`. Le lot B prépare seul le worker depuis
ce SHA. `src/worker` sépare le cache, l’isolation et les notifications.
Le bundle injecte le manifeste et les textes des catalogues i18n sans changer
l’URL publique. Le serveur de prévisualisation sert le même bundle.

Les trois suites ciblées passent (neuf tests). TypeScript strict, le lint et
le registre actif passent en local. Chromium et WebKit passent la mise à jour
avec le worker publiquement servi à `08b83da7`, le démarrage hors ligne et le
retour du réseau. L’installation, les relances et le rejet d’un paquet dont
l’intégrité est invalide passent. Les preuves exactes sont dans
`/private/tmp/goonk-261229-worker-exact-e2e.log`. Relire puis pousser la branche
de préparation. Lancer le précontrôle propre du worker après Pages et Safari
sur le SHA mobile. Les trois ponts natifs restent dans le lot C.

La branche du worker intègre le correctif mobile et ses preuves à
`58363c68`. Ses propres sources et son pipeline de mise à jour restent ceux
rejoués dans `67ec16f9`. Attendre Pages et Safari pour le lot A avant de
soumettre cette branche au précontrôle propre du worker Pages.

Le candidat du worker est aligné sur `64b93ed`, publication du mobile
qualifiée sur `a01b00ed`. Le précontrôle propre du worker attend la
confirmation de Pages et Safari pour le lot A.

Le premier précontrôle propre du worker a retrouvé une suite Node qui
lisait directement `web/coi-serviceworker.js`. La suite utilise désormais
le bundle TypeScript et son injection de manifeste. Les assertions de
notification et de navigation restent identiques.

Le lot B a passé la [qualification complète](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52461818432)
sur `f6759f8e`. Le commit de publication rattache à Pages la couverture
vérifiée des 1115 modules de ce même arbre applicatif. Pages et Safari
restent à confirmer après publication.

P04 est terminée sur `64b93edd`. [Pages](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52455741985) et [Safari](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52458915804) sont verts sur ce SHA. Le lot B publie ensuite le worker seul. Les trois ponts natifs restent suivis dans le lot C de P07.

### Préparation vérifiée des ponts natifs P07

Le lot C, sur `migration/zero-js-native-261229`, suit le worker `67ec16f9`.
La compilation WebAssembly native Emscripten 4.0.23 a réussi sans Docker.
Le paquet vérifie les 11 339 fichiers natifs et les deux copies exactes
pour Pages. Les cinq modules des parcours OPFS, Emscripten et dialogues
atteignent 100 % aux quatre mesures. L’archive épinglée est
`outputs/vcmi-wasm-goonk-0.4.337-storage-bridges.tar.gz`. Le nouveau moteur
rejoue source127 (500 pièces, trois visites avant remise à disposition) et
ouvre la sauvegarde en version 937 avant d’enregistrer en 964. Les sept
vérifications des liaisons historiques passent. Les empreintes et rapports
historiques sont conservés. Les nouvelles empreintes figurent dans
`tests/fixtures/era-gameplay/native-storage-typescript-revalidation.json`.

| P07 | Source | Vérification locale |
| --- | --- | --- |
| Stockage navigateur | `src/browser/game-storage.mts`, `src/browser/storage-page.mts`, `opfs-bridge.mts` et `storage-worker/` | Transferts, écritures groupées, métadonnées anciennes, annulation et erreurs OPFS sur les deux moteurs de navigateur. |
| Stockage moteur | `libopfs.mts`, modules de la bibliothèque et worker partagé | Compilation WebAssembly, restauration Emscripten, lecture du format 937 et réenregistrement en 964. |
| Workers | `src/worker/` pour Pages et `storage-worker/` pour OPFS | Même URL et preuve du lot B pour Pages. Même sortie OPFS copiée depuis la construction native et la construction du site. |
| Multijoueur navigateur | Modules `hosted-*`, `online-*` et amorçage dans `src/browser/` | La qualification du jeu conserve les parcours natifs multijoueur et les contrôles du paquet. Le relais Node suit B00 à B06 dans son propre dépôt. |

Le registre du jeu ne compte plus de source manuelle `web/` ou de pont
natif JavaScript actif. Les 45 sources JavaScript encore classées actives
sont des scripts et des outils. Vérifier Pages et Safari pour les lots
A puis B, et lancer le précontrôle propre du lot C sur son SHA exact.
B04 du relais est vert sur `9db66b1`. Les premières conversions B05 et
les contrôles stricts et de cycles sont verts sur `3536597`. Le superviseur
natif B05 reste en contrôle local. La branche P09 `51995aef` contient quatre
migrations et les neuf mêmes tests. Aucune clôture de phase ni publication
du relais ne découle de ces vérifications locales.


La branche des ponts intègre maintenant le lot worker aligné sur `1e180d14`
et les preuves mobiles corrigées. Les sorties archivées du moteur ne font
l’objet d’aucune nouvelle compilation pour cet alignement, puisque toutes
leurs sources et empreintes sont identiques. Avant le précontrôle propre du
lot C, attendre Pages et Safari pour les lots A puis B.

La préparation des ponts natifs reprend le candidat worker `f6759f8`.
La compilation et les preuves natives précédentes restent attachées aux
mêmes sources, sorties et archive Emscripten. La qualification du lot C
suivra la publication vérifiée du worker.

La préparation finale du lot C intègre `538d11f3`, publication séparée
du worker sur `main`. L’archive Emscripten et les preuves natives restent
identiques au candidat déjà vérifié sur Mac. Le contrôle final de Pages
et Safari pour le lot B doit précéder la qualification du lot C.

Le premier [précontrôle natif](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52465272144)
a trouvé deux sorties dont les marqueurs de module dépendaient du répertoire
de lancement. La construction fixe maintenant sa racine explicitement. Les
contrôles lancés depuis la racine et `tests/quality` retrouvent les mêmes
sorties déjà compilées. L’archive Emscripten est identique. Un précontrôle
du correctif exact doit précéder la qualification.

Le [précontrôle natif corrigé](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52465571959)
a passé ses suites et a signalé l’absence d’une mesure courante du
rapporteur de couverture modifié. Quatre cas synthétiques mesurent ce
rapporteur à 100 % aux quatre critères, dont les formes littérale et
historique du worker et le refus d’une trace manquante. Les mesures CDP
de la vraie archive restent distinctes et l’archive est inchangée.

Le contrôle des suites sur `f11eb119` a exécuté 1036 tests Node sans
échec. Le cliquet de structure a relevé sept séparations manquantes
dans le nouveau test du rapporteur. Elles sont corrigées avec le
correcteur du dépôt. Les quatre cas et les quatre mesures de
couverture passent sous Node 22.23.5.

Le lot C a passé la [qualification complète](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52470530566)
sur `882725e3`. Le commit de publication rattache à Pages la couverture
vérifiée des 1115 modules de ce même arbre applicatif. Pages et Safari
restent à confirmer après publication.

Le worker seul sur `538d11f3` a passé [Pages](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52465086787)
et [Safari](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52467735339). Les trois ponts natifs
P07 forment la publication C. Fermer P07 après Pages et Safari sur C.

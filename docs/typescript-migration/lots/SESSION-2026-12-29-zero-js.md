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

### Préparation P09 et état des pilotes

Quatre conversions P09 prêtes, dont `battle-performance-budget` repris
de la PR 228 et deux tests DOM du premier pilote. Les quatre suites
exécutent les neuf mêmes tests. TypeScript strict, lint ciblé, comparaison
de l’AST effacé et registre de couverture passent. Le lot reste sur
`migration/zero-js-tools-tests-261229` pendant les publications A, B et C.

Le pilote amélioré a huit réponses confirmées dans sa première vague et
une seule dans la deuxième. Les sept demandes avec confirmation différée
ou absente restent comptabilisées. Le registre a refusé la troisième vague
avant envoi. Le criblage strict et les deux filtres de style et d’ESLint
écartent les réponses disponibles de cette reprise. Garder les seuils et
reprendre le traitement mécanique et la validation depuis les artefacts
authentifiés dans `/private/tmp/goonk-261229-deepseek-flash-pilot-v2`.

Le contrôle ESLint du second pilote a été repris sur des fichiers `.mts`
matérialisés. Trois candidats passent tous les contrôles avec les cinq
mêmes titres et résultats de tests. Les candidats refusés et les sources
originales de ces trois tests sont conservés dans le dossier local indiqué
par `/private/tmp/goonk-261229-p09-review-held-path`. Les sept demandes
incomplètes restent enregistrées et aucune réservation n’a été relancée.
Continuer P08/P09 sur sa branche de préparation.

L’outillage P09 en cours de préparation utilise `plan-mechanical-typescript`
pour cribler les sources actives, `check-erased-module` pour comparer leur
AST exécutable et `verify-migrated-vitest` pour comparer les titres et les
résultats. Les fichiers de destination doivent être matérialisés avant
l’analyse ESLint typée. Le contrôle TypeScript inclut les tests `.mts` à la
racine de `tests/`. La preuve automatique couvre les cinq tests du second
pilote reçus et validés, et le traitement en masse reste à poursuivre.

La passe mécanique P09 a converti dix suites Node racine en `.mts`. Les
37 cas, avec leurs noms, résultats et niveaux, sont identiques avant et après.
Leur AST exécutable est identique après le changement d’extension et le
formatage requis par le hook. Le comparateur vérifie également les valeurs
et les regroupements des chaînes optionnelles.
Les sept suites déjà préparées conservent leurs quatorze cas Vitest.

La passe mécanique essaie les annotations d’inférence par les usages du
compilateur. Elle ne garde que les ajouts de types locaux, sans `any` ni
assertion, dont l’AST exécutable et le typage strict sont vérifiés. Un transfert de référence est autorisé
uniquement pour un renommage de périmètre actif et un AST exécutable
identique, en gardant les comptes et les règles.

Le relais strict `698d58e` passe ses 107 tests et les trois seuils Node à
100 %. Sur `0b13ef0`, le client du jeu publié a créé une partie, connecté
l’hôte, réservé la place invitée et reçu les trames binaires des deux côtés
du vrai relais. Le test utilise un serveur TCP sur loopback et un registre
en mémoire. La [CI du relais](https://github.com/pikipiki/heroes-goonk-relay/actions/runs/52453484476)
a réussi. Le raccordement au moteur natif reste à vérifier.

La deuxième passe mécanique P09 conserve 62 suites supplémentaires. Les
50 suites Node conservent 76 résultats, les 12 suites Vitest conservent
60 cas. TypeScript strict, lint et comparaison d’AST passent pour ces
fichiers. Le registre historique marque la sortie des chemins JavaScript
convertis. Les références de lint et de commentaires suivent les renommages
prouvés, avec les mêmes empreintes et des comptes constants ou réduits.

P08 convertit `check-cpp-quality` en `.mts`. L’import garde la même sortie
JavaScript générée, avec le contrat de sa source TypeScript. Le workflow,
le test et la sélection de couverture suivent le nouveau chemin. Le port
de `check-cpp-coverage` reste à faire. Son contrat permet au lecteur de
recevoir un chemin absent et ne correspond pas à la signature de `readFileSync`.

La passe P08 prépare aussi la génération du prototype de bibliothèque et
le catalogue des icônes de magie. Les tests suivent les nouveaux chemins.
Le catalogue publié conserve son format et la mention de génération existante.

Deux suites supplémentaires P09 passent chacune exactement le même cas
Vitest, dont le scénario de perte de focus corrigé par DeepSeek. Son
signal navigateur reste compté par le même cliquet après le passage à
TypeScript. Le pilote renforcé n’atteint pas le seuil de 15 sur 20. Les
réponses gardées passent la vérification locale et les autres restent
isolées. L’inférence gratuite reste active.

B06 passe avec le vrai moteur Linux pour le relais `9ce5e52`. Le client
crée une partie, connecte l’hôte, réclame le siège invité et reçoit les
trames binaires du moteur après la connexion des deux sièges. Le
[contrôle natif](https://github.com/pikipiki/heroes-goonk-relay/actions/runs/52457160811)
utilise l’archive authentifiée du moteur mobile. B00 à B06 sont préparés
sur la branche du relais. Le serveur Render reste en l’état.

La préparation mécanique réécrit les imports relatifs, réexports et
imports dynamiques par l’AST. Une référence dans une archive fige le
chemin de sa source. La suite de migration ne transfère une référence
de lint ou de commentaires que si le changement d’extension des imports
et l’effacement des types laissent le programme identique.

La [CI ordinaire du relais](https://github.com/pikipiki/heroes-goonk-relay/actions/runs/52457588282)
a aussi validé `9ce5e52`, déjà exercé avec le vrai moteur pendant B06.

La passe gratuite infère aussi le type des fonctions fléchées et le retour
des fonctions déclarées dans les suites qualité. La suite des portraits
d’unité passe après cette annotation et garde les mêmes résultats. Les
fixtures mobiles partagées ont un contrat en TypeScript. Les tests dont
les doubles restent incomplets ou exigent un changement de logique sont
gardés en JavaScript dans ce groupe.

La préparation P08 comprend maintenant `scripts/wasm-native/pack-engine.mts`.
Ce quatrième outil conserve le même AST exécutable et les mêmes quatre cas
Vitest, tous réussis, avec 100 % de couverture aux quatre mesures. Le port
de `verify-web-inputs` attend la version finale du lot C, qui change
l’archive vérifiée. La branche P09 compte 82 suites préparées.

Six outils P08 sont préparés. Le conditionnement du site et des données
du jeu garde son AST exécutable, ses quatre cas Vitest et sa couverture.
Le témoin du manifeste historique reconnaît les deux nouvelles extensions
sur les commandes exactes. Les empreintes archivées restent identiques.
Les treize résultats ERA locaux concordent, avec la même vérification
d’inventaire indisponible sur ce checkout partiel et le même cas omis.

Les trois fixtures de test du pré-commit copient les modules désormais
requis pour vérifier les renommages et résolvent leurs dépendances depuis
le dépôt. Les cinq cas Node et douze cas Vitest passent avec les contrôles
d’index et les assertions conservés.

La passe mécanique P09 totalise 98 suites préparées. Seize nouvelles
suites ont exactement les mêmes vingt cas Node exécutés et réussis.
Les quatorze suites citées par les témoins ERA ont chacune une empreinte
source et une empreinte TypeScript vérifiées. Les rapports d’origine
restent intacts. Le témoin Henchmen attend le compilateur Linux et
les en-têtes Boost. Le ternaire imbriqué de `era-henchmen-contract`
reste différé, car sa correction changerait l’AST demandé.

La passe mécanique P09 atteint 100 suites. Quand le compilateur ne peut
pas inférer un paramètre, la passe peut proposer `unknown`. Le programme
effacé et le typage strict décident ensuite de l’acceptation. Deux suites
supplémentaires gardent leurs six cas Vitest réussis. Les déclarations
des imports décrivent les entrées de validation et leurs sorties.

La preuve P09 couvre aussi les renommages `.jsx` vers `.tsx`. Elle
efface les types sans transformer JSX et détecte une expression de
rendu modifiée. Les quinze prototypes ont été examinés. La matrice
`docs/ui-audit/component-needs.mjs` passe le typage strict, mais son
port formaté ferait 835 lignes utiles et échoue au maximum de 300.
Le JavaScript en service est conservé pendant l’examen de ce blocage.

Le septième outil P08 préparé est `scripts/install-ui-hook.mts`. Les
installations existantes gardent leur marqueur. Les mêmes cinq tests Node
et quatre cas Vitest passent avant et après le port, avec AST exécutable
identique et couverture à 100 % aux quatre mesures. Le témoin du manifeste
actif reconnaît cette commande exacte sans changer les empreintes
historiques.

La vérification des 1063 chemins gelés a repéré un import modifié dans
`heroes-design-system-e2e.mjs` sur la branche de préparation. Le parcours
a retrouvé les octets de `08b83da7`. La vérification finale du périmètre
gelé ne relève aucun écart. Le constructeur TypeScript du catalogue
produit son HTML et son bundle avec la source générée des portraits.
Le parcours archivé garde son assertion historique sur le bouton
Retour. Les compositions actuelles suivent leurs parcours Storybook.

P09 compte 103 suites préparées, dont les trois dernières des PR #226
et #228. Les imports d’origine retrouvent le même module et les 20 cas
Vitest gardent leurs résultats. Le contrat de sélection verticale rend
le type de la valeur portée par les zones et marqueurs. Le JavaScript
produit est identique octet pour octet.

La configuration Prettier devient `prettier.config.mts`. Le formateur
la découvre directement. Les 23 cas Vitest et les cinq cas Node du hook
ont les mêmes résultats. Le contrôle natif c8 mesure le fichier TypeScript
à 100 % aux quatre mesures avec l’extension `.mts` explicitement incluse.
L’AST de la configuration est inchangé. Huit outils sont préparés.

Deux fixtures des suites P09 passent en TypeScript avec le même
programme exécutable. Les 31 cas Vitest consommateurs du premier
panneau et du substitut Sharp gardent tous leurs résultats. Le nombre
de suites migrées reste de 103.

`visual-changes.mts` conserve l’AST du contrôle de déclaration des
écarts visuels. Les mêmes 17 cas Vitest passent, avec 100 % de couverture
aux quatre mesures. Le constructeur de page `scripts/page.mjs` passe
TypeScript et la preuve d’AST, mais `renderPage` atteint 228 lignes
utiles après formatage. Son port est différé par le maximum de 80 lignes.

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

La préparation P08/P09 reprend le candidat natif `3bbe08c3`, son
correctif de génération `74006330` et le worker `538d11f3`. L’archive Emscripten et le code du jeu émis sont
identiques au candidat du lot C. La publication P08/P09 attend la
clôture P07. Poursuivre la passe mécanique avant la qualification du
premier lot P08/P09.

Le contrôle `scripts/verify-web-inputs.mts` vérifie l’archive exacte
des ponts natifs. Son AST est inchangé. Les quatre cas Vitest gardent
leurs résultats et leurs quatre mesures de couverture. Les workflows de
la branche de préparation appellent le fichier TypeScript.

Les règles qui interdisent `setTimeout` et `useEffect` sont préparées
en TypeScript. Les usages directs et calculés déclenchent encore les
mêmes diagnostics. Le cliquet reconnaît sa règle sur l’ancien et le
nouveau chemin pendant la comparaison des commits. Dix-neuf cas Vitest
conservent leurs résultats, y compris le témoin natif sur Node 22.23.5,
et les deux mesures natives c8 couvrent chacune les quatre critères.

La fixture des commandes de combat passe en TypeScript strict. Les huit
cas d’accessibilité et de disposition du commandant donnent les mêmes
résultats avant et après sur Chromium et WebKit. Les fichiers de parcours
gelés gardent leurs imports d’origine. Le lanceur résout le chemin typé à
partir du registre si l’ancien module est absent. Le contrôle Node du
lanceur garde ses quatre cas et l’AST exécutable de la fixture est identique.
Le rejeu du troisième parcours utilise sa référence Git historique.

Le probe de calcul des compagnons passe en CommonJS TypeScript strict.
Les deux tests qui le lancent et les 452 vérifications du probe autonome
gardent leur résultat. Le fichier produit par Emscripten reste identique
à l’empreinte de sa provenance, avec sa commande de compilation. Les
anciens rapports de calcul et d’expérience conservent leurs empreintes.
Le registre lie la source typée au fichier exécutable historique.

L’entrée qui agrège les huit contrôles de lint navigateur passe en
TypeScript. Son code exécutable est identique et ses neuf cas Vitest
couvrent toujours le succès et chaque refus. Les 35 cas ciblés avant et
après donnent les mêmes résultats. Les quatre mesures de couverture du
module restent à 100 % et la commande `lint` appelle le chemin typé.

Le contrôle complet du lint a écarté trois candidats dont l’AST était
identique après effacement des types. La règle des accolades bloque
`visual-changes`, la règle de nommage bloque le test des liaisons et la
règle sur les fonctions nommées bloque la suite des banques ERA.
Les trois sources JavaScript originales et leurs tests reprennent leur
place, avec les mêmes limites. Garder les candidats pour un prochain lot.

Sept suites Node de combat et d’ERA conservent leurs quatorze cas après le
port strict. Le contrôle d’AST reconnaît les parenthèses redondantes que
Prettier ajoute aux affectations et expressions binaires. Une autre
association des opérations ou une autre chaîne optionnelle reste refusée.
Les empreintes historiques restent dans l’inventaire ERA. Les chemins
vers les tests convertis sont vérifiés par le reçu de renommage, puis
l’inventaire entier est régénéré sur les mêmes données TUM.

Le catalogue des modules de couverture passe en TypeScript. Les 1115
entrées gardent leur ordre et leur contenu, avec le chemin typé du
catalogue lui-même. Les 51 cas Vitest gardent leurs résultats et les
18 tests Python du rapprochement passent. Les trois cas du témoin natif
utilisent les trois projets Vitest existants, le chemin du stockage
actuel et la vraie sortie MUI. Le témoin mesure les seuils déjà en place.

La préparation du paquet web passe en TypeScript avec le même AST, la
même archive native et les mêmes chemins de données. Le contrôle
d’archive, l’étape de préparation et la collecte des preuves CI lisent
le même chemin. Les scénarios de déballage, de cache et de refus de
l’archive gardent leurs cas. Les SHA des rapports historiques et des
deux archives restent liés à la source typée.

Le décompte des scripts incorporés dans les parcours suit désormais les
fichiers TypeScript dont le registre indique le prédécesseur JavaScript.
Les références comptent les mêmes accès, avec le même refus pour un
compte augmenté. Les 42 cas des deux compteurs passent avec 100 % aux
quatre mesures. Les deux rejeux compacts isolés sont restés sans verdict
avant et après le port de la fixture. Les huit cas d’accessibilité et de
disposition du commandant ont donné le même résultat de chaque côté.

La fixture des dialogues de campagne passe en TypeScript en gardant ses
quatre accès comptés aux scripts de page. Les deux parcours archivés
rendent les mêmes verdicts sur Chromium et WebKit, chacun avec sept
dimensions. Les candidats des états du recrutement, de la grotte et
des améliorations mobiles restent en attente. Leurs parcours échouent
déjà avec les sources JavaScript sur un attribut accessible, un libellé
de langue ou la forme de la commande moteur.

La façade Vitest est chargée depuis TypeScript sans changer ses réglages
ni ses trois projets. Les 30 cas Vitest gardent leurs résultats, tout
comme les trois cas du témoin de configuration et les 18 tests Python
du rapprochement natif.

Les deux générateurs de cartes des parcours natifs passent en TypeScript.
Les empreintes des entrées ZIP des cartes préparées sont identiques.
Les cinq parcours du vrai moteur passent sur le même paquet local A,
dont trois parcours actifs et deux archivés. Quatre journaux sont
identiques. Le siège touche une section de mur avant et deux après,
avec le même château pris et le score 224. Le test exige un mur touché.
La variante locale du thème de l’Observatoire passe aussi en TypeScript.
Son bundle esbuild isolé est identique octet par octet. Il reste quatorze
prototypes JavaScript. Le contrôle de HTML en texte a une référence vide.

Le candidat TypeScript de la configuration ESLint se charge sur Node
22.23.5, donne le même détail de règles et conserve ses 253 cas Vitest.
Le contrôle d’écriture relève quatre noms de constantes et trois
imports de types. La configuration JavaScript reste active. Le candidat
et son correctif de chargement sont conservés sans nouvelle dérogation.

La préparation P08/P09 intègre le lot natif publié sur `cb86ff7c`,
avec la [qualification complète](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52470530566)
réussie sur `882725e3`. Le rapprochement `162322764364` atteste les
1115 modules à 100 % aux quatre mesures. Le [workflow Pages](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52473923810)
et le parcours Safari doivent confirmer le commit publié avant de clore
P07. Continuer les ports sur cette branche de préparation.

Le lanceur des aperçus Material 3 est typé. Les deux serveurs locaux,
chacun avec son répertoire, rendent le même HTML et le même CSS. Le
compilateur vérifie les signaux de fermeture et l’AST exécutable est
identique. Il reste treize prototypes JavaScript. Le candidat du lanceur
de rejeu navigateur est différé par le cas sans argument et le type de
retour de sa boucle. Il est conservé avec ses diagnostics.

Les données et les textes des fiches de troupe passent en TypeScript.
Le serveur de revue reçoit les deux modules compilés dans son dossier
temporaire. Les URL restent les mêmes dans les pages du prototype. Les
bundles sans renommage des identifiants sont identiques et les valeurs
des deux langues ont été comparées. Il reste onze prototypes JavaScript.

La commande de contrôle de couverture C++ passe en TypeScript. Son
AST et sa sortie sont identiques dans les deux cas exécutés à 80 %
et 79 %. Les huit cas Vitest gardent leurs résultats. Le moteur, les
archives et la référence de couverture C++ sont conservés.

La fixture des états de combat mobile passe en TypeScript avec le
même AST et les mêmes 77 cas Vitest. Les quatre autres suites qui
consomment la fixture passent aussi, avec 24 cas. Le candidat de l’observateur
de matrice reste à part. Son scénario échoue déjà avec la source
JavaScript sur le retrait d’une ancienne capture.

Le témoin natif Storybook passe en TypeScript avec le même AST et le
même passage réussi sur Chromium et WebKit. Le candidat de l’horloge
simulée reste conservé. Une déstructuration existante ne passe pas la
règle de longueur des noms une fois le fichier typé.

Deux contrats Node supplémentaires passent en TypeScript strict. Les
cas de sélection de portrait et de résistance de la cape gardent chacun
leur résultat et leur AST exécutable. Le paramètre de carte des portraits
est déclaré facultatif conformément au comportement existant. Le plan
des imports sait relire les archives absentes du checkout sparse depuis
l’index, avec les fichiers gelés intacts. Suite prévue autour des fixtures
d’aventure et des parcours Chromium et WebKit.

Le premier lot P08/P09 réunit 150 conversions de même nom par rapport
à `cb86ff7c`. Il reste dans son inventaire 39 sources d’outillage,
86 outils, 1000 tests ou fixtures et 11 prototypes en JavaScript. Les
1063 fichiers gelés sont identiques à leur référence. Aucune suite n’a
été retirée.

Les derniers ports conservent leurs résultats Node et Vitest et leur
AST après effacement des types. La matrice paysage garde ses 13 écrans
sur Chromium et WebKit. Les 28 observations du parcours de dissimulation,
le parcours Adibou et les huit scénarios de l’aventure classique gardent
leurs résultats. Les traces intermédiaires de la partie classique montrent
des jours de production et des positions qui peuvent varier. Deux suites
restent en JavaScript après rejet du contrôle de structure, pour les
identifiants courts du rejeu G2 et de la dissimulation DOM. Leurs candidats
typés sont dans `/private/tmp/goonk-261229-mechanical-tool-contracts`.

Lancer le précontrôle puis la qualification du lot sur le même SHA.
Publier après la preuve Safari du lot C et la qualification verte.

Le [précontrôle du premier lot](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52478660880)
a relevé deux liens de test sur `057c0cfd`. Le test de disposition de
l’archive appelle maintenant le même sélecteur que la préparation du
paquet. La preuve ERA de l’expérience signée reconnaît exactement le
SHA du témoin binaire adapté. L’empreinte historique et la validation
des 452 observations restent exigées. Les quatre cas ciblés passent
avec Node 22.23.5 et l’archive authentifiée du lot C. Un reçu altéré
reste refusé. Relancer le précontrôle sur le candidat corrigé.

Le deuxième [précontrôle P08/P09](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52479544326)
a passé les suites Node. Il a relevé cinq chemins de tests dans le
registre des parcours, le lancement isolé du relanceur Chromium et la
référence de lint devenue inutilisée du test d’archive. Les parcours
pointent vers les mêmes tests `.mts`. Le relanceur transmet les arguments,
le code de retour et les options Node lorsqu’il est copié seul. Le
chargeur de fixtures est présent dans le dépôt et se charge dans son
usage habituel. La suppression de lint passe de deux occurrences à une.
Les 38 tests ciblés passent sous Node 22.23.5. Le prochain contrôle
reprend le même lot de 150 conversions sur le commit corrigé.

Le [précontrôle du candidat](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52480589426)
a passé les suites et les quatre partitions. La réconciliation a refusé
neuf modules dont la mesure courante était incomplète. Les nouveaux cas
couvrent les références ERA vers un test typé et les options Node déjà
présentes au lancement. Les essais locaux avec Node 22.23.5 mesurent
les neuf modules à 100 % aux quatre critères. Les tests de commandes
exécutent les sources exactes dans des checkouts isolés. Leurs compteurs
V8 sont rattachés par empreinte aux fichiers originaux. Les trois modules
de configuration et de règles ont été exécutés directement.

La prochaine action est de reproduire les huit mesures natives dans
GitHub, de rattacher le reçu au registre et de relancer le précontrôle.
Les suites ordinaires reprennent aussi la couverture de l’inventaire ERA.

La [première mesure native distante](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52483244473)
a passé ses 21 cas et les vérifications du lint sur un vrai historique Git.
Le processus de fusion ne résolvait pas Vitest depuis le dossier des
outils après une installation neuve. Le workflow raccorde ce dossier
aux mêmes dépendances de qualité que lors de la mesure locale.

Les huit mesures natives du premier lot sont liées au
[workflow de preuve](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52483763491)
sur `eccb7952`. Le reçu `18129835053` confirme la couverture
complète à partir des exécutions Node et des copies exactes des sources.
La réconciliation vérifie les empreintes des huit fichiers avant de
reprendre les mesures. Les suites ordinaires couvrent la liaison ERA
typée. Relancer le précontrôle complet du même lot.

Le [précontrôle 52484145648](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52484145648)
a validé les 1036 cas Node et la réconciliation de couverture des
1116 modules aux quatre mesures. Le lint a relevé la forme de trois
fichiers qui produisent ou exercent la preuve. Les règles d’écriture,
le contrôle de structure et 16 tests ciblés passent après correction.
La réconciliation ne reprend que la mesure dont le chemin et les
octets ont été contrôlés, y compris si plusieurs mesures partagent
le même ZIP. Les huit fichiers mesurés ont les mêmes octets. Le
rejeu local des cinq mesures en sous-processus reste à 100 %.
Relancer le précontrôle sur le commit corrigé, puis qualifier ce SHA.

La préparation du deuxième lot commence par l’aperçu Storybook en TSX.
Les quatre cas du panneau de confirmation gardent leurs résultats sur
Chromium et WebKit. La comparaison d’AST reconnaît les parenthèses et
l’indentation JSX sans contenu. Les tests refusent les changements
d’espace en ligne, de texte et d’expression. Le transport des tests
reste en JavaScript à cause de règles de structure et d’écriture.
Le port d’aperçu reste sur la branche de préparation du deuxième lot.

La réconciliation reconnaît les fichiers TSX hors de `src/`, dont le
décorateur Storybook. Les traductions Qt en `.ts` restent hors de ce
périmètre. Une fixture TSX apparaît dans le test du sélecteur. Les
contrats de découverte, de couverture et d’effacement restent verts.

Le deuxième lot peut contrôler les imports relatifs de Playwright utilisés
par les parcours historiques. Le correctif verrouillé de Playwright
1.65.2 rattache `test.mjs` aux déclarations du paquet. Le fichier exécuté
a les mêmes octets. L’installation hors ligne avec le verrou gelé passe.
Le test de compilation accepte le chemin existant et rejette un matcher
inconnu. La nouvelle passe mécanique reprend avec ces types.

Le deuxième lot ajoute les types Playwright aux fixtures de guilde,
de profil persistant et de capture stabilisée. Les trois AST exécutables
sont identiques après effacement des types. La matrice de la guilde garde
ses 72 cas sur Chromium et WebKit sans constat, le parcours de jeu hors
ligne réussit sur le même paquet et les deux captures stabilisées
gardent chacune leur empreinte. Les cinq occurrences historiques
de sélecteurs bruts gardent leur compte sous le chemin typé. Le
TypeScript strict de l’outillage et le lint des fixtures passent.

La passe mécanique accepte maintenant `--annotate --lint` pour contrôler
chaque candidat dans le même programme TypeScript virtuel avant de le
déplacer. Elle vérifie ESLint et les références historiques d’écriture,
de structure et de lisibilité par chemin. Quatre essais ont gardé leur
AST et leurs 19 cas exécutés. Le lint a toutefois détecté un ternaire
imbriqué et des usages implicites de `any`. Les fichiers JavaScript ont
été préservés et les propositions sont conservées dans
`/private/tmp/goonk-261229-tools-second-parity/held`. Le nouveau test
vérifie qu’un candidat qui compile avec un `any` provenant d’une
bibliothèque est refusé. Sept cas de lint, d’effacement et d’imports
passent, avec TypeScript strict sur l’outillage concerné.

Le contrôle de la passe mécanique met en forme les candidats avant
ESLint et compare de nouveau leur AST exécutable. Le plafond de taille
est ainsi vérifié sur le texte qui entrerait dans le dépôt. La matrice
des composants UI dépasse ce plafond après mise en forme. Les essais
de déclarations pngjs et jsdom sur 18 candidats n’ont dégagé aucun port
complet supplémentaire. Le verrou des dépendances est revenu à sa
version précédente.

Le constructeur de page P08 est déplacé vers `scripts/page.mts`.
La limite du linter conserve son occurrence historique liée à
`renderPage`, sans ajouter de dette. L’AST exécutable est identique.
L’archive native vérifiée donne les mêmes octets HTML pour le mode
par défaut, le relais distant et le relais local de test. Le mode
hébergé sans clé conserve le même refus. Les 12 cas Vitest et les
trois cas Node gardent leurs résultats. Le module atteint 100 %
aux quatre mesures. Le registre ERA garde ses empreintes historiques
et vérifie aussi le nouveau fichier.

Le lanceur du test natif de campagne passe en TypeScript avec le
même AST exécutable. Le [rejeu Linux 52488401437](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52488401437)
a exécuté les deux versions sur `eb7a425d` avec AddressSanitizer et
UndefinedBehaviorSanitizer. Chaque lanceur garde un cas exécuté et
réussi. Le reçu `18131460787` a l’empreinte `ed5be48b3be54ec8f7ef8928ca1e37e6a52b8bbedcadcca764f468e02b8ab51a`.
Les deux rapports ERA gardent leurs SHA historiques. Le registre de
parité lie le lanceur typé à l’empreinte vérifiée.

Les fixtures de commandant et de taverne sont typées. Le journal de
commandes de la matrice est déclaré dans le contexte du navigateur qui
le fournit, comme dans la fixture. La taverne vérifie les vrais
boutons HTML retournés par son sélecteur. Les AST exécutables sont
identiques et les 120 cas Chromium et WebKit gardent leurs résultats
sans constat. TypeScript strict et le lint des fixtures passent.

Le marché et la vérification du dock passent en TypeScript. Leurs
AST exécutables sont identiques. La matrice du marché garde ses 96
cas et le dock garde ses trois cycles sur chacun des deux navigateurs.
Les huit accès de la fixture HTML du dock restent recensés sous le
nom typé. La déclaration des captures décrit l’API Playwright utilisée
par ce parcours. Le typage et le lint sont verts.

La comparaison d’AST accepte les parenthèses requises par `satisfies`
autour d’un littéral de tableau. Elle refuse toujours un changement
d’ordre des expressions dans le tableau et les changements liés aux
chaînes optionnelles. Les huit cas ciblés de comparaison, de lint
et de réécriture des imports passent.

Les deux fixtures d’équipement et de compagnon gardent leurs AST
et les 192 cas de la matrice sur Chromium et WebKit. Le test de
transition de la matrice ajoute le type du signal de fin et garde
ses six cas Vitest. Les références du lint ont été déplacées avec
les fichiers. Les 1063 fichiers gelés restent identiques.

Le précontrôle de `4d2e9013` a validé le premier lot. Sa
[qualification 52492400395](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52492400395)
est en cours. Le contrôle AST du deuxième lot reconnaît les parenthèses
de formatage autour d’une expression conditionnelle. La preuve rejette
toujours une inversion de branches et une modification de chaîne
optionnelle. Le candidat mécanique du démarrage des cartes hébergées
passe le type strict, le lint et l’équivalence d’AST. Son rejeu reste
à faire avec le serveur Linux qualifié. Le serveur macOS disponible
s’arrête avant le catalogue faute de ressources CONFIG/FILESYSTEM.

Le test DOM du calendrier passe en TypeScript avec le paramètre de
type du bouton natif de Testing Library. La requête et ses assertions
restent identiques après effacement des types. Les deux cas réussissent
dans les deux versions. Le type strict et le lint du candidat passent.
Le [rejeu Linux 52493041614](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52493041614)
sur `87865476` valide les deux entrées du parcours des cartes. Les deux
exécutions démarrent 286 cartes et retrouvent les deux échecs connus.
L’artefact `18131569705` est vérifié avec l’empreinte
`ff583c06960edf0d80c2667da554b7f7d8159d2c2a190125c4133aa252ed0ffb`.
Le deuxième lot compte 15 ports préparés depuis le premier et laisse
1121 fichiers actifs. La qualification du premier lot se poursuit.
Le relevé préparatoire C04 sépare 749 commentaires gelés et 56
commentaires du périmètre actif sur la branche C03 actuelle.

La préparation C04 a relevé deux constantes ambiantes implicites que
l’analyseur des commentaires ne reconnaît pas dans le contrat de
capture stable. Le mot-clé `declare` précise leur statut en TypeScript.
Le contrôle et l’inventaire des commentaires passent. Les suites
ciblées de capture stable et d’équivalence AST gardent leurs résultats.

La passe sur 54 tests DOM mobiles utilise le contrat de retour du
montage et les propriétés de sauvegarde du moteur simulé. Trois
candidats passent le type strict et le lint. Les trois AST restent
identiques et les mêmes trois cas réussissent avant et après le port.
Le deuxième lot atteint 18 conversions et 1118 fichiers actifs
restants. Les autres candidats de cette passe restent à traiter.

Le port du test de retraite mobile garde l’annulation du sort,
l’indisponibilité du bouton et la commande de retraite. Le même cas
Vitest passe dans les deux versions, et le type strict, le lint et
l’effacement AST passent. Le deuxième lot atteint 19 conversions et
1117 fichiers actifs restants.

Le filtre d’annotations mécaniques utilise le type de retour d’une
fonction visible à la déclaration, y compris un champ déstructuré
d’un retour asynchrone. Les affectations mixtes ou sans contrat restent
en revue. Le module atteint 100 % aux quatre mesures avec 13 cas
Vitest, et rejoint la liste de couverture bloquante. Les diagnostics
de 30 tests du montage diminuent sur la passe mesurée. La sélection
des prochains ports garde les mêmes preuves par fichier.

La nouvelle passe mécanique a sélectionné le contrôle Node du
répertoire de l’archive moteur. Le blob d’archive correspond à celui
du commit de préparation. Le même cas passe sous Node 22.23.5 dans
les deux versions, et les rapports TAP hors durées et l’AST sont
identiques. La référence du lint reprend son décompte existant et
celle du JavaScript baisse d’un fichier. Le deuxième lot atteint
20 conversions et laisse 1116 fichiers actifs.

Le contrôle de parité reconnaît les rapports TAP de Node et
préserve le contrôle Vitest. Neuf tests ciblés passent et le
comparateur TAP atteint 100 % aux quatre mesures. Le contrôle
d’archive déjà porté repasse avec ses vrais rapports TAP. La
passe mécanique de 1117 entrées a dégagé ce port. Les trois fixtures
avec un parcours de référence en échec et le script de média
avec une lecture JSON non typée restent en attente.

La [qualification 52486744396](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52486744396)
a comparé les 4680 écrans une seule fois chacun. Le dernier contrôle
a ensuite échoué car son checkout partiel omettait les scripts du
sélecteur d’archive. Les deux chemins de checkout incluent désormais
ces scripts et le test vérifie les deux listes. Aucun commit du
premier lot P08/P09 n’a été publié. Reprendre le précontrôle et la
qualification du candidat corrigé.

Le deuxième lot inclut maintenant le correctif de checkout du
sélecteur d’archive `4d2e9013`. La fusion conserve les deux historiques
du relais. Le test du workflow, le contrôle d’équivalence et le
comparateur de rapports TAP passent sur le résultat de la fusion.
La publication du premier lot reste liée à sa qualification exacte.

Priorité aux helpers puis au nouveau pilote DeepSeek Flash. Le
préparateur ouvre les copies virtuelles `.mts` avec le projet strict,
fournit les diagnostics positionnés et les signatures exportées et
ordonne les helpers actifs avant leurs consommateurs. Le reviewer
rend les diagnostics ESLint avec leur position, valide l’AST et
refuse les augmentations globales inventées. Les types des signaux
s’appuient sur les seuls contrats DOM effectivement lus.

Le [premier envoi de sept helpers](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52496837538)
a terminé sa réconciliation. Quatre réponses ont atteint la limite
de 8192 jetons avant leur JSON final. La branche privée `aef9f72`
vérifie désormais le registre et autorise 32768 jetons de sortie
pour les envois P09 en effort faible. Les 38 tests du registre
passent. Le
[premier tour de correction des sept helpers](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52497293097)
est déjà lancé. Préserver ses reçus et ses tentatives. La file
d’attente d’architecture reste après la clôture publiée de P10.

Après deux corrections, les sept premiers helpers n’ont donné
aucun port admissible en l’état. Le contrôle utilise désormais le
périmètre ESLint du dépôt et compile aussi les appelants TypeScript
des helpers proposés. Cette vérification relève cinq incompatibilités
de signature dans l’offre de capture stable. Les mocks Vitest
de premier niveau suivent désormais le même changement d’extension
que les imports, après preuve d’équivalence. Les onze tests ciblés
passent. La déclaration des signaux reste hors du registre des
sources exécutables et le recalcul du périmètre passe.

La [vague suivante de huit helpers](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52498402883)
est lancée avec 32768 jetons de sortie et effort faible. La
publication [Pages du premier lot](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52497103698)
sur `de105178` est toujours en vérification. La priorité ESLint
après P10 protège explicitement les archives et les anciens
identifiants courts.

Les helpers de temporisation disposent de déclarations pour leurs
consommateurs. Les 47 résultats Vitest des temporisations restent
identiques. Le contrat de reprise demande le nom de sauvegarde,
seul champ lu, et conserve les horodatages du lecteur de sauvegardes.
Les 30 cas de reprise, l’AST des trois sources et les modules
navigateur émis sont identiques. La deuxième vague DeepSeek
réconciliée envoie toutes les offres encore refusées à la correction.

Les contrats des commandes utilisateur fournissent les signatures
des helpers existants sans modifier leur exécution. Le préparateur
envoie les déclarations de projet liées aux imports. Le répartiteur
privé `b6e7b20` rafraîchit ces contrats avant chaque correction à
venir et garde les deux corrections par fichier. Les 38 tests
privés passent. Le pilote attend la revue des helpers et le
registre réconcilié.
Le lot P08/P09-01 a passé la [qualification complète](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52492400395)
sur `4d2e9013`. Le commit de publication rattache à Pages la couverture
vérifiée des 1116 modules de ce même arbre applicatif. Pages et Safari
restent à confirmer après publication.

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

Le deuxième lot intègre `de105178`, publié par
[Pages 52497103698](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52497103698).
Le [contrôle Safari 52500457728](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52500457728)
réutilise le reçu réel `18127775339` avec la même empreinte publique
et le même pilote. Le rapprochement conserve les 20 ports préparés,
le pipeline DeepSeek, la file d’attente après P10 et l’état C04.
Le périmètre de la branche garde 1116 fichiers actifs en JavaScript.

Le compilateur virtuel inclut `material-matrix-globals.d.mts`, comme le
projet qualité. Les deux helpers de campagne ont respectivement 33 et
32 diagnostics stricts et aucun identifiant `calls` inconnu. Les 16 tests
ciblés des appelants, de l’inférence et des imports passent, ainsi que
`tsc --noEmit -p tsconfig.quality.json`. Les fichiers exécutables des
helpers restent inchangés. Reprendre la revue du premier tour de
correction des huit helpers avant le dernier tour permis et le pilote.

La fixture d’équipement décrit les instantanés réellement utilisés avec
les listes d’artefacts parfois absentes et l’identifiant facultatif de
l’artefact porté. Les deux fichiers du pilote passent de 11 et 16 à 7 et
9 diagnostics. Les 78 tests ciblés et le contrôle TypeScript du projet
qualité passent. Les preuves du pilote seront régénérées depuis ces
contrats avant l’envoi, après rapprochement de la vague en cours.

La préparation des tests Node lit les rapports TAP de l’original et du
candidat dans un même dossier, sous leurs chemins de dépôt. Elle exige
la parité avant le contrôle de l’AST et garde la lecture Vitest JSON.
Neuf tests de parité et le projet qualité strict passent. Le parcours
CLI Node 22 lit de vrais rapports, refuse un rapport absent ou un cas
changé et soumet les rapports identiques au contrôle d’AST. Les 100 cas
de référence des consommateurs Vitest des helpers passent. La revue
reste en attente de la réconciliation de la correction déjà envoyée.

L’inférence des tables Vitest `each` conserve leurs valeurs et leurs
colonnes sans modifier le programme effacé. Les 16 tests couvrent les
quatre mesures à 100 % et le projet qualité strict passe. La passe
mécanique retire cinq diagnostics sur les sept de confirmation de
combat et conserve deux diagnostics DOM réels. Préparer les envois
uniquement après la revue de la vague en cours et son rapprochement.

La passe mécanique a évalué 979 fichiers et identifié trois offres
strictes conformes au lint. Les fixtures `cave-builder-qualification-states`
et `qualify-town-recruitment-states` passent en TypeScript avec leurs
appels, et leurs exports et résultats sous Node 22 sont identiques.
Le troisième port potentiel, `mobile-upgrade-states`, garde ses deux
accès de script de page et attend un nouveau rejeu du parcours mobile.
Le deuxième lot comporte 22 ports préparés et 1114 sources actives
encore en JavaScript. Rejouer les témoins `cave-states` et
`town-recruitment` sur ce candidat avant son intégration au lot publié.

Le préparateur fournit les suggestions de types des cas Vitest à leurs
lignes d’origine. Le reviewer donne les lignes, colonnes et messages
des contrôles complémentaires, avec les mêmes seuils. Les 136 tests
ciblés de règles, d’équivalence et d’inférence passent ainsi que le
projet qualité strict. Les [deux témoins](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52504432383)
rejouent les fixtures de `9c92d6cdd`. La correction DeepSeek existante
est toujours active. Reprendre ses reçus avant tout nouvel envoi.

La réécriture préserve les mocks différés `doMock` et `doUnmock` dont le
récepteur correspond à l’import Vitest. Elle préserve aussi les imports
imbriqués des factories et refuse les récepteurs masqués. Les 11 tests
ciblés et le projet qualité strict passent. La passe de 124 outils a
isolé `publish-campaign-media.mjs`. Son manifeste JSON doit encore être
typé sans assertion et le test Node de référence demande la preuve
locale `original-metadata.json`, absente de ce checkout.

Le pilote a 18 suites Vitest et deux suites Node à référence verte.
Les 104 cas, 143 diagnostics, 92 contrats et sept suggestions sont
préparés. La liste précédente est conservée à côté du nouveau plan.
Le [rejeu sur main 52505345376](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52505345376)
reproduit les deux échecs du témoin candidat `52504432383`. Le témoin
recrutement attend un nom accessible séparé par une virgule. Le témoin
bâtisseur cherche `Bâtisseur` dans la version anglaise. Préserver les
assertions et retirer ces deux conversions du candidat de publication
jusqu’à un rejeu vérifiable. Les fichiers gelés restent intacts.

Reprendre le deuxième lot sur `migration/zero-js-tools-ready-261229`.
La branche précédente reste disponible à `1ab3d6e41` avec les deux
conversions bloquées à `9c92d6cdd`. La nouvelle branche reprend la base
`4b711715` et les correctifs de diagnostic et de mocks, avec les
fixtures et témoins d’origine intacts. Elle garde 20 ports préparés
et 1116 fichiers actifs. Les 13 cas ciblés, le strict et l’inventaire
passent sur l’état de reprise. Le registre actif conditionne toujours
le dernier tour des helpers puis le pilote révisé de 20 fichiers.

Le [premier tour de correction](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52498988683)
est terminé. Trois réponses sont authentifiées, aucune offre admise.
La quatrième écriture de règlement est restée non confirmée et les
quatre suivantes ont été différées. Les réservations ont été
réconciliées selon la politique en vigueur, avec l’historique conservé.
Le [dernier tour de huit helpers](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52509029371)
est actif sur son candidat déjà scellé.
Le registre `d592937` espace les écritures et vérifie la présence de
l’événement exact par lecture après une confirmation perdue. Il garde
la compatibilité de l’historique et ses 41 tests passent. Le lanceur du
pilote référence ce commit. `replay-pilot-when-ready.sh` déclenche le
rejeu Node 22 et Vitest lorsque les 20 offres ont un résultat durable.

Le [dernier tour helpers](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52509029371)
est réconcilié. `screen-identity-cases` est la seule offre admissible
au lint et au strict. Les sept autres sont différées après deux
tours de correction. Les onze cas de contrat sont identiques en
Node 22 et l’AST effacé est identique. Les types sont dans le fichier
adjacent. Le consommateur et les trois chemins de preuve suivent le
nom TypeScript. Rejouer `weekly-roster` sur la branche de preuve
avant de reprendre sur la branche du deuxième lot et de lancer le
pilote.

Le témoin `weekly-roster` a passé 32 comparaisons et 224 vérifications
sur `68e745a76`, face à `de105178`. Aucun pixel n’a changé et toutes
les empreintes des captures concordent. Les artefacts sont authentifiés
sur leurs empreintes et le lien au SHA exact est conservé. Le
[récapitulatif G2](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52519300812)
reste rouge sur les preuves globales non renouvelées par ce témoin.
La branche de reprise inclut le helper et laisse 1115 fichiers actifs.
Elle attend la qualification complète au niveau du lot publiable.

La première vague du pilote a fourni huit réponses comptabilisées.
La revue initiale a écarté les huit offres. Le premier écart AST et
les positions des constructions interdites sont désormais restitués
pour les corrections. Les 13 tests ciblés et le projet qualité strict
passent. La vague suivante du pilote est partie après rapprochement.

Les fixtures décrivent la propriété facultative `disabled` comme une
valeur à vérifier dans les assertions. Les 98 tests concernés passent.
Le contrat de `downloadFetch` conserve exactement son AST et rend
explicite le fait que l’appelant attend la promesse de temporisation.
Les 24 cas Vitest et le cas Node de téléchargement passent. Les deux
projets TypeScript stricts passent. La passe gratuite trouve maintenant
un port possible dans la suite de chargement, déjà incluse au pilote.
Attendre son rejeu exact avant toute intégration.

Le pilote initial se ferme à 5 réussites vérifiées sur 20. Les 15
autres fichiers sont différés après deux corrections. Les cinq
ports validés rejoignent le port mécanique de chargement, séparé
du score DeepSeek. Les six suites conservent leurs 49 cas réussis
sur Vitest et Node 22. Le deuxième lot a 27 ports préparés et laisse
1109 fichiers actifs. Les baselines ont suivi les chemins de test.

La demande du nouvel essai fixe les opérateurs et chaînes d’origine,
et rappelle les arguments de type effaçables pour les appels génériques.
La [première vague du nouvel essai](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52524676177)
est active sur 20 fichiers distincts et 45 cas de référence. Le
harnais privé `8f10c75` garde ses 41 tests verts. Le lanceur du rejeu
attend les 20 résultats. La qualification complète du lot et la
vague de 50 restent à venir.

La suite `hero-equipment-artefact-permissions.dom.test` est reprise
après les deux corrections, en restaurant les fonctions fléchées
d’origine et en conservant les annotations admissibles. L’AST
effacé, le projet qualité strict, le lint et ses quatre cas Vitest
passent. C’est le 28e port du lot. Le pilote initial reste à
5 réussites sur 20. Le nouvel essai poursuit sa deuxième vague.
Le témoin de confirmation du combat reste différé pour un accès
indexé et une propriété de contrôle que le type ne garantit pas.

Le harnais mécanique complète les types importables sans ambiguïté
depuis les imports existants. Quatre nouveaux cas contrôlent
l’inférence, l’effacement et le refus d’une résolution ambiguë,
d’une valeur d’exécution ou d’un emplacement avec commentaire.
Les 33 tests ciblés, le projet qualité strict et le lint passent.
Le relevé `infer-type-imports-mecanique.ndjson` contient 36
diagnostics réévalués, sans port supplémentaire admissible.

La sélection conditionnelle `vague50-restreinte-attend-seuil.json`
exclut les 20 fichiers du nouvel essai et conserve 30 références
existantes. Vingt autres références vertes la complètent, avec
393 cas au total. Les preuves sont dans
`/private/tmp/goonk-261229-deepseek-flash-v3`. La branche de travail
conserve ses 28 ports et la prochaine vague attend 15 réussites.

La préparation Flash retire les chemins locaux des diagnostics et
des signatures, tout en conservant la position TypeScript et
l’identité des dépendances. Les déclarations du dépôt sont jointes
si elles correspondent à la version suivie au commit. Les huit
tests ciblés, le strict et le lint passent. Le dossier
`vague50-restreinte/candidats-sans-chemins-locaux.json` contient
les 50 sources sélectionnées à l’identique et leurs diagnostics.
Sa préparation est locale et l’envoi attend le score du nouvel
essai. Le lot reste à 28 ports vérifiés et 1108 fichiers actifs.

Le nouvel essai a reçu ses 20 réponses initiales. Huit passent
les contrôles statiques. Sept d’entre elles, issues des deux
premiers groupes, sont rejouées à l’identique. Le
[premier groupe de corrections](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52526662430)
est parti. Les diagnostics ont identifié des contrats de lecture
et d’écriture de préférences trop larges, une cible d’événement
et un résumé de bâtiment. Les annotations partagées décrivent les
accès effectifs et les valeurs externes restent typées `unknown`.
Les cinq AST sont identiques, les projets navigateur et qualité
passent et les 19 cas ciblés sont verts. Les prochaines
corrections peuvent relire ces signatures.

Le rejeu des huit candidats initiaux du nouvel essai en confirme
sept et 20 cas réussis. L’offre de `era-source-clone-lifetime`
avait passé le lint sur le texte brut puis dépasse la limite
de taille sur le format canonique. La revue formate désormais
chaque offre avant la vérification finale de l’AST, du strict
et du lint. Le rejeu des 20 offres initiales reproduit exactement
ce refus supplémentaire. Le dossier local
`pilote-reessai-revue-initiale` contient les preuves. Une fois
le client principal terminé et réconcilié, utiliser
`resume-formatted-pilot.py` pour soumettre cette seule offre à
ses corrections 1 et 2, puis incorporer son résultat au score.

Le premier tour de corrections du nouvel essai produit deux
ports supplémentaires. Ils passent le rejeu sous Node 22. Le
dernier tour reste actif. La préparation inclut désormais les
déclarations suivies auxquelles les signatures renvoient, dont
les contrats de préférences. La validation ciblée, le projet
qualité strict et le lint passent. Le dossier local
`vague50-restreinte/candidats-contrats-suivis.json` conserve ses
50 entrées et leurs sources et enrichit les références de 153
à 277. Le seuil du pilote reste nécessaire avant tout envoi.

Le client principal a terminé ses deux corrections, avec 14 offres
brutes admissibles dans ses résultats. Treize passent le format
canonique, le strict, le lint et le rejeu sous Node 22, avec 33 cas.
Le rattrapage de l’offre trop longue suit le
[premier contrôle](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52529209988).
Le score Flash est au plus 14 sur 20. La vague de 50 reste en
attente.

La suite `required-and-closest.dom.test` est reprise après ses
deux corrections. L’annotation du gestionnaire représente le
nombre que renvoie `push` et garde le corps d’origine. Elle
conserve ses deux cas Vitest. Le deuxième lot intègre ces
14 ports et compte 42 conversions vérifiées avec 1094 fichiers
JavaScript actifs. La publication reste `de105178` avec 1136.

Une troisième sélection de 20 suites distinctes est prête sur
136 cas de référence verts. Le dossier
`troisieme-essai-dossiers-conditionnels.json` contient des types
suivis enrichis et les diagnostics portables. Le contrôle
mécanique précède l’envoi. Lancer l’essai dès la réconciliation
du rattrapage et maintenir le seuil de 15 pour les vagues de 50.

Le premier groupe du troisième essai a fourni huit réponses
authentifiées. Deux tests de règles de balisage nécessitent le
contrat réel `Rule.RuleModule` du paquet ESLint. Les déclarations
adjacentes documentent les exports existants. Les 56 cas courants,
le strict et le lint sont verts. Une revue virtuelle confirme
l’annotation `Linter.Config` à AST identique pour les deux tests,
qui restent confiés à Flash. Le brouillon de la vague de 50 est
distinct du troisième essai et conserve 219 cas de référence.
Son lanceur attend 15 réussites sur 20.

La déclaration de `restrictIdentifier` précise que `meta` est
toujours présent, conformément à son retour. Les 74 cas ciblés
et le projet qualité strict passent. La relecture de l’offre de
caractérisation réussit désormais. Les fichiers de règles et les
exigences de lint gardent leur logique actuelle.

Le harnais privé `a9af759` ajoute un format par extraits ancrés
pour un prochain essai si nécessaire. Il refuse les extraits
absents, ambigus ou chevauchants et confie la source reconstruite
au même contrôle canonique. Les 43 tests privés et les deux
reconstructions exactes des offres de balisage passent. Les
envois du troisième essai poursuivent leur format scellé.

Le [troisième essai est réconcilié](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52534481820).
Il confirme neuf ports sur 20 après deux corrections. Les
87 cas Vitest et les sept cas Node gardent leurs résultats.
Les onze autres offres sont différées. Les neuf ports font
passer le deuxième lot à 51 conversions et 1085 fichiers
JavaScript actifs. Les 1063 fichiers gelés restent intacts.
Aucune qualification complète du lot n’a encore été déclenchée.

Le [premier essai par extraits](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52535172265)
est actif sur 20 autres fichiers et 75 cas de référence, après
la passe mécanique. Il utilise le harnais privé `a9af759`.
Les preuves sont dans
`/private/tmp/goonk-261229-deepseek-flash-v3/essai-par-extraits-prepare`.
La vague de 50 préparée pour le troisième essai est restée en
attente. Reconstituer une sélection distincte si le seuil de
15 est franchi. La publication reste `de105178`.

Le premier groupe de l’essai par extraits a rendu huit offres
authentifiées, dont cinq par extraits. Deux ont passé la revue
initiale. Le contrat du réconciliateur distingue le rapport
facultatif, le lecteur de modules et les résultats de couverture.
La déclaration suffit à retirer l’erreur de paramètres manquants
pour le test navigateur candidat. Les 33 cas existants, le strict
et le lint passent. Le réconciliateur conserve son exécution et
les contrôles de sélection.

La sélection locale `vague50-apres-extraits` rassemble 50
fichiers qui ne figurent pas dans les essais précédents et 161 cas
de référence verts. La passe gratuite est terminée. Le lanceur
`run-vague50-apres-extraits-when-qualified.sh` attend 15 réussites
vérifiées de l’essai par extraits avant tout envoi.

Les déclarations suivent les entrées et les résultats des
fonctions de preuve des paquets et des références natives.
Les huit cas ciblés, le strict et le lint passent. L’essai par
extraits a cinq ports rejoués et 32 cas à l’identique après
son premier groupe de corrections. La branche de reprise
reste à 51 ports et 1085 fichiers actifs.

La préparation facultative `--mechanical-hints` joint des
annotations partielles qui réduisent les diagnostics sans changer
l’AST. Les diagnostics restants correspondent à cette copie
virtuelle. Les sept tests ciblés, le strict et le lint passent.
Le harnais privé `993d234` relaie les indications aux corrections
avec 44 tests verts. Le format des vagues déjà scellées reste stable.

La copie clairsemée manquait des preuves déjà présentes au
commit. Les fichiers nécessaires ont été matérialisés avec leurs
octets Git, sans modifier l’inventaire suivi. Les deux suites
de médias et de scénarios d’origine passent leurs dix cas.
Les résultats des onze suites récupérées sont dans
`/private/tmp/goonk-261229-deepseek-flash-v3/rejeu-fixtures-materialisees`.
Le groupe de correction `52537579522` de l’essai par extraits
attend encore son dernier reçu au dernier contrôle. Le registre
doit être réconcilié avant le groupe suivant.

Les deux corrections Flash du test d’aptitude du commandant
avaient buté sur des champs requis par l’arbre complet. Le calcul
d’aptitude décrit les prérequis, les rangs et le seuil qu’il lit.
Le strict, le lint et l’AST effacé du port sont vérifiés. Le cas Node
conserve ses assertions et son résultat exact. Les deux rapports TAP
figurent dans `reliquat-commander/rapports-node` sous le dossier de
preuves Flash. Le lot compte 52 ports préparés et 1084 fichiers
actifs. Intégrer ensuite les ports vérifiés de l’essai par extraits
lorsque son rejeu complet se termine.

Les contrats des comparateurs de pixels distinguent le tampon PNG
et la grille décodée. Le paquet de qualité épingle `@types/pngjs`
6.0.5. Le verrou s’installe en mode figé. Les 18 cas des cinq
suites de comparaison, de tolérance, de rapport et de doublons
passent. Le strict du projet de qualité passe. La passe gratuite
a examiné les cinq tests avec ces contrats, avec des diagnostics
résiduels dans chacun. Préparer leurs offres avec ces types lors
de leur sélection. Le deuxième lot reste à 52 ports.

La fixture mobile expose ses contrôles, son environnement et les
méthodes nécessaires aux états et au démontage. Le rapport matriciel
expose les sélections transmises aux captures et son code de retour.
Les 32 suites qui utilisent la fixture mobile passent leurs 112 cas.
Les cinq suites visuelles passent leurs 18 cas et le projet qualité
passe le strict. Ces déclarations préparent les prochains appels Flash.

Les deux règles existantes de visibilité déclarent leur module
ESLint. Trois suites de caractérisation ont rejoué 85 cas verts,
avec le strict du projet qualité. Réutiliser ces contrats dans
l’essai de tests suivant. Les diagnostics résiduels portent sur
la configuration du linter et l’import de son espace de types.

## Ouverture des vagues à huit réussites sur vingt

Le troisième essai a confirmé 9 ports et 94 cas après rejeu. Ce
résultat ouvre les vagues de 50. Le quatrième essai conserve tous
ses reçus et ses offres. Son groupe GitHub 52537579522 se termine
avant le premier envoi suivant. Le dossier local `vague50-seuil8`
regroupe les 50 fichiers distincts, leur passe mécanique et les
diagnostics stricts pour les offres par extraits. Le script
`run-vague50-seuil8.sh` authentifie la preuve de zéro réservation
ouverte avant de l’envoyer. Il laisse les cinq ports provisoires du
quatrième essai à rejouer sur leur source d’origine.

Après deux corrections par fichier au maximum, retenir tout port
qui passe strict, AST effacé, lint et rejeu exact. Reporter les
autres jusqu’au typage des contrats partagés. Préparer en parallèle
la sélection suivante. L’outillage de la passe mécanique résout
aussi les espaces de noms des types qualifiés depuis les modules
déjà importés. Les cinq témoins du mécanisme et le strict passent.

Les lectures et visites du paquet de données sont typées. Le
contrat du compilateur d’artefacts expose les options et distingue
le succès avec patch du résultat sans patch. Les 24 cas Node des
artefacts, les 11 cas de qualité du paquet et le strict passent.
Le fichier ERA gelé est resté à l’octet près. La passe mécanique
admet le témoin Wayfarer avec ce contrat. Retirer ce témoin de la
sélection payante, conserver sa preuve et compléter le groupe
avec un témoin distinct avant le départ.

Le lot intègre les cinq premiers ports vérifiés de l’essai par
extraits et le témoin Wayfarer de la passe mécanique. Le rejeu
sur la branche courante confirme 24 cas Vitest et neuf cas Node
identiques. Les preuves sont dans `rejeu-quatrieme-essai-premiers-ports`.
Le lot compte 58 ports préparés et 1078 fichiers JavaScript actifs.
La première vague payante compte désormais 190 cas de référence
après remplacement de Wayfarer. La deuxième sélection distincte
compte 354 cas et attend le rapprochement et le rejeu de la première.

Le contrat d’expérience ERA décrit les lignes, les options et
le résultat du compilateur en préservant la mutabilité des lignes
analysées et les variantes du résultat. Trois preuves déjà suivies
ont été matérialisées depuis les objets Git dans la copie locale.
Les 20 suites de référence comptent 77 réussites et six sauts
existants sur 83 cas, sans échec.

Les contrats de politique ERA décrivent les services validés et
les rapports de compilation. La fixture de thème expose les
éléments et les valeurs transmis aux tests React. Le strict
des projets qualité et scripts passe. Les suites ciblées
comptent 41 réussites Node avec cinq sauts existants, et 31
réussites Vitest. Mettre à jour les diagnostics des vagues
prêtes avant leurs envois.

Les modules existants des dépendances visuelles exposent les
formats des captures, de la carte et de l’impact. Les six suites
ciblées passent leurs 40 cas et le projet qualité passe le strict.
La troisième sélection de 50 est disjointe des deux premières.
Elle conserve 267 cas de référence et sa passe mécanique est
terminée. Le dossier local `vague50-lot-troisieme` contient
la sélection, les preuves et les diagnostics.

Les sélections ont été recoupées avec les lots scellés des essais
précédents. Treize dossiers déjà soumis ont été remplacés avant
tout nouvel envoi. Les trois vagues disjointes ont 166, 194 et
266 cas de référence. La passe gratuite est terminée sur chacune.
Les lanceurs ne repartent qu’après le rapprochement authentifié
de la vague précédente. Les offres anciennes encore comparables
ont été relues avec les contrats récents et conservent leurs
blocages, sans nouvel appel.

Le pont de test navigateur expose ses options, les opérations du
simulateur et les résultats des mesures. Seize parcours actifs
utilisent ce contrat. Le témoin `slider-empty-range-e2e.mjs`
passe sous Chromium, y compris les bornes, le clavier et le
changement de stock. Le strict du projet qualité passe.
La qualification complète du lot reste à déclencher après
intégration de ses ports.

## Préparation des outils P08

Le planificateur déplace les références de types dans les
déclarations `.d.mts` sans les donner à l’effaceur de code
exécutable. Le rejeu de la liste des outils trouve 231 fichiers
actifs à actualiser, dont une déclaration, et quatre chemins
importés par les archives. Les trois tests du déplacement
d’imports et le projet qualité strict passent. Le lot compte
toujours 58 ports et 1078 fichiers JavaScript actifs.

Les diagnostics et les témoins directs sont dans
`/private/tmp/goonk-261229-deepseek-flash-v3/preparation-p08-outils`.
Sur la base existante, 803 cas Vitest passent et quatre échouent.
Les échecs concernent les preuves G2, le workflow de qualification
et le chemin canonique du répertoire temporaire sur macOS. Seize
des 19 suites Node passent. Consulter ces preuves pour retenir les
outils dont les témoins sont verts et garder les cas rouges à part.

Les trois tests qui vérifient les références G2 et les entrées
des parcours passent après actualisation des références et
utilisation de la résolution du lanceur. Le répertoire temporaire
canonique résout le quatrième échec sur macOS. Le catalogue des
parcours suit neuf renommages déjà vérifiés. Le consolidateur
actualise ce catalogue lors des prochains ports et rejoue son
contrôle si une référence change. Les cinq suites ciblées passent
avec 39 cas et le projet qualité passe le strict. Les comparaisons et assertions de
présence restent obligatoires pour les entrées TypeScript et
JavaScript. La sélection P08 a 50 outils, 54 suites de référence
vertes et les sources exactes vérifiées contre Git. Les offres
sont préparées localement. Le lanceur P08 doit rejouer les témoins
de chaque outil avant intégration.

## Contrats partagés des parcours natifs

`native-journey.d.mts` et `native-published-state.d.mts` décrivent
le montage Playwright, les gestes et les publications du moteur.
Le projet qualité passe le TypeScript strict. Le témoin local
vérifie l’état initial vide, l’attente du lobby, la réception des
publications et l’arrêt de l’écoute. Sur 16 parcours actifs, la
passe mécanique a réduit les diagnostics de six parcours et
signalé deux usages à typer ou à vérifier. Le parcours des machines
de guerre a une proposition sans diagnostic, en rejeu Chromium
sur le même paquet du jeu avant et après le port. Le lot conserve
58 ports et 1078 fichiers JavaScript actifs.

## Reçus de migration des suites ERA

Le témoin Wayfarer conserve son empreinte d’origine et la preuve
du port. Son AST effacé et son unique cas Node correspondent
exactement. Le contrôle de l’inventaire ERA passe avec huit cas
verts et le saut existant qui dépend des sources TUM externes.
Les pièces lues depuis le checkout léger ont été matérialisées
depuis les objets Git, avec leurs empreintes historiques.

Le préparateur calcule maintenant les deux empreintes après le
rejeu Node identique des suites ERA. L’AST effacé est comparé à
la source du commit et un reçu existant doit correspondre. Deux
ports de la première vague ont confirmé la création des reçus et
la stabilité au rejeu. Le consolidateur inclut le registre et
rejoue l’inventaire ERA après une mise à jour. Le premier essai
Chromium des machines de guerre s’est arrêté avant le menu avec
le JavaScript d’origine. Ce port reste à vérifier et hors du lot.

Le rejeu sur `127.0.0.1:19488`, l’origine déclarée par le paquet
local, a permis de démarrer Chromium sans changer la politique
de sécurité. Les cartes Goonks — Trésors de WoG et Dogs Of War
passent avant et après le port. L’AST exécutable reste identique.
Le TypeScript strict et les 15 cas du lanceur et du workflow passent.
Le parcours TypeScript rejoint le lot, qui compte 59 ports et
laisse 1077 fichiers JavaScript actifs. Le contrôle complet et
la publication du lot groupé restent à déclencher.

Le contrat des services natifs décrit la sélection d’options WoG,
les coordonnées des cartes, les ressources et les garnisons.
Le strict passe pour le parcours des machines de guerre et les
témoins directs passent pour les ressources et les emplacements
vides. Les deux scénarios Chromium avaient déjà exécuté la
sélection de l’option WoG sur les mêmes données.

## Préparation des points d’entrée de P08

Les 50 outils en file ont 230 références hors imports statiques
dans les commandes, les registres de couverture et les tests.
Le relevé `preparation-p08-outils/references-hors-imports.json`
donne les fichiers et lignes à relire pour les outils acceptés.
Le pré-commit choisit l’extension présente pour les contrôles
du relais, de l’interface et des commentaires C++. L’essai isolé
confirme les mêmes commandes avec les deux extensions et l’arrêt
sur un contrôle en échec. Le lot reste à 59 ports.

## Contrats actualisés avant la prochaine vague

Le lanceur privé `b2b51e1` recalcule les diagnostics et signatures
au premier envoi d’une vague en file. Il conserve l’instantané et
la source exacte pour les reprises. Les groupes déjà scellés
gardent leur instantané d’origine. Les 55 tests du lanceur sont
verts, et un envoi préparé localement a confirmé la réutilisation.

Le contrat `dragonling-evolution-source.d.mts` décrit les cinq
paires, les options et les modes de validation des acteurs. Le
strict passe. Le port mécanique conserve l’AST exécutable et les
deux mêmes cas Node, dont le contrôle natif sous UBSan. Il reste
en attente de l’issue de la première vague qui contient ce test.

Le brouillon `contrat-proprietes-era/creature-properties.differe.d.mts`
réduit les diagnostics sur les suites concernées de 74 à 60.
Une suite déjà migrée suppose cependant qu’une liste non vide
contient un premier élément dont la forme est connue. Le nouveau
contrat révèle deux erreurs strictes à cet endroit. Le brouillon
est différé et le projet qualité repasse le strict.

La vague `vague50-seuil8` a rejoué 9 ports et 32 cas à l’identique.
Le port des Dragonlings provient du rejeu mécanique après typage du contrat.
Le lot compte 68 ports et 1068 fichiers JavaScript actifs.
Les reçus GitHub vérifiés vont de `52548910163` à `52563520828`.
Les autres offres restent différées avec leurs diagnostics.
Poursuivre les vagues et qualifier le lot groupé avant publication.

Le test des coûts de créatures ERA est repris après ses deux
corrections DeepSeek. Les annotations de boucle sont déplacées
vers les appels et un type décrit les rapports. Après effacement
des types, le programme et les deux cas Node restent identiques.
Le strict et le lint passent. L’inventaire ERA a huit réussites
et le saut existant des sources TUM externes. Le lot totalise
69 ports et laisse 1067 fichiers JavaScript actifs. Les deux
autres reprises de syntaxe restent différées avec leurs diagnostics.

Le contrat de `validateCandidateImports` décrit le résultat non
vide garanti par la validation du manifeste. Il a permis de
porter son test après deux corrections, en conservant l’AST
exécutable et les sept mêmes cas Vitest. Le projet qualité passe
le TypeScript strict. Le lot compte 70 ports et 1066 fichiers
JavaScript actifs.

Le contrat partagé de `readdirSync` précise le retour des noms avec
les options récursives sans encodage explicite. Les surcharges Buffer
et Dirent ont été vérifiées sous Node 22 et par le compilateur.
Il permet de reprendre `web-modules-syntax` après deux corrections.
L’AST effacé, le lint et le cas Node de vérification des modules
publics passent à l’identique. La branche prépare 71 ports et laisse
1065 fichiers JavaScript actifs. Le préparateur des offres charge le
même contrat pour les outils P08 qui listent les modules.

Le contrat des fixtures d’armée décrit les deux champs natifs et le
premier bouton garanti par la requête de test. Il accepte les fiches
historiques sans identifiant sur cette frontière de test. Le strict
passe, ainsi que les 37 cas des neuf suites utilisatrices. Le relevé
avant et après retire 30 diagnostics à trois suites. Les quatre autres
gardent le même nombre de diagnostics. Les prochains paquets non scellés
recevront ce contrat. Le lot conserve 71 ports et 1065 fichiers actifs.

Le contrat d’échange décrit la paire par défaut, conserve les armées
modifiables et laisse les sélections DOM optionnelles. Il retire au
total 15 diagnostics sur 19 suites et rend visibles des sélections
DOM jusque-là non typées. Le strict passe et les 111 cas existants
de ces 19 suites passent sans saut. La passe gratuite porte le témoin
de renvoi après changement de propriétaire. L’AST effacé est identique.
Le lint passe et le même cas Vitest réussit. Le lot prépare 72
conversions et laisse 1064 fichiers JavaScript actifs.

Le contrat du compilateur d’artefacts distingue les sorts d’ouverture
et leurs deux paramètres des autres bonus. Les clés absentes restent
optionnelles lors d’un accès indexé. Ce contrat permet de reprendre le
témoin de l’Orbe du chaos après deux corrections. Le cas Node, son AST
effacé et le lint sont vérifiés. Les sept cas des cinq suites ciblées
passent sans saut et le projet qualité reste strict. Le lot compte
73 ports et laisse 1063 fichiers JavaScript actifs.

La fixture d’armée décrit les premiers boutons produits par la grille
de sept emplacements. Le contrat reste au niveau du test. Il retire
quatre diagnostics à la suite d’armée et permet de reprendre le témoin
de changement de propriétaire. Les types des deux fonctions locales
suffisent à passer le lint sans changer l’AST exécutable. Les deux cas
Vitest d’origine passent à l’identique et le TypeScript strict passe.
Le lot compte 74 ports et laisse 1062 fichiers JavaScript actifs.

Le livre de sorts localise ses types et indique qu’une page qui contient
un sort en conserve au moins un dans la liste fusionnée. Le générateur
produit le même module JavaScript octet pour octet et exclut le fichier
de types du paquet public. Le port de son témoin conserve les deux cas
Node et l’AST effacé. Les 29 cas des quatre suites complémentaires passent
et les deux projets TypeScript stricts passent. Le lot compte 75 ports
et laisse 1061 fichiers JavaScript actifs.

Le reviewer distingue les directives TypeScript des textes que les
tests écrivent comme témoins. Le cas réel de `scripts-check-comments-100`
atteint maintenant le strict et le lint, qui le renvoient en reprise.
Trois offres de contrôle vérifient que les directives réelles restent
refusées à leur position exacte. Le projet qualité strict passe.
La présélection suivante a 75 suites Vitest vertes sur 79. Les règles
de style ou de syntaxe empêchent leur envoi à ce stade. Une extension
de 54 suites Node et 40 suites Vitest sert à compléter le tri.
La deuxième vague a rejoué les deux cas du Dragonling de rouille et
les trois cas du combat vertical. Ces deux ports attendent la revue
consolidée après réconciliation des groupes suivants.

La fixture de combat mobile précise que son état par défaut contient
l’unité active en tête de liste. Les 79 cas des 23 suites utilisatrices
passent. Le témoin d’aperçu de résurrection reprend son cas unique,
sans changement de l’AST exécutable. Le deuxième lot atteint 76 ports
et laisse 1060 fichiers JavaScript actifs. Les 34 autres fichiers de
la première vague restent différés. Poursuivre la réconciliation
de la deuxième vague avant de consolider ses offres validées.

La fixture précise aussi les deux adversaires de son état de combat
par défaut. Le strict passe et le rejeu conserve 79 cas sur 23 suites.
Les diagnostics de 19 offres de combat passent de 644 à 620. Les
seules erreurs restantes du témoin d’appui long portent sur le type
de son environnement. Les diagnostics de ce témoin et du montage de
la vue ont été actualisés dans la troisième vague en attente.

La vague `vague50-lot-suivant` a rejoué 4 ports et 10 cas à l’identique.
Le lot compte 80 ports et 1056 fichiers JavaScript actifs.
Les reçus GitHub vérifiés vont de `52564091711` à `52578626018`.
Les autres offres restent différées avec leurs diagnostics.
Poursuivre les vagues et qualifier le lot groupé avant publication.

Le contrat des fixtures de mise à jour hors ligne décrit leur worker,
l’inscription et les événements de la page. Pour le témoin de
surveillance, la déclaration locale de `navigator` décrit le faux objet
dont la fixture rend `onLine` modifiable. L’exécution et les assertions
sont identiques. Les 22 cas des trois suites passent, dont le rejeu exact
des quatre cas migrés. Le projet qualité strict et le lint passent.
Le lot compte 81 ports et laisse 1055 fichiers JavaScript actifs.
Poursuivre la troisième vague avant qualification du lot groupé.

Les contrats de transition et de compilation d’expérience acceptent
l’absence explicite déjà gérée par leurs implémentations. Les 16 cas
Node passent avec les mêmes noms et le module de transition est émis
à l’identique. Les projets navigateur et qualité stricts passent.
Le témoin d’appui long passe en reprise mécanique avec son cas unique.
Il reste réservé à la troisième vague jusqu’à son intégration groupée.
Les 1063 fichiers gelés ont été vérifiés sans différence depuis `08b83da7`.

La passe mécanique propose le type des tableaux vides alimentés
par des appels `push` dont les éléments sont typés. Elle laisse les
éléments non déterminés pour la revue. Les 26 tests ciblés passent.
Sur 100 candidats, 16 ont moins de diagnostics de tableaux implicites
que dans la passe précédente, sans port complet supplémentaire.
La troisième vague continue avec les mêmes portes de validation.

Le préparateur DeepSeek joint aussi ces propositions de types lorsque
le nombre de diagnostics baisse et que l’AST effacé est identique.
Sur trois offres de contrôle, il joint 16 annotations et réduit
les diagnostics totaux de 73 à 51. Les 27 cas ciblés passent.

Les fixtures de notifications multijoueur et d’horloge publient
leurs contrats TypeScript. Leurs 21 suites passent, soit 102 cas,
dont les 75 cas de référence rejoués à l’identique. Les diagnostics
de la préparation passent de 434 à 384 sur les 17 suites de
notifications. Les recherches DOM restent optionnelles là où
la fixture peut ne trouver aucun bouton. TypeScript strict passe.
Les corrections suivantes reprendront ces signatures.

Les deux témoins de contrôle du masquage natif et des déclarations
de style JavaScript passent avec les mêmes 63 cas et le même AST
exécutable. Le contrat du scanner décrit les déclarations et le
registre de variables réellement produits. Le lot totalise
83 ports et laisse 1053 fichiers JavaScript actifs.
La présélection suivante a examiné 93 suites. Les 37 compatibles
avec les portes de sélection et vertes avaient toutes déjà été
soumises. Ces preuves alimentent les reprises sans nouvel envoi.

Les deux suites de caractérisation des règles de masquage natif et
React conservent leurs 55 cas et leur AST exécutable. Le projet qualité
strict passe. Le lot totalise 85 ports et laisse 1051 fichiers
JavaScript actifs. Le témoin de politique d’interaction reste en reprise
pour le retour de `Object.assign` et le contrat du plugin ESLint.

Les deux tests de la politique d’interaction ESLint sont portés avec
leurs 19 cas exacts. La déclaration des règles reprend les signatures
ESLint. Le type local de `Object.assign` décrit la fusion des tables de
règles utilisée par le témoin. Les 154 cas complémentaires et le
strict passent. Le lot totalise 87 ports et laisse 1049 fichiers
JavaScript actifs. Poursuivre les corrections de la troisième vague.

Le témoin des panneaux de services React conserve ses trois cas
et son AST exécutable. Les 11 cas des suites services, menu de
jeu et combat sont verts. La référence de lisibilité précédemment
transférée pour la politique d’interaction entre dans le commit.
Le lot compte 88 ports et laisse 1048 fichiers JavaScript actifs.

Le port P08 de `build-ui` est préparé sur
`migration/zero-js-build-ui-261229` depuis `3aac7d63a`. Le script
principal garde son AST après effacement des types. La commande
`npm run build:ui` produit le même texte et les cinq mêmes fichiers.
Les 20 cas Vitest gardent leurs noms et résultats. Le lint indexé,
le format et les projets scripts, UI et qualité passent. La référence
de scripts JavaScript passe de 25 à 24. Aucun fichier gelé n’est
modifié. Le rapport local `branche-build-ui-verifiee.json` porte le
SHA-256 `1ffe48c95930ecc6ef8f063e3329e93699099377fa17d53b29fa97cfcc48021b`.
Le contrôle global des signaux reproduit les 17 écarts de la base
`3aac7d63a`. Les corriger dans le chantier de qualification avant
la publication groupée. La branche P09 utilisée par DeepSeek reste
sur sa révision.

Le contrôle global affiche 17 diagnostics identiques sur `3aac7d63a`
et après le port du build UI. La correction nomme les conditions et
les collections intermédiaires, met en forme quatre suites et ajuste
deux références en baisse. Aucun seuil bloquant ni assertion ne
change. Le contrôle global et TypeScript strict passent. Sous Node 22,
les 65 cas des 12 suites du harnais gardent leurs noms et résultats.
Le répertoire temporaire canonique `/private/tmp` est nécessaire
pour comparer les chemins de la couverture c8 sur le Mac.
Le rapport local `harnais-correction-verifiee.json` porte le SHA-256
`da008edbce04a28cec8ac2827db09d8d8babb6d4aa52f87a1888f1ffcb6be046`.
Intégrer séparément ce commit de préparation une fois la vague et
sa consolidation terminées. Rejouer le contrôle sur le lot final.

La passe mécanique P09 a migré les fixtures `cave-builder-qualification-states`,
`mobile-upgrade-states` et `qualify-town-recruitment-states`. Les
trois appelants suivent les nouveaux chemins. L’AST effacé et les
exports d’exécution sont identiques, y compris les résultats de
`recruitState` aux quantités 0, 1 et 7. Le lint indexé, le format,
TypeScript qualité strict et les contrôles globaux de signaux passent.
Les noms et résultats des 45 cas des cinq suites des registres sont
identiques. Les références G2 et les références de lint des fixtures
suivent les chemins TypeScript sans variation de leurs valeurs.
Le compteur des parcours JavaScript passe de 825 à 822 et le lot isolé
compte 1044 fichiers JavaScript actifs. Aucun fichier gelé n’a changé.
Les preuves locales se trouvent dans `reprise-mecanique-fixtures-parcours`
avec `exports-verifies.json`, SHA-256
`1c40905eeb0d521045723f58f36f9685290664bc514e547276becccea5d13413`,
et `registres-verifies.json`, SHA-256
`a48b5f254990cd0daa3832d0c8482fff6872ebc508429034afed9450022e6c49`.
Les exécutables Chromium et WebKit sont absents de cette copie locale.
Les parcours navigateur seront rejoués dans la qualification du lot exact.

Le port mécanique P08 de `work/browser-tests/screen-capture-process.mjs`
est intégré à la branche de préparation. L’AST exécutable est
identique. Les imports, l’observateur du comparateur, la couverture,
les sources G2 et la référence de lisibilité désignent le chemin
TypeScript. Les 32 cas des trois suites de capture, de partitionnement
et de preuves G2 conservent leurs noms et résultats. Le contrôle
global des signaux, le lint indexé, le format et le strict qualité
passent. Aucun chemin gelé ne change. La branche isolée compte 1043
fichiers JavaScript actifs.
Le rapport local `candidat-screen-capture/tests-verifies.json` porte
le SHA-256 `ac4a56c3cc1dc4dcdc948cbdad90491ea5b166870fe6dc026606c5575039154c`.
Le rejeu groupé P08 vérifie aussi l’observateur et les 16 cas de
partitionnement avant d’intégrer ce port. Dédupliquer le déplacement
si la préparation et le rejeu sont réunis. Rejouer le lot exact
avant publication.

La vague `vague50-lot-troisieme` a rejoué 2 ports et 8 cas à l’identique.
Le lot compte 90 ports et 1046 fichiers JavaScript actifs.
Les reçus GitHub vérifiés vont de `52579468420` à `52594954442`.
Les autres offres restent différées avec leurs diagnostics.
Poursuivre les vagues et qualifier le lot groupé avant publication.

La branche de préparation réunit les ports déjà vérifiés avec la
troisième vague intégrée sur `ae882b619`. L’inventaire combiné
confirme 95 ports depuis le dernier lot publié et 1041 fichiers
JavaScript actifs. Les 79 cas ciblés passent sans saut. Le lint indexé,
le format, le contrôle global des signaux et les projets scripts, UI
et qualité passent. Aucun des 1063 chemins gelés ne change.
Le rapport `candidat-screen-capture/lot-combine-tests.json` porte le
SHA-256 `600cf58ac34ce8525551f7859fbe91252b2aa116a20b322bddf3c41a3297f453`.
La quatrième vague reste en cours sur la branche P09. Le lot
complet attend sa qualification et sa publication.

Le premier groupe de la quatrième vague a proposé le port de
`era-learning-stone.test.mjs`. Les deux cas passent sous Node 22.23.5
sur Linux, sans saut, avec les mêmes résultats. Le compilateur montre
néanmoins que le résultat de JSON.parse est `any`. Le relecteur
applique désormais aux candidats Node dans `tests/*.test.mts` les
mêmes règles d’usage non sûr déjà actives dans les autres projets
TypeScript. Les onze tests du harnais, le lint indexé, le format et
TypeScript strict passent. Le port reste différé sans nouvelle
validation des entrées. Aucun reçu ni fichier soumis ne change.
Le rapport local `revue-premiers-groupes/rejeu-linux-controle-verifie.json`
porte le SHA-256 `39d432a55dc8436fb6973de7ac9ed4f31e1bff933f8b14a260cfb27f5e7ac286`.
Docker Desktop a été arrêté après le rejeu, alors qu’aucun conteneur
n’était actif.


Deux ports P09 de la quatrième vague rejoignent la préparation.
Les trois cas de `era-henchmen-ai-no-actor` et
`era-map-eighth-upgrades` passent après retrait des sources JavaScript,
avec les mêmes noms et le même AST exécutable. Le contrôle ERA résout
les empreintes historiques depuis les transitions déjà enregistrées et
exige encore les empreintes exactes de départ et d’arrivée. La
préparation compte 97 ports et 1039 fichiers JavaScript actifs.

Les deux suites de campagne d’origine passent leurs huit cas sans
saut sur [GitHub Actions 52600283117](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52600283117).
Le workflow Linux dédié ne publie rien. Les deux suites doivent encore
être rejouées sur leurs ports avant intégration.

Les reçus des groupes 3 et 5 sont `52597191662` et `52598932437`.
Les suites de campagne ont trois et cinq cas sur `a1ce89cf4`.
L’archive de preuve GitHub porte le SHA-256
`03f9dddb7ed55f97121575c613cb451131dbabbc216e56a54235cbed62240c90`.
La branche de qualification Linux dédiée est `ci/p09-linux-witness-261229`.
Dédupliquer les deux ports si la vague P09 rejoint la préparation.

Le témoin binaire des calculs Henchmen rejoint ensuite la préparation.
Ses deux cas conservent leurs noms, résultats et AST exécutable après
retrait du JavaScript. Le total est de 98 ports et 1038 fichiers
JavaScript actifs. Dédupliquer ce port si la vague le retient aussi.


Les trois premiers groupes de corrections de la quatrième vague
`52601172397`, `52601904173` et `52602527133` ont livré un port
admissible, `era-mithril-display`. Les deux cas passent après retrait
du JavaScript, avec le même AST et les mêmes noms. La préparation
compte 99 ports et 1037 fichiers JavaScript actifs. Le lanceur de
consolidation sait désormais rejouer les témoins après retrait avec
les mêmes validations Node et Vitest. Dédupliquer ce port lors de
la réunion des branches.


Le harnais infère le type Playwright `Page` pour les fonctions des
parcours navigateur qui utilisent son API. L’essai statique sur
101 scripts actifs compare les mêmes sources et le même AST. Il
réduit les diagnostics de 2514 à 1804 sur les candidats modifiés.
78 scripts s’améliorent, quatre ont plus de diagnostics et aucun
ne passe encore le strict complet. Les 25 cas des trois suites
du harnais passent. Le lot reste à qualifier avant publication.

La quatrième vague a été intégrée sur `e6e33647d`. Les quatre
ports et leurs sept cas ont été vérifiés après retrait du JavaScript.
Les 46 autres fichiers sont différés avec leurs diagnostics.
Les quatre sources TypeScript et leurs empreintes sont identiques
sur les deux branches réunies. La préparation conserve 99 ports
et 1037 fichiers JavaScript actifs. Le premier groupe d’outils P08
démarre après le règlement du dernier reçu `52609683451`.

Le relecteur étend le contrôle des valeurs non sûres à toutes les
offres TypeScript. Les deux offres P08 du groupe `52611434506`
transmettaient du `any` depuis leurs parseurs ou chargeurs. La
préparation reprend la révision vérifiée `5e4372aa5`, avec
99 ports et 1037 fichiers JavaScript actifs. Les preuves de
rejeu sont conservées et les deux offres restent différées.


La préparation auditée compte 90 ports et 1046 fichiers JavaScript
actifs. Neuf suites P09 et deux outils P08 sont différés après
détection de valeurs `any` non vérifiées. Le constructeur de page
garde son port avec la déclaration du module de démarrage, dont le
fichier JavaScript gelé garde les mêmes octets. L’audit des 119
nouveaux fichiers TypeScript et les 19 cas ciblés passent.

Les neuf suites rétablies sont les témoins du compilateur natif de
campagne, de l’expérience finale, des références ERA, du golem et
du tirage de mithril, de la biologie et des points fixes ERA, du
mana du héros et de TUM. Les fichiers d’origine sont identiques à
`de105178`. Les projets scripts et qualité passent en strict et
aucun des 1063 chemins gelés ne change.

La préparation auditée reprend l’historique de la branche précédente
et garde les sources et références du lot vérifié. La prochaine
qualification doit partir de cette révision. La sélection P08 en
cours continue sur sa base scellée et ses résultats seront
revérifiés avant réunion.

Les contrats des fonctions de publication et des témoins ERA
complètent les types de sept suites déjà migrées. Les 16 cas
gardent leurs noms et résultats. Les tests de politique de scripts,
d’accès aux améliorations et de château vérifient explicitement
la présence des valeurs utilisées. Les ressources et modules
gelés gardent leurs octets d’origine. L’audit cumulé voit encore
sept suites du premier lot à corriger avant qualification.

Les sept dernières suites signalées dans le premier lot ont reçu
des contrats de fixtures ou des déclarations précises. Les 15 cas
rejouent à l’identique, avec les fixtures TUM vérifiées. L’audit
cumulé sur 292 fichiers TypeScript ne signale plus d’usage non sûr.
La préparation compte toujours 90 ports et 1046 fichiers
JavaScript actifs. Les 31 cas des deux séries de corrections
des suites publiées gardent leurs noms et résultats.

Cette révision est la base auditée pour les prochaines vagues.
L’historique de préparation P09 reste accessible. Les 292
fichiers TypeScript audités passent le contrôle des valeurs non
sûres. Le groupe P08 déjà envoyé se termine sur sa copie scellée
avant le changement de révision du lanceur P09.

Le contrat de types des profils Archer permet de reprendre
`tests/era-final-experience.test.mts`. Les cinq cas et l’AST
exécutable sont identiques. Le module JavaScript gelé garde
les mêmes octets. L’inventaire passe à 91 ports et 1045
fichiers JavaScript actifs.

La suite du point fixe des dépendances ERA est reprise avec une
déclaration fidèle du calcul de fermeture. Les trois cas et leur
AST exécutable sont identiques. Le module JavaScript gelé garde
les mêmes octets. La préparation compte 92 ports et 1044 fichiers
JavaScript actifs.

La suite du golem de mithril rejoint la préparation grâce au
contrat du compilateur de propriétés de créature. Les deux
cas conservent leurs noms, résultats et AST exécutable. Le
compilateur JavaScript gelé garde les mêmes octets. La
préparation compte 93 ports et 1043 fichiers JavaScript actifs.

L’inférence des variables de tests reconnaît les propriétés d’une
fixture lue par une constante et le déballage direct d’une fixture
nommée. Les 18 cas du préparateur passent, dont les cas de stabilité
de l’AST et de refus d’une fixture réaffectable. Sur 27 suites
mobiles, les diagnostics TypeScript passent de 978 à 321 avec le
même compilateur et les mêmes entrées. Le rapport comparatif local
`/private/tmp/goonk-261229-preuve-inference-fixtures.json` porte le
SHA-256 `bf4613134c074b2cddf3570a183675665ac6f92211ef803f7f750888b2ba9ea6`.
Trois suites ne produisent plus de diagnostic TypeScript. Le lint
bloque encore leurs identifiants historiques trop courts. La passe
complète ne valide donc aucun port des 27 suites. Conserver les
diagnostics pour la prochaine sélection.

L’inférence de `Page` reconnaît les API Playwright de capture,
d’attente et de workers. Sur 101 parcours, 30 reçoivent une
annotation supplémentaire et les diagnostics passent de 2245 à
2204. Deux suites WoG révèlent cinq diagnostics supplémentaires
après typage. Le préparateur filtre les suggestions dont les
diagnostics ne diminuent pas. Les 26 cas des deux suites du
préparateur passent. Le rapport comparatif local porte le SHA-256
`dcf512eaff5dce4137a2ec84ac6631a3514b88f5ff9e9f8034473cf526ba9d84`.

Le projet qualité prend en compte les prototypes TypeScript et
résout leurs imports `/web/ui/` vers les sources TypeScript
compilées sous la même URL. Le projet qualité strict passe.
La passe mécanique des 11 prototypes JavaScript actifs passe de
353 à 350 diagnostics. Aucun candidat ne passe les portes
actuelles. Les premiers blocages restants sont les valeurs
optionnelles, les lectures JSON et un fichier d’inventaire au-delà
de la taille maximale. Les 93 ports validés restent inchangés.

Le [précontrôle public](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52628160459)
du lot de 93 ports a détecté un type Vitest inféré avec un chemin
absolu local dans la fixture de la matrice. La fixture utilise
désormais le type exporté par Vitest. Le préparateur refuse les
annotations inférées avec un chemin local. Le strict et les 14
cas ciblés passent. Rejouer le précontrôle sur le correctif avant
la qualification et la publication.

Les shards publics ont aussi détecté un fichier manquant dans les
copies utilisées par les tests du lint et des délais dépassés dans
les tests du compilateur TypeScript. Les copies incluent désormais
le normaliseur d’AST. Les shards limitent Vitest à deux processus
pour réduire la contention. Les 18 cas ciblés passent sous Node 22.

Le deuxième précontrôle a détecté deux transitions oubliées dans
les témoins historiques. La vérification du manifeste reconnaît
exactement la nouvelle entrée du build UI. La preuve ERA applique
la revalidation historique du témoin des mercenaires avant les
empreintes de son port TypeScript. Le témoin du hook UI copie son
normaliseur d’AST. Les huit cas Node ciblés passent sans saut, et la
liaison historique du témoin des mercenaires est vérifiée
directement sous Node 22.

Le shard 3 a encore dépassé le délai du témoin Playwright après
réduction de la concurrence. Ce témoin vérifie les deux programmes
dans la même compilation. Les six cas ciblés Playwright et import
de types passent en 6,64 s sous Node 22. Le délai et les assertions
de rejet restent les mêmes.

Le rejeu public des suites a isolé un dernier lien manquant pour
la preuve native des armées hors carte. Le registre de transitions
garde les anciennes empreintes du build UI et vérifie les trois
fichiers qui le remplacent. Les huit cas des suites natives
concernées passent sous Node 22, sans saut.

Le dernier rejeu public a exécuté 1036 cas Node, avec zéro échec
et 55 cas ignorés par la sélection existante. Il a ensuite
révélé que le vérificateur de commentaires utilisait le mode
TypeScript applicatif pour les déclarations `.d.mts`. Le parser
utilise le mode ambiant pour ces fichiers. Le contrôle passe sur
la base publiée avec les mêmes 908 commentaires. Ses quatre cas
passent, dont le témoin d’une déclaration commentée.

Le shard 4 a dépassé le délai sur quatre témoins du préparateur.
Les huit cas partagent désormais une compilation groupée avec
des fichiers d’entrée distincts et les mêmes vérifications.
Les huit cas passent en 4,18 s sous Node 22. Le projet qualité
strict passe.

Le rejeu Node garde ses 981 réussites et ses 55 cas ignorés par
la sélection existante. Le contrôle des commentaires passe aussi.
Deux expressions du préparateur sont clarifiées pour satisfaire
le contrôle de lisibilité. Le projet qualité, la référence des
commentaires et la vérification des signaux du navigateur passent
localement.

Le rejeu public des suites est vert sur `bf48ba545`
([52634255037](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52634255037)).
Le rejeu de couverture précédent a dépassé les délais existants
dans trois suites utilisant le compilateur TypeScript. Le prochain
précontrôle répartit les fichiers sur huit shards et limite chaque
machine à un processus Vitest. Le regroupement des rapports vérifie
les mêmes fichiers et les mêmes seuils. Qualifier les 93 ports
après succès du précontrôle complet sur la révision exacte.

Le précontrôle [52635678695](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52635678695)
a révélé deux tests de contrat qui attendaient encore quatre shards
et une compilation de fixtures trop longue sous couverture. Les
contrats vérifient désormais les huit shards. Les fixtures simples
et Playwright se compilent dans deux projets distincts, à options
strictes et sans les types globaux Node inutilisés par ces entrées.
Le port réel de `Page` est toujours vérifié par le compilateur.
Les 24 cas ciblés passent sous Node 22. Rejouer le précontrôle complet
sur le correctif avant de qualifier et publier les 93 ports.

Les suites du précontrôle `95e672c9b` et sept shards de couverture
passent. Le shard 7 a encore dépassé les 20 secondes sur les deux
ensembles de sondes du préparateur. Le préparateur calcule maintenant
les diagnostics finaux sur les fichiers candidats qu’il compare, au
lieu de redemander les diagnostics du projet entier pour ce calcul.
Le contrôle strict complet garde son périmètre. Les huit cas passent
sous collecte de couverture locale. Les deux compilations durent
5,13 et 5,36 s, contre 8,67 et 9,00 s avant ce correctif. Rejouer le
précontrôle public exact avant toute qualification.

Les huit shards et les suites du précontrôle
[52638288269](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52638288269)
passent. Le rapprochement refuse trois modules sans mesure complète.
Le [contrat natif public](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52640122697)
du comparateur a produit le reçu authentifié `18195531299`
correspondant au module actuel, avec 100 % aux quatre mesures.
Les 24 cas de l’espace de travail visuel passent, avec 100 % aux
quatre mesures après ajout du témoin de l’archive TypeScript.
Les nouvelles entrées G0 décrivent les 15 fichiers utilisés par le
build ou les contrôles du lot et marquent les deux prédécesseurs
historiques comme retirés. Le rapprochement local du registre est vert.

Les 20 cas d’inférence des affectations passent sous Node 22.
Les deux nouveaux cas vérifient le refus des affectations sans
fabrique exploitable et des annotations incompatibles avec leurs
cibles. Le module atteint 100 % aux quatre mesures. Le projet
qualité strict passe. Rejouer le précontrôle public sur l’arbre
exact avec cette couverture, le nouveau reçu natif et G0 réconcilié.

Les [suites publiques de `f4c77aefa`](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52640870454)
conservent leurs 981 réussites Node et 55 sauts existants. Le
lint de structure a détecté trois lignes vides manquantes dans
le témoin de l’archive. Le shard 6 a dépassé le délai dans le
premier cas du lint virtuel. Les espacements sont corrigés et
les trois sondes du cas utilisent le même projet TypeScript, avec
les mêmes assertions. Le cas dure 1,86 s sous couverture locale.
Les 27 cas ciblés et le contrôle des signaux du navigateur passent.
Rejouer les contrôles publics sur le correctif avant qualification.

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

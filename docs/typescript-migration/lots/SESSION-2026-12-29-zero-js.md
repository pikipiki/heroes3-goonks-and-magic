# Reprise de la migration le 29 décembre 2026

Base `08b83da7`, vérifiée par Pages `52418512363` et Safari `52421150808`.
Relais précédent `86d468bd`. La décision courante réintègre au périmètre le
worker Pages maintenu par le projet et reprend le port mobile par morceaux.
Le brouillon à 137 erreurs est préservé dans `/private/tmp/goonk-261228-mobile`.
La décision la plus récente lève les plafonds de dépenses et d’envois.
Le registre compte les envois, huit à la fois, et deux corrections par fichier.
Le seuil courant de reprise est de dix réussites sur 20.
Si DeepSeek ne répond plus ou si le solde est vide, poursuivre directement.
La publication du serveur du relais requiert un accord distinct.

## 31 décembre 2026 — les 224 conversions et OPFS sont en ligne

Après les 150 conversions et OPFS sur e454b4a2f, les 74 conversions de
635623bd9 sont publiées sur `cf1e92fee117b9d08b99afccf33abd0d1b29ce32`.
Précontrôle 52972696108 et qualification 52974524690 réussis sur
`2a67219be3c4f8559a55863d23330736e037c896`. Les sept mesures manquantes ont été
complétées sous Vitest, avec 76 tests et les 504 branches couvertes.
Tâche 164020874900, archive 18332913932 et rapports authentifiés à 100 %,
1 255 entrées et 1 248 chemins distincts. Pages 52978348220 vert, archive
18334533939 vérifiée. Le paquet identique a fait réutiliser 52963502922 par
52981807933. L’essai iPhone Safari en direct 52981942776 passe également.
Aucun changement des 1 063 preuves gelées. P04–P07 terminées sur 35/35.
Reste G0 sur main après publication, 526 JS actifs dont 36 sources,
61 outils, 419 tests et 10 prototypes.

Repartir de cf1e92fee. Typer les contrats les plus partagés avant un pilote
DeepSeek de 20 dépendants, seuil 10/20. Aucun renvoi du groupe helpers 07.
Conserver uniquement l’autorisation des références de couverture dans
pages.yml, sans changement des contrôles. Proposition distincte PR 258
ouverte. Aucun travail 3D et aucun déploiement du serveur Node.

## 31 décembre 2026 — première publication verte, intégration des 74

Les 150 conversions et OPFS sont publiés sur `e454b4a2f`.
Pages `52960294020` et C++ `52960293879` sont verts. L’essai réel
du jeu en Safari sur simulateur iPhone `52963502922` a réussi.
La preuve `18331065060` lie l’essai au SHA publié et à cette exécution Pages.

La fusion de `635623bd9` sur ce main conserve les deux historiques.
Les cinq fichiers JSON communs ont été comparés clé par clé. Les 74
renommages sont vérifiés et les six modules applicatifs émettent le
même JavaScript. Inventaire valide, 526 JS actifs restants, aucun gelé
modifié. Lancer le précontrôle et la qualification sur le commit de
fusion, vérifier la couverture puis publier et contrôler Pages et Safari.
Aucune reprise de DeepSeek avant les modules partagés et le pilote prévu.

## 31 décembre 2026 — première publication, preuves de couverture

Précontrôle `52955119044` et qualification `52956534983` réussis sur
`cfbc83ab7a86ad3d419eab4b525fb6a3a8bcdf57`. La tâche `163961727283`
a produit l’archive `18325659357`. Provenance, SHA de qualification,
empreintes de l’archive et des deux rapports et périmètre revérifiés.
Les quatre mesures atteignent 100 % sur 1 255 entrées et 1 248 chemins
distincts. Seules les références de couverture Pages et ces deux fiches
changent depuis la qualification. Vérifier Pages et Safari avant le lot 74.

Helpers 07 terminé sans correction. Les 20 réponses sont enregistrées,
aucune présélection. Six écarts exécutables, quatre blocages, trois refus
ESLint et sept refus TypeScript. Aucun envoi en attente du pilote local.

## 31 décembre 2026 — ordre de publication et autorisation Pages

Le propriétaire autorise dans `.github/workflows/pages.yml` uniquement
les références de couverture vérifiées après qualification du code exact
(exécution, commit, tâche, archive, empreintes et nombre de modules).
Conserver chaque contrôle, tous les seuils et les autres workflows.
Proposer la recherche automatique dans une PR séparée, sans la déployer.

1. Intégration de `3f782cffc` sur `9da33614f` avec le correctif OPFS
   de `03c3d3b81`. Inventaire fusionné clé par clé. Les 150 renommages
   sont vérifiés. Il reste 600 JS actifs, les 1 063 gelés sont intacts.
   Les 908 commentaires existants sont conservés. Le moteur 0.4.340
   reprend 0.4.339 avec le seul ajout des 121 octets OPFS dans le client
   et le worker qualifié. Les huit autres fichiers sont identiques, dont
   le WebAssembly de la bataille large. Les anciennes archives restent
   contrôlées. Lancer précontrôle et qualification sur le même SHA, puis
   renseigner les preuves, publier et contrôler Pages et Safari.
2. Les 74 conversions de `635623bd9` restent sur la branche
   `migration/p08-p09-apres-qualification-150-261231` pour le deuxième
   cycle complet. Aucune nouvelle conversion entre les deux publications.
3. Helpers 07 était déjà lancé (`52952675699`). Attendre et conserver
   ses résultats sans correction ni nouvel envoi. Après les publications,
   typer les modules partagés et tester 20 fichiers qui en dépendent.
   Continuer à partir de 10 réussites sur 20 seulement. Le registre
   partagé et les travaux 3D restent intacts. Aucun déploiement du
   serveur Node.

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

## Clôture de la sixième vague P09

Sept suites et 43 cas sont validés au rejeu avec le report de style.
Le port du témoin Sulfide est le dernier résultat accepté.
Le regroupement `migration/zero-js-prochain-sur-publication-261230`
pointe sur `d56f3fb66` depuis `ea4532190`. Les 19 renommages
conservent leur AST, aucun fichier gelé n’a changé, et les 21 cas
ciblés, le strict, les références et G0 passent. La branche prépare
1024 fichiers JavaScript actifs. Le
[premier groupe de la septième vague](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52655053064)
est lancé après reçu de réconciliation.

## Arrêt du premier tour de corrections de la vague 7

La [préparation `19987689e`](https://github.com/pikipiki/heroes3-goonks-and-magic/tree/19987689e)
regroupe 47 ports vérifiés depuis le lot publié `ea4532190`.
Elle compte 996 fichiers JavaScript actifs. Le contrôle strict, le
registre du périmètre et les AST des 47 conversions passent. Le
rejeu groupé de 28 fichiers de test a exécuté 104 cas verts. Le
parcours OPFS Chromium et WebKit garde les mêmes résultats. Les
fichiers natifs générés restent identiques octet pour octet.

Le [reçu 52659517025](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52659517025)
authentifie les 32 demandes. Huit reprises sont refusées après
réservation. Le contrôle local des 24 autres résultats accepte
le témoin mémoire du paquet d’assets avec son cas inchangé.
La vague 7 totalise cinq ports et 23 cas identiques. Quatorze
corrections prévues et les vagues 8 à 10 restent en attente.
Le registre conserve son historique. Les 44 suites de la réserve
suivante ont 259 cas de référence verts. Continuer les ports
locaux et regrouper 150 à 200 ports avant la qualification.
`main` reste publié sur `ea4532190` avec 1043 fichiers actifs.

## Reprise DeepSeek sur une sélection distincte

Le [reçu 52659517025](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52659517025)
est authentifié avec zéro réservation en cours. Les demandes écartées
de la vague 7 restent en attente. La
[vague 8](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52664955486)
utilise le lanceur normal et les mêmes contrôles pour 50 fichiers
distincts des sélections 1 à 7 et 10. Les sources sont identiques
au commit scellé et absentes du périmètre gelé. Les vagues 9 et 10
attendent les reçus de la vague précédente.

La [préparation `3c949f1ab`](https://github.com/pikipiki/heroes3-goonks-and-magic/tree/3c949f1ab)
regroupe 54 conversions et 989 fichiers JavaScript actifs.
Les fixtures réseau et de reprise conservent 340 cas verts.
Le même diagnostic jsdom préexistant apparaît avant et après
sur le rejeu réseau. Le compilateur strict, le périmètre et les
54 AST passent. `main` est toujours sur `ea4532190`. Continuer
les ports locaux avant la qualification du lot complet.

## Clôture de la vague 8 et pilote ciblé

La [préparation `d80477a9b`](https://github.com/pikipiki/heroes3-goonks-and-magic/tree/d80477a9b)
regroupe 65 ports et 978 fichiers JavaScript actifs. Les derniers
ports couvrent les comparateurs, les règles de lint et les fixtures
natives ou navigateur. Le code effacé, le compilateur strict, le
périmètre et les rejeux ciblés ont été vérifiés. `main` reste à
1043 fichiers actifs sur `ea4532190`.

La vague 8 valide 1 suite et 3 cas sur 50 fichiers après authentification
des quatre reçus. La suite était déjà portée dans la préparation.
Les deux groupes de corrections n’ajoutent aucun port. Les 49 refus
combinent des valeurs optionnelles ou indexées (40), des signatures
incomplètes ou incompatibles (38) et des doubles partiels (16).
Les autres motifs sont la parité ou le format (10), les données
non validées ou le typage implicite (6), la taille (3), une réponse
incomplète (1) et une promesse non attendue (1). Un fichier peut
relever de plusieurs motifs. Les vagues 9 et 10 restent suspendues.

Le délai est passé à 40 minutes à la fin de l’envoi 52671957244.
Le [pilote 52673686743](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52673686743)
passe une demande recalibrée sur dix suites non soumises dans les
archives examinées. Sa référence compte 58 cas réussis. Le registre
et les contrôles conservent leurs règles. Rejouer le reçu et publier
le résultat du pilote avant toute reprise de grosse vague.

Le pilote a terminé. Son reçu est authentifié et contient dix réponses.
Six réponses déclarent un blocage de contrat, de valeur optionnelle ou
de double de navigateur, et une atteint la limite de génération. Deux
propositions échouent au typage strict, dont une aussi au lint, et la
dernière échoue au lint. Le résultat est de 0 port accepté sur 10.
La limite de 40 minutes est vérifiée sur le workflow réellement lancé.
Les grosses vagues restent suspendues. Poursuivre localement les
contrats qui débloquent plusieurs tests. La préparation reste à
65 ports et `main` à 1043 fichiers JavaScript actifs.

## Reprise après le pilote de gardes

La préparation publique `06c12150b3dfef08b7ffc545deb50130fb833be1` intègre 108 conversions. Pages reste sur `ea4532190`. La prochaine qualification s’engage après regroupement d’environ 150 à 200 ports. Les preuves locales des gardes, des stories et de la couverture du script P08 sont recensées dans le relais de la branche de préparation.

Le [pilote recalibré](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52694418330) traite 20 sources distinctes. Le seuil de reprise des vagues est de dix. Lire d’abord le [registre de la préparation](https://github.com/pikipiki/heroes3-goonks-and-magic/blob/migration/zero-js-prochain-sur-publication-261230/MIGRATION_TYPESCRIPT.md).

## Relais des 128 conversions

Le commit public `1e09c13805eaf3ace973e646ce4a6b0a78f3a4ce` inclut les huit ports DeepSeek rejoués,
les trois reprises locales postérieures et leurs preuves. Le dernier
pilote terminé reste à 8 sur 20. Le suivant 52702230855 est en cours
et reprend les vagues à 10 sur 20. Suivre le registre de la branche
de préparation et attendre le regroupement prévu avant qualification.
Le brouillon du serveur de catalogue reste préservé en local.

## Relais des 143 conversions

La branche de préparation est confirmée à `f76a5103abfcf5b6ea482e2d77beaa0a570e8a90`, avec 900 JavaScript
actifs. Son contrôle TypeScript et son lint complet passent. Le
contrôle des commentaires garde les 908 empreintes depuis
`ea4532190`. La matrice des parcours et les assertions Node ont
aussi été rejouées. La première correction du troisième pilote
est en cours sur 52706007708. Attendre le rapprochement et
rejouer les résultats prouvés avant de regrouper la qualification.

## Relais du lot de 145 conversions

Le premier précontrôle 52709451295 a signalé un dépassement de délai
sur le test des types Playwright et une installation annulée au délai
du runner. Le correctif `55d03599b` partage le diagnostic initial des
deux variantes du test. Le rejeu conserve 6 cas et 13 assertions.
Le nouveau précontrôle 52710789212 est en cours. Les preuves exactes
pour la qualification, Pages et Safari restent à recueillir.

Le troisième pilote atteint quatre ports. Deux conversions de plus
sont préparées avec 13 cas et 57 assertions identiques. La dernière
correction 52709662428 est en cours. Le lanceur de reprise navigateur
reste en brouillon dans `/private/tmp/goonk-261230-p09-apres-pilote`.
La commande TypeScript conserve 19 cas et 60 assertions, mais le
fusionneur natif ne traite que les sources `.mjs`. Il faut valider
les offsets V8 TypeScript avant de produire le nouveau reçu Linux.

## Relais du candidat de 147 conversions

Le candidat `05601760d8f93d05f1bf5043360488687bf1a628` laisse 896 fichiers
JavaScript actifs. Main reste sur `ea4532190`, avec 1 043 fichiers actifs.
Les quatre ports dont les dépendants attendent une mesure native
restent conservés au commit `55d03599b`. Six suites éprouvées rejoignent
le regroupement. Le précontrôle 52713434330 porte sur le candidat exact.
Après sa réussite, qualifier ce commit, puis vérifier Pages et Safari.

Le troisième pilote termine à 7 sur 20. Le suivant 52713665775
porte sur 20 nouveaux fichiers, 103 tests et 2 587 assertions. Ses
exemples conservent les expressions d’assertion et ciblent les
gardes nulles et les signatures de doubles. Le seuil des vagues
reste dix. Le lanceur navigateur est mesuré par 52714028800
après le rejeu de ses 19 tests et 60 assertions.

## Clôture de la publication des 147 conversions

[Qualification 52714697539](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52714697539)
verte sur `05601760d8f93d05f1bf5043360488687bf1a628`. Le lot est
publié sur `379183283868cfe86f2a891bfd407e97e08e3210`.
[Pages 52719158952](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52719158952)
est vert, déploiement `8955248808`. Les cinq fichiers publics concordent
avec les empreintes de l’artefact `18226823691`. L’empreinte intégrale
du paquet est `3524dada2f4bf63f0ae31fdd91690140a6017ea3ba1f5df414e923bedbf18efa`.

[Safari 52723888914](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52723888914)
réutilise le reçu `18127775339` de `52477415632`.
Le paquet et le pilote du reçu et de la publication concordent.
Il reste 896 JavaScript actifs sur `main`. Aucun des 1 063 fichiers
gelés ne figure dans les changements du lot.

Le quatrième pilote de 20 fichiers garde 103 cas et 2 587 assertions
de référence. Le reçu `52713665775` est authentifié. Le rejeu conclut
à zéro port accepté. La correction `52718344125` s’arrête sur
des réservations ouvertes après rapprochement. Poursuivre localement.

La branche `migration/p08-p09-apres-147-261230` à `55d7dfc97`
compte onze ports et 885 JavaScript actifs. Les 154 tests ciblés
passent. Quatre parcours OPFS gardent les 68 appels aux assertions
dans Chromium, dont six dans les fichiers convertis.
Les deux mesures Prettier exactes sont authentifiées par
`52720088338`, artefact `18228720415`. Prochaine action, terminer
le groupe de parcours de stockage et poursuivre P08/P09.

## Préparation du groupe après les 147 conversions publiées

La branche `migration/p08-p09-apres-147-261230` est poussée à
`588f41a92`. Elle contient 50 ports et compte 846 fichiers
JavaScript actifs. Les 75 importeurs du double de l’environnement
mobile passent avec 272 cas et 1 710 assertions dans 77 suites.
Les tests de carte et d’amélioration de troupes gardent 8 cas et
49 assertions. Le double du menu de construction conserve son
code exécutable après effacement des types. Ses neuf suites
gardent 48 cas et 301 assertions.

Reprendre les suites du menu de construction sur la branche de
préparation. La CLI ERA reste différée après des écarts de lint.
La qualification complète attend le regroupement du lot. La base
en ligne et vérifiée reste `379183283`, avec 896 fichiers actifs.

Les 1 063 fichiers gelés restent intacts. Le compteur Vitest remet
le compte global à zéro avant chaque cas. La correction DeepSeek
demeure suspendue au rapprochement du registre. C01 à C04 et P10
attendent la fin des migrations P08/P09.

## 30 décembre — Précontrôle du quatrième lot P08 et P09

Le candidat `431f760beea0db98896f5ffeca2a5dd454dce6b6` est poussé
sur `migration/p08-p09-apres-147-261230` et `preflight/p08-p09-149-261230`.
149 conversions depuis `379183283`, 747 fichiers actifs restants.
Les douze dernières suites gardent 77 cas et 275 assertions. Le
strict, le lint, les contrôles de style, les inventaires et la
comparaison des 1 063 fichiers gelés passent. Suivre 52791675729,
qualifier ce même SHA après succès, puis vérifier les preuves,
Pages et Safari. La publication de référence reste `379183283`.

Les deux premiers groupes de 20 fichiers distincts ont validé
trois puis un fichier. Le troisième a donné zéro au premier passage.
Suivre la correction 52789410646. Reprendre le double de lecture
de temporary-assets-prefetch lors du prochain lot.

### Candidat corrigé de 148 conversions

Suivre 52793374385 sur `4422a276c95fa5db06259f0bf06c78b18ef203fd`.
Ce candidat remplace `431f760be` et `8bde07657`. La liaison source127
est rétablie avec les fichiers publiés de SplitButton et son test.
Le contrôle des signatures, les registres G2 et les parcours suivent
les fichiers actuels. Les 20 tests ciblés passent. Le lot laisse 748
JavaScript actifs. Attendre la qualification du SHA exact et ses preuves
avant Pages et Safari. Le grimoire est préparé pour le lot suivant.

### Précontrôle du candidat de 146 conversions

Suivre 52795812271 sur `2288a2e4ac871ddc04f4db1823578c0b3738bdd6`.
Le rapprochement de couverture de 52793374385 a refusé huit outils.
Les ports visual-changes et anonymous-coverage sont conservés dans
`4422a276c` pour une mesure des consommateurs modifiés. Le test
anonymous-coverage reste typé. Les 27 tests ciblés, le strict et les
146 renommages passent localement. Attendre la qualification du même
SHA, puis les preuves, Pages et Safari.

Trois suites sont préparées séparément sur le Mac dans
`/private/tmp/goonk-261230-apres-148` sur la nouvelle base de 146 ports.
Les 28 scénarios du grimoire et de l’échange conservent 112 assertions.
Les trois cas de délais de connexion conservent 20 assertions.
La 3D est confiée à Claude sur une autre branche.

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

La branche de préparation est rattachée à `06f8b169a` dans `87afefad5`.
Le dernier essai du troisième groupe n’ajoute aucun fichier.
Reprendre le groupe de 20 suivant après dédoublonnage des résultats.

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
La préparation est poussée sur `c75fcf44d`.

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
La préparation est poussée sur `7d8b55de8`.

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
La préparation est poussée sur `45ba1a9c4`.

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
Les conversions sont poussées sur `c5a9f55b1` et `b792d9291`.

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
La préparation est poussée sur `1854f1579`.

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
La préparation est poussée sur `4312b8f16`. La boucle locale sélectionne
les tests sur cette branche et prépare des brouillons contrôlés avant envoi.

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

Les huit dernières conversions sont sur la branche de préparation aux commits
`eafb6cbf2`, `e0ed28677` et `968bac890`. Ce dernier est la base
de reprise vérifiée. Le pilote local relit le registre toutes les 60 secondes
pendant 80 minutes maximum. Après expiration depuis plus d’une heure,
conserver la clôture autorisée au coût complet. Si le pilote indique une
réservation au bout de 80 minutes, signaler son identifiant et l’arrêt.
Ne toucher ni aux branches ni aux envois 3D.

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
La préparation est enregistrée au commit `5d4b40e92`.

## Groupe 7 et préparation de 85 conversions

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

Le groupe 7 conserve 3 suites sur 20 et 14 tests à intégrer.
Le groupe 8 a démarré avec 52845851933. Ne pas renvoyer les lots.
Les trois passages 52835126644, 52838963736 et 52842715819 ont
ajouté respectivement 1, 0 et 2 suites. Il reste 10 blocages déclarés,
6 écarts de structure et 1 refus TypeScript. Le groupe 8 part de
125 tests et 896 assertions. Recalculer la sélection après ce groupe
en vérifiant notamment town-views et les empreintes des fichiers restants.
La qualification, Pages et Safari du lot en préparation restent à faire.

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

Reprendre au commit `d8ce8e478` de la branche de préparation.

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

Reprendre au commit `b43ff3291` de la branche de préparation.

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
que les références de couverture ne seront pas actualisées. Actualiser les références Pages après qualification.
DeepSeek Node 01 a enregistré les vingt offres de `52867967152`, aucune
acceptée au premier passage. La première correction est `52871640573`.
Ne pas renvoyer ces offres. Le pilote gère les deux corrections autorisées.

Reprendre au commit `6b2690585` de la branche de préparation.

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
La référence de couverture Pages reste bloquée sur 65ce4d58a. Limiter Pages aux références de couverture. DeepSeek Node 01 a accepté zéro offre après la première
correction 52871640573. Dernière correction 52874760703 en cours. Lire ses
reçus avant toute reprise, ne rien renvoyer.

Reprendre au commit `aa9afefd8` de la branche de préparation.

### 31 décembre 2026 — P08 et P09, couverture des comparateurs et fin du lot Node 01

La qualification OPFS 52874274741 est verte à la deuxième tentative
sur 03c3d3b814f8986b18ccfd9ce2617795b7a6fb01. Installation-1 et
regroupement réussis sans modification. La publication et Safari restent
à faire. Pages vérifie les sources par rapport à 65ce4d58a. La publication requiert la preuve du code qualifié.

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

Reprendre au commit `091796f82` de la branche de préparation.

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

Reprendre au commit `8c080730a` de la branche de préparation.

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

Reprendre au commit `f8a4b34b2` de la branche de préparation.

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

Reprendre au commit `d81941e84` de la branche de préparation.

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
OPFS reste suspendue. Préserver la 3D.

Reprendre au commit `53d99ba25` de la branche de préparation.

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

Reprendre au commit `fa4f8fa26` de la branche de préparation.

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

Reprendre au commit `1fcff92aa` de la branche de préparation.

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

Le lot d’intégration c2f402e8b part de 30c252018 et conserve les
140 changements d’inventaire de main. Les 959 tests de 167 suites passent
après build:ui. Les compilations strictes, le lint et les contrôles de style
passent. Le précontrôle public 52893427048 est en cours. Un pilote
local attend son succès pour pousser ce SHA sur qualify/p08-p09-150-261231.
Vérifier cette branche avant toute relance.

La qualification OPFS 52874274741 est verte sur 03c3d3b81 après
rejeu des seules tâches en échec. La couverture Pages sur 30c252018
impose cfa21f05d et le rapport 52883435612. Les sources diffèrent.
Ne pas publier ce lot sur main tant que
la preuve reste incompatible. Laisser la 3D à Claude.

DeepSeek Node 01 a fini avec zéro sur vingt, envois 52867967152,
52871640573 et 52874760703 enregistrés. Pour navigateur 01,
quatre sur vingt ont passé la présélection et un est intégré.
Les deux corrections sont épuisées pour les refus. Suivre navigateur
02, envoi 52890957582. Le groupe 03 attend le résultat du 02.
Ne renvoyer aucun lot. Le pilote attend au plus 80 minutes avec
relecture du registre chaque minute.

Reprendre au commit `0ea420c5c` de la branche de préparation.

## Qualification des 150 conversions du 31 décembre

## Lot suivant du 31 décembre — 16 conversions enregistrées

Le commit `faddacb444a24412ec0233ed3cf9ce4c233162e9` est poussé sur
`migration/p08-p09-apres-qualification-150-261231`, après la qualification
des 150 conversions de `3f782cffc`. Les neuf conversions mentionnées
dans la préparation précédente sont incluses une seule fois.
Les 16 paires contrôlées laissent 584 fichiers actifs, soit 37 sources,
68 outils, 468 tests et 11 prototypes. Les 1 063 preuves gelées restent
intactes. Les 27 suites ciblées passent avec 276 tests. Les huit suites
Vitest converties conservent 39 cas et 215 assertions, les six suites
Node 14 cas et 1 658 assertions. Le parcours des sélecteurs du salon
conserve 1 792 assertions. L’outil de fusion de couverture garde son
code exécutable. Les deux fichiers du jeu touchés donnent un JavaScript
identique. Les contrôles stricts, le format, le lint et le transfert de
style sont verts. Les références du test de géométrie tactile dans les
parcours ont été corrigées. Le contrôle des clés couvre aussi le décalage
d’un octet de contrôle des campagnes H3C, avec les quatre mesures à 100 %.

Poursuivre depuis ce commit. Les 16 conversions doivent encore rejoindre
une qualification groupée avant publication et Safari. Les limites de
taille bloquent les tests des règles de qualification, des rapports ERA
et de la construction du site. Conserver les essais séparément. Pages
reste soumis à la contrainte de référence de couverture décrite plus bas.
Ne pas modifier le registre. Ne pas déployer le relais Node.
La 3D reste indépendante.

DeepSeek navigateur 02 est clos. Le classement 52906554381 a réussi
après une heure d’expiration. Le pilote a observé le registre libre
et enregistré 1 fichier retenu sur 20, déjà inclus dans ce lot.
Les 19 autres sont différés sans renvoi. Navigateur 03 est parti
automatiquement à 06 h 17, exécution 52907460664 en cours. Les 20
sources sont identiques sur le lot préparé. Les références JavaScript
des dialogues, sélecteurs, rotation et deux ponts OPFS passent. Avant
intégration, comparer les rejouages sur le même environnement, avec
les mêmes compteurs, et contrôler le TypeScript sur le lot courant.

Le suivi local du groupe 03 est dans `/private/tmp/goonk-browser03-omUrUX`.
Les références sont dans `/private/tmp/goonk-browser03-ref-z64SW7`
et `/private/tmp/goonk-browser03-storage-Cew1z7`. Vérifier les reçus de chaque
essai et le registre avant toute reprise. Aucun renvoi automatique
d’un envoi déjà parti. Après P08 et P09, réconcilier la préparation
des commentaires `69791f963` sur les chemins définitifs puis fermer P10.

Le 31 décembre, la branche `migration/p08-p09-integration-150b-261231`
est qualifiée sur `3f782cffc79e6d5f56428dc099a7b87e2908bf46`, base
`d755846e1`. Elle remplace la tentative `c2f402e8b`. La clé de référence
des commentaires et le chemin de la fixture Vitest ont été corrigés.
Le [précontrôle 52895049274](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52895049274)
et la [qualification 52896914340](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52896914340)
sont verts au deuxième passage sur le même commit. Le précontrôle avait
dépassé sept minutes. Le combat partagé WebKit a d’abord attendu le bouton
de ciblage, puis a réussi trois fois localement et sur GitHub avec
la consolidation des parcours. Les 959 tests ciblés de 167 suites passent.
Les 150 conversions laissent 600 fichiers actifs et 1 063 preuves gelées.

La tâche reconcile 163774185248 fournit l’archive 18301423023. Son SHA-256
est `fa7267aa34782ee851850396292c1e9730c8dc876e7eea95fbc0f40d15f106be`.
Le SHA-256 de coverage-final.json est
`c33d4c7365ef9a427dd9a95b7681b5c80b24960dd5ce872f88c81ea1f335d0f7`
et celui de coverage-summary.json est
`b9ac9c2170e44533fa46e4128be8313f05ac7adff0ca6d3ef4590b57d13cfbfa`.
Le SHA de qualification et l’archive ont été vérifiés. Pour la lecture
locale seule, une copie du résumé remplace le préfixe absolu Linux par
le chemin du checkout. Les deux contrôles verify-coverage et scope-reconcile
passent. Les 1 193 entrées correspondent à 1 186 chemins distincts,
avec 100 % des lignes, instructions, branches et fonctions.

Aucune publication de ce lot ni essai Safari de production. Sur main
`d755846e1`, pages.yml impose toujours `be1166b5c` et 52890959507.
L’inventaire et les sources diffèrent. Limiter Pages aux références de couverture.
Le correctif OPFS séparé `03c3d3b81` est également qualifié (52874274741)
et attend une preuve Pages compatible. Ne pas déployer le relais Node.

Dans /private/tmp/goonk-261231-post-150, neuf conversions locales laissent
591 fichiers actifs. Les 3 suites Vitest conservent 12 cas et 75 assertions,
les 4 suites Node 6 cas et 1 601 assertions. S’ajoutent anonymous-coverage
et lobby-picker-layout (1 792 assertions). Reporter ce travail sur le
commit qualifié en préservant la correction de node-fixture-guards.
Six brouillons de scénarios WoG sont différés pour les commandes numériques
et la longueur de fonction. Le cas de dégâts du compagnon échoue déjà en JS
(56 contre 49). Les brouillons de butin restent hors décompte pour typage
ou lisibilité. Conserver les preuves locales et les assertions.

DeepSeek Node 01 a fini à 0/20 et navigateur 01 à 1/20 intégré.
Navigateur 02 a donné 1/20 après 52890957582 et 52893918609.
La seconde correction 52896951783 a échoué pendant la réconciliation.
Sur 19 demandes, 7 réponses enregistrées, une réservation sans reçu et
11 non démarrées. Aucun renvoi de ce groupe. Le pilote attend au plus
80 minutes et vérifie chaque minute. Clôture au coût maximal uniquement
après une heure d’expiration. Le groupe navigateur 03 attend la libération
et le bilan du groupe 02. Ne toucher ni aux envois 3D ni au registre.

## 31 décembre 2026 à 12 h 09 — reprise Claude, point des 10 %

Codex a consigné la mesure dans la fiche locale de reprise.
Actualiser cette fiche à 5 %, 3 %, 2 % et 1 % si ces seuils sont observés.
À 5 %, figer le code. À partir de 3 %, ne faire que préserver le relais
et les éventuels résultats tardifs. Si plusieurs seuils passent entre deux
lectures, consigner la dernière mesure réelle. Ne pas attendre la coupure.

**Reprendre le code sur `migration/p08-p09-apres-qualification-150-261231`**
au commit `635623bd9123166398b5c326e7301ebaebe80272`. Cette fiche se
trouve sur `relay/zero-js-261229`. Le lot en cours ajoute 74 conversions
à `3f782cffc`, avec 526 JS actifs restants et 1 063 gelés intacts.
Les entrées suivantes détaillent chaque étape. Pour le delta complet,
lancer `git diff --stat 3f782cffc 635623bd9`. Aucun changement suivi
en attente dans le checkout du lot. Préserver les liens node_modules.
Le checkout de départ contient du travail 3D à laisser intact.

1. Vérifier en premier l’exécution DeepSeek `52952675699`, en cours
   à 12 h 09 pour les 20 fichiers de helpers 07. Vérifier le pilote et les
   résultats locaux avant toute relance, y compris les deux corrections
   automatiques. Ne pas rejouer un envoi enregistré. La reprise détaillée
   sur le Mac est dans `/private/tmp/goonk-reprise-claude-261231-SnQrI3/REPRISE.md`.
   La récupération locale des annotations fonctionne sans appel réseau.
   Sur les 22 refus AST des trois passes outils 06, elle a rétabli
   18 propositions, toutes encore refusées par TypeScript. Aucun doublon
   à compter avec le seul outil accepté du groupe.
2. Finir le rejeu de `wog-four-lots-wizardry` et `wog-four-lots-loot`.
   Le pilote `wog-four-lots-classic-native-e2e.mjs` en Chromium a réussi
   en JS avec `GOONK_CASES=wizardry-scroll` puis `en`, 8 et 60 assertions.
   Exiger les mêmes résultats en TypeScript. Les trois essais de compagnon
   (magie, perte, dégâts) sont conservés hors Git, 20 assertions JS vertes.
   Typage strict réussi mais huit ordres moteur numériques refusés au lint.
   Aucun de ces cinq fichiers ne compte encore dans les 74.
3. Suspendre les envois jusqu’au pilote après publication. Huit en parallèle, deux corrections maximum.
   Conserver le registre partagé. Ne pas intervenir sur
   la 3D. Regrouper 150 à 200 conversions par qualification et publication.
4. Le lot précédent de 150 est qualifié (`52896914340`) et le correctif
   OPFS `03c3d3b81` aussi (`52874274741`). Les références de couverture
   dans Pages bloquent leur publication. Mettre à jour uniquement les références de couverture après qualification.
   Revalider le code exact après intégration avec main, puis Pages et Safari.
   Le relais Node préparé reste hors ligne. Finir les commentaires actifs,
   C01 à C04, puis P10. Les six lots d’architecture attendent leur clôture
   et leur publication verte sur main.

## 31 décembre 2026 — trois parcours et comptage Storybook

Le lot est poussé et vérifié sur GitHub au commit 635623bd9123166398b5c326e7301ebaebe80272.
Sur `migration/p08-p09-apres-qualification-150-261231`, 74 conversions
depuis `3f782cffc`. Reste **526 JavaScript actifs** dont 36 sources,
61 outils, 419 tests et 10 prototypes. Les 1 063 gelés restent intacts.

- Outils 06 terminé, dernière correction `52948147431`. Aucun ajout sur
  19, dont sept écarts exécutables, sept blocages et cinq refus ESLint.
  Bilan 1/20 déjà intégré. Ne pas renvoyer. Le contrat de lecture des
  variables CSS supprime les erreurs ESLint et une erreur TypeScript sur
  la première correction de script-concealment. Trois diagnostics stricts
  restent. Les 108 tests de dissimulation passent.
- Annotations récupérées localement sur trois refus. Dialogues, surfaces
  et lecteur de médias conservent 98, 408 et 20 assertions Node sur
  Chromium et WebKit. Premier essai WebKit du lecteur TypeScript en échec
  sur la recherche à 11 secondes, puis deux paires JS et TS vertes sans
  modification du test ou des délais.
- Le rejeu compte aussi les assertions Storybook et déduplique les états
  communs. Deux traces identiques de 29 tests et 67 assertions dont 19
  précédemment omises. TypeScript strict, lint, format, inventaire et
  844 tests de 72 suites verts localement.

Terminer le seul envoi déjà lancé de helpers 07. Publication des 150 et OPFS
toujours bloquée par la référence de couverture Pages. Conserver le registre et la 3D intacts.

## 31 décembre 2026 — rejeu hors ligne et couverture initiale

Le lot est poussé et vérifié sur GitHub au commit 2365de1ee9524e5c018ab80309af9924c8c57311.
Sur `migration/p08-p09-apres-qualification-150-261231`, 71 conversions
depuis `3f782cffc`. Reste **529 JavaScript actifs** dont 36 sources,
61 outils, 422 tests et 10 prototypes. Les 1 063 gelés restent intacts.

- Outils 06, première correction `52943907141`, une présélection sur
  vingt, `tests/quality/baseline.mts`. Même empreinte à la nouvelle
  revue, cinq tests et 42 assertions identiques. Les copies temporaires
  utilisent le chemin réel pour comparer les chemins de couverture sur
  Mac. Les 22 tests de fusion gardent leurs propres exemples JS.
- Dernière correction des 19 autres fichiers en cours, `52948147431`.
  Attendre son résultat, ne pas renvoyer le groupe. Helpers 07 attend
  automatiquement la fin de cette vague. Les nouveaux diagnostics
  indiquent les extraits de code après effacement des types. Rejeu
  des 20 offres initiales, mêmes décisions et huit écarts localisés.
  Le contrat de découverte des écrans accepte les scénarios ou les noms.
  Trois entrées invalides rejetées. Restent 25 et 38 diagnostics dans
  ci-impact et planner, à recalculer avant tout autre envoi.
- Reprise locale d’une proposition antérieure pour le jeu hors ligne.
  Le rechargement échoue explicitement si la réponse manque. Seule la
  séquence vérifiée avant la lecture de fromServiceWorker est reconnue.
  Installation, coupure, partie puis tour suivant après reconnexion
  sur Chromium, quatre assertions Node et un toPass avant et après.
  La liste installation-2 résout le fichier .mts. Aide ERA corrigée
  sur les deux commandes, audit TUM identique octet pour octet.
- Sur ce delta, références écriture et lisibilité constantes, structure
  en baisse de un. Quatre constantes privées, signatures et mise en
  forme du contrôle des valeurs en dur, 15 cas et 18 assertions identiques.
  TypeScript strict, lint, format, inventaire et 844 tests de 72 suites
  verts en local. Utiliser le Git de Xcode directement et TMPDIR=/private/tmp
  pour éviter les expirations de git init sans relever le délai.

Continuer P08/P09. Lot hors main, couverture Pages bloquée pour les
150 et OPFS. Ne toucher ni au registre ni à la 3D.

## 31 décembre 2026 — rapports Istanbul et commande ERA

Le lot est poussé et vérifié sur GitHub au commit c4e7d51a70381564bbc0cdecc4936d125a5061a2.
Sur `migration/p08-p09-apres-qualification-150-261231`, 69 conversions
depuis `3f782cffc`. Il reste **531 JavaScript actifs** dont 36 sources,
62 outils, 423 tests et 10 prototypes. Les 1 063 fichiers gelés restent
identiques à `24fab513d`.

- Outils 06, envoi `52940243501`, 13 propositions, 7 blocages, 8 écarts
  de code exécutable et 5 refus du lint. Aucune présélection à ce stade.
  Première correction `52943907141` en cours. Laisser finir les deux
  corrections puis helpers 07, sans renvoyer les mêmes fichiers.
- Déclarations Istanbul ajoutées au paquet de qualité. Les deux erreurs
  TS7016 disparaissent dans les rapports OPFS et de couverture enfant.
  Les formats inconnus et répertoires numériques sont rejetés. Il reste
  respectivement 12 et 29 diagnostics. Régénérer les diagnostics dans
  ce checkout avant tout nouveau lot. Les requêtes déjà parties gardent
  le contexte initial.
- La commande `pnpm run audit:era` charge `scripts/era-bridge/cli.mts`.
  Sur les données TUM, audit avant et après identique octet pour octet,
  sortie et code 2 identiques (compatibilité totale non déclarée).
  Le texte historique affiché sans arguments cite encore `cli.mjs`,
  conservé pour la parité stricte. Utiliser le chemin en `.mts`.
  Rejeu des 6 assertions Node et 20 assertions Vitest sans variation.
  Cinq cas supplémentaires couvrent les arguments absents.
- Le contrôle des renommages vérifie le premier argument de script
  de `spawnSync(process.execPath, …)` importé de Node, la destination
  et la preuve de rejeu de la commande. Le manifeste rejette les trois
  mutations testées. Couverture à 100 % de la commande et du module
  de réécriture, TypeScript strict, lint, format, inventaire et
  792 tests dans 67 suites verts en local.

Continuer les conversions P08/P09. Lot hors main. Les références Pages
bloquent toujours la publication des 150 et du correctif OPFS. Préserver
le registre et la 3D.

## 31 décembre 2026 — rotation, import des artefacts et Templiers

Le lot est poussé et vérifié sur GitHub au commit da1169dcb75e91fb826cba4e6459ff4b559dd165.
Sur `migration/p08-p09-apres-qualification-150-261231`, 68 conversions
depuis `3f782cffc`. Il reste **532 JavaScript actifs** dont 37 sources,
62 outils, 423 tests et 10 prototypes. Les 1 063 fichiers gelés restent
identiques à `24fab513d`.

- Récupération locale du test de rotation refusé par DeepSeek, avec le
  type de la première commande fourni par le moteur. Chromium et WebKit
  conservent 76 assertions Node au total. Le témoin diffère du CSV ancien
  mais ses octets sont identiques sur `24fab513d`, `3f782cffc` et le
  parent du lot. CSV préservé.
- Import des artefacts et Templiers avec les sources TUM, 13 cas et
  88 assertions identiques, sans saut. Déclarations pour l’importateur
  et la validation des liens. Le harnais reconnaît une garde sur le
  champ requis des deux lectures dans une paire projetée par `map`,
  en premier argument d’un `assert.deepEqual` Node direct. Les valeurs
  et le reste du code exécutable restent comparés après effacement.
- TypeScript strict, lint, format, inventaire et 387 tests du harnais
  passent. Les deux modules contrôlés atteignent 100 % aux quatre mesures.
  La suite élargie passe également, 746 tests dans 62 fichiers.
  Les six sorties compilées comparées restent identiques.
- Outils 06 (`52940243501`) a réservé ses 20 envois. Au dernier relevé,
  quatre restaient ouverts. Le pilote local attend ses résultats avant
  de lancer helpers 07, 20 modules distincts, diagnostics frais et
  consignes adaptées aux codes TypeScript. Les 20 mutations exécutables
  ont été rejetées en contrôle négatif. Ne pas doubler les lancements.

Continuer P08/P09. Lot hors main, publication des 150 et du correctif
OPFS toujours bloquée par les références de couverture Pages. Conserver
le registre et la 3D intacts.

## 31 décembre 2026 — artefacts et fin du groupe navigateur 05

Le lot est poussé et vérifié sur GitHub au commit 94c9de7808d86331fea6af5ec28e05e431f4acd3.
Sur `migration/p08-p09-apres-qualification-150-261231`, 65 conversions
sont vérifiées depuis `3f782cffc`. Il reste **535 JavaScript actifs** dont
37 sources, 62 outils, 426 tests et 10 prototypes. Les 1 063 fichiers
gelés restent identiques à `24fab513d`.

- Yeux de dragon et invocations conservent 7 cas Node et 37 assertions,
  sans saut avec `TUM_SOURCE`. Pour les Yeux, le fichier original diffère
  de l’empreinte du CSV historique. Les octets rejoués sont identiques
  sur `24fab513d`, `3f782cffc` et le parent du lot. CSV préservé.
- Le contrat de `assert.throws` couvre le message sans prédicat et refuse
  trois appels invalides. Le validateur distingue les lectures par
  `Object.entries` des remplacements de méthode. TypeScript strict,
  lint, format, inventaire et 360 tests dans 13 suites passent localement.
  Les deux modules du harnais atteignent 100 % aux quatre mesures.
- Navigateur 05 termine à 2 présélections sur 20, aucune intégrée.
  La deuxième correction `52936666108` donne 8 propositions sur 19.
  Les options WoG restent bloquées sur le témoin JavaScript. Le port
  `spell-cancel-compare` avec le nouvel import passe la revue et les deux
  navigateurs, avec 96 PNG identiques octet pour octet, 160 assertions
  Playwright dans le même ordre et 98 assertions Node. Candidat conservé
  localement sous l’empreinte
  `27d13943e4bb35babccf7ea6cc82adb19c5cc96df3bfc3a06d3d74652b8f5cad`.
  La commande G2 exige encore le chemin en `.mjs`. Ne pas le renvoyer.

Suivre outils 06, démarré automatiquement sur 20 fichiers distincts
(`52940243501`). Continuer les ports ERA. Les 65 conversions restent
hors de main. Les références de couverture Pages bloquent la publication
des 150 et du correctif OPFS. Préserver le registre et la 3D.

## 31 décembre 2026 — sol de combat, points de vie et Spring Spirit

Le lot est poussé et vérifié sur GitHub au commit acce8a8c37b86573bb777f33d9ac87ba835c3f84.
Sur `migration/p08-p09-apres-qualification-150-261231`, 63 conversions
sont vérifiées depuis `3f782cffc`. Il reste **537 JavaScript actifs** dont
37 sources, 62 outils, 428 tests et 10 prototypes. Les 1 063 fichiers
gelés restent identiques à `24fab513d`.

- Trois tests Node conservent 7 cas et 57 assertions, sans saut. Utiliser
  `TUM_SOURCE` pour la vérification des données d’origine de Spring Spirit.
  Le test du sol de combat n’exige un canevas complet que si le dessin
  reste possible. Cinq contre-exemples où il manquerait sont refusés.
  La vérification des modules navigateur confirme le même code produit.
- Les termes indexés d’une somme attendue dans `assert.equal` acceptent
  une garde de présence sur place. Toute modification du calcul échoue.
  Les deux modules contrôlés ont 100 % de couverture aux quatre mesures.
  Le contrôle des commentaires passe avec 908 commentaires. Les chemins
  de quatre tests ont changé sans modifier les empreintes.
- TypeScript strict, lint, format, inventaire et 708 tests Vitest dans
  60 suites passent localement. Les options WoG présélectionnées passent
  la revue statique avec le nouvel import. Le témoin JavaScript appelle
  encore `options.update`, absent du contrat actuel. Aucun port compté
  pour ce parcours.

Suivre la deuxième correction navigateur 05 puis outils 06, sans nouvel
envoi d’un fichier déjà traité. Poursuivre les tests ERA avec les contrats
d’expérience. La publication des 150 et du correctif OPFS dépend des
références de couverture Pages. Aucun changement de workflow, du registre
ou de la 3D.

## 31 décembre 2026 — sauvegardes et réglages de migration

Le lot est poussé et vérifié sur GitHub au commit 048ea9d5891e5c12eda480ec03ccbe89f000f5a4.
Sur `migration/p08-p09-apres-qualification-150-261231`, 60 conversions
sont vérifiées depuis `3f782cffc`. Il reste **540 JavaScript actifs** dont
37 sources, 62 outils, 431 tests et 10 prototypes. Les 1 063 fichiers
gelés restent identiques à `24fab513d`.

- Le test de sauvegarde conserve 9 cas et 29 assertions. Le validateur
  reconnaît le contrôle de présence d’un écouteur dans une vérification
  Vitest qui exige une exécution sans exception. Les deux modules de
  contrôle ont 100 % de couverture sur les quatre mesures.
- Les annotations des sauvegardes conservent le code émis et les traces de
  30 cas avec 92 assertions. Le total de structure reste constant et les
  retours sans type diminuent de six. TypeScript strict, lint, format,
  inventaire et 680 tests de 57 suites passent localement.
- Pour Codex, la consigne est désormais 6.3 Astra, effort moyen.
  Avant de préparer un prochain groupe DeepSeek, recalculer les diagnostics
  sur la branche qui contient les derniers contrats. Sur navigateur 05,
  cinq refus initiaux citent les contrats pngjs ou waitForMap déjà corrigés.
  Le rejeu local de 65 offres refusées des groupes 03 à 05 ne suffit pas
  à en valider de nouvelles. Ne pas les renvoyer.
- Première correction navigateur 05 (`52933297603`), 11 propositions et
  une présélection sur 20. Le parcours des options WoG échouait déjà
  en JavaScript. Refaire le contrôle avec les imports actuels et résoudre
  ce blocage avant intégration. Deuxième correction `52936666108` pour
  les 19 autres. Outils 06 attend la fin du groupe.

Les 60 conversions ne sont pas publiées. Les 150 et le correctif OPFS
attendent les références de couverture Pages. Préserver le registre et la branche 3D.

## 31 décembre 2026 — démarrage du moteur et contrats navigateur

Le lot est poussé et vérifié sur GitHub au commit 92e8f6dcb1c1ecc49aff9cd5a29963962474a6b2.
Sur `migration/p08-p09-apres-qualification-150-261231`, 59 conversions
sont vérifiées depuis `3f782cffc`. Il reste **541 JavaScript actifs** dont
37 sources, 62 outils, 432 tests et 10 prototypes. Les 1 063 fichiers gelés
restent identiques à `24fab513d`.

- Le test de démarrage du moteur conserve 4 cas et 23 assertions. La garde
  du chargeur Node conserve la fonction originale. Elle refuse les
  substitutions de module, de script et de contexte. Les trois modules
  de contrôle atteignent 100 % sur les quatre mesures avec 308 tests.
- Deux annotations de doubles de chargement gardent un code émis et une
  trace identiques (2 tests, 10 assertions). Elles retirent deux diagnostics
  de style. Le transfert des deux méthodes du lecteur de flux garde ainsi
  le total constant. Les trois diagnostics de lisibilité changent de chemin.
- Le premier passage navigateur 05 (`52928772017`) a proposé 9 fichiers
  sur 20, aucun présélectionné. Ajout du contrat des tours WoG et du
  fichier de déclaration de pngjs 7.0.0 par correctif pnpm. Aucun fichier
  exécutable de pngjs modifié. Les sondes vérifient les bons et mauvais
  appels. Sur 17 scripts vérifiés en TypeScript virtuel, aucun diagnostic
  d’import pngjs ou de délai manquant, mais 547 autres diagnostics.
- 638 tests réussis dans 55 suites, TypeScript strict, lint, format,
  inventaire et contrôle des renommages verts. Les deux sorties de sources
  comparées restent identiques.

Suivre la correction `52933297603` sur sa base initiale, puis outils 06
sans doublon. Installer les dépendances depuis le verrou actualisé pour
les prochaines vagues. Ne pas modifier le registre ni la
3D. Ces conversions ne sont pas publiées. Les 150 et le correctif OPFS
attendent toujours les références de couverture Pages.

## 31 décembre 2026 — 58 conversions après la qualification des 150

Le lot est poussé et vérifié sur GitHub au commit ceef468be1145ec4d58446c8ec28fa9ed266dc00.
Sur `migration/p08-p09-apres-qualification-150-261231`, trois suites ERA
depuis `09b3b684d` portent à 58 les conversions depuis `3f782cffc`.
Il reste **542 JavaScript actifs** dont 37 sources, 62 outils, 433 tests et
10 prototypes. Les 1 063 fichiers gelés restent identiques à `24fab513d`.

- Cache de 14 entrées, services des créatures et DeathBlow. Les 12 tests
  Node gardent leurs 73 assertions après retrait des trois originaux.
- Le validateur reconnaît le rejet de null avant la lecture directe
  d’une propriété dans le map du premier argument de assert.deepEqual.
  Le nouveau cas négatif sous assert.throws a échoué avant correction.
  Les 289 tests ciblés couvrent entièrement les deux modules modifiés
  (262 instructions, 264 branches, 31 fonctions, 260 lignes).
- 611 tests réussis dans 51 suites Vitest. Typage strict, inventaire,
  format, lint et renommages vérifiés. Les deux sorties de sources
  comparées restent identiques.

Reprendre le groupe navigateur 05 (`52928772017`) puis outils 06 déjà
en attente sans dupliquer les envois. Différés sur ce passage, le registre
des campagnes dépasse 80 lignes par fonction, le gain de vie par rang
garde un index potentiellement absent et le catalogue des sorts contient
un ternaire imbriqué. Conserver les seuils. Poursuivre P08/P09 sans toucher
à la 3D ni au registre. Les 150 et le correctif OPFS attendent
les références de couverture Pages. Ces 58 ports restent sur la branche.

## 31 décembre 2026 — 55 conversions après la qualification des 150

Le lot est poussé et vérifié sur GitHub au commit 09b3b684d299b3489e6d958579517bbd3ef13374.
Sur `migration/p08-p09-apres-qualification-150-261231`, quatre suites ERA
depuis `9c1cc3cdf` portent à 55 les conversions depuis `3f782cffc`.
Il reste **545 JavaScript actifs** dont 37 sources, 62 outils, 436 tests et
10 prototypes. Les 1 063 fichiers gelés restent identiques à `24fab513d`.

- Créatures, contre-attaques et expérience. Les 25 cas Node conservent
  leurs 374 assertions, y compris les contrôles natifs. Les lectures de
  configurations TUM refusent une substitution du chemin ou du fichier.
- 590 tests Vitest réussis dans 51 suites.
- Typage strict, inventaire, renommages, lint indexé et format vérifiés.
  Un diagnostic de lisibilité transféré à total constant. Les deux sorties
  de sources contrôlées restent identiques.
- Groupe navigateur 04 terminé. La seconde correction `52925948493`
  n’ajoute aucun candidat aux trois présélectionnés sur vingt. Deux
  nécessitent le serveur natif et la comparaison des portraits reste
  référencée en .mjs dans le workflow G2. Aucun intégré.

Suivre navigateur 05 (`52928772017`) puis outils 06 déjà en attente.
Revalider les imports du comparateur avant toute intégration. Continuer
P08/P09 sans toucher à la 3D ni au registre. Les 150 et
le correctif OPFS attendent les références de couverture Pages.
Ces 55 conversions restent sur la branche de travail.

## 31 décembre 2026 — 51 conversions après la qualification des 150

Le lot est poussé et vérifié sur GitHub au commit 9c1cc3cdfc3fa54e75ecd81991c51340805c1e83.
Sur `migration/p08-p09-apres-qualification-150-261231`, quatre conversions
depuis `4ace1ff23` portent à 51 les renommages vérifiés depuis `3f782cffc`.
Il reste **549 JavaScript actifs** dont 37 sources, 62 outils, 440 tests et
10 prototypes. Les 1 063 fichiers gelés restent identiques à `24fab513d`.

- Empaquetage des ressources et textes natifs avec cadrage des créatures.
  Les 7 cas gardent leurs 34 assertions. La garde des arguments Node
  conserve le tableau original et refuse les sources masquées ou indirectes.
  Le contrat du double du système de fichiers débloque la suite différée.
  Les rapports ERA restent différés (fonctions de 82 et 83 lignes sur 80
  et deux retours JSON non vérifiés dans les doubles).
- Comparateur de captures et calcul de tolérance en TypeScript. Les modules
  qui les appellent changent uniquement de chemin. G2 inclut le fichier de
  types du calcul et couvre déjà src en commun. Les seuils restent intacts.
  Rejeu des 54 cas et 914 assertions avant et après chaque conversion,
  couverture complète des deux outils et 512 paires PNG identiques dans
  les décomptes et les octets de différence. Les portraits de ville sous
  Chromium et WebKit donnent 160 comparaisons sans aucun pixel différent,
  320 PNG identiques, le même rapport, les mêmes assertions Node et les
  mêmes 2 432 appels Playwright par méthode, dans un ordre variable.
- 589 tests ciblés verts dans 51 suites. Typage strict, inventaire,
  contrôle des renommages, lint indexé, format et transfert de style verts.
  Les deux sorties de sources contrôlées restent identiques.

Suivre la deuxième correction du groupe navigateur 04 (`52925948493`)
puis le groupe 05 automatique sans doubler les envois. Les candidats de
comparaison préparés sur la base antérieure doivent reprendre uniquement
le nouvel import du comparateur et repasser les contrôles avant intégration.
Continuer P08/P09 sans toucher à la 3D ni au registre.
Publication des 150 et du correctif OPFS toujours en attente des références
de couverture Pages. Aucun de ces 51 ports n’est publié.
## 31 décembre 2026 — 47 conversions après la qualification des 150

Le lot est poussé et vérifié sur GitHub au commit 4ace1ff23e3cb5ef199761d5311fd7d279b8173b.
Sur `migration/p08-p09-apres-qualification-150-261231`, quatre suites de
scripts supplémentaires depuis `b7b958202` portent à 47 les conversions
vérifiées depuis `3f782cffc`. Il reste **553 JavaScript actifs** dont
37 sources, 64 outils, 442 tests et 10 prototypes. Aucune différence
sur les 1 063 fichiers gelés par rapport à `24fab513d`.

- Inventaire de compatibilité ERA, déduplication, préparation du jeu et
  relais, contrôle des commentaires et mutations de fichiers. Les quatre
  suites conservent leurs 15 cas et 88 assertions, vérifiés par cas.
  La déclaration de déduplication réutilise le type du script source.
- Sous Node, la liaison de statSync et lstatSync perdait les surcharges
  de lecture. Le projet virtuel et le projet qualité utilisent désormais
  le même contrat. Avant correction, le test négatif ne détectait pas
  deux erreurs, un entier long affecté à un nombre et un résultat
  potentiellement absent. Les deux erreurs sont désormais détectées.
  Le candidat inchangé du contrôle des commentaires passe après ce
  correctif partagé, sans nouvelle demande à DeepSeek.
- Les neuf suites ciblées passent (106 cas). Typage strict, format,
  lint indexé, diagnostics de style hérités, inventaire et contrôle des
  47 renommages passent. Les textes natifs et le cadrage des créatures
  restent différés, la fonction de test formatée atteint 84 lignes sur 80.

La première correction du groupe navigateur 04 (`52922431181`) a fini
avec 11 propositions et 6 refus. Aucune présélection supplémentaire.
Suivre la seconde correction `52925948493` lancée automatiquement à
08 h 46 puis le groupe 05. Quatre parcours JavaScript du groupe 05
ont passé Chromium et WebKit avec 8 280 appels Playwright relevés.
Ne pas doubler les envois. Continuer P08/P09 sans toucher à la 3D
ni au registre. Les références de couverture Pages restent
à résoudre avant la publication des 150 conversions et du correctif OPFS.

## 31 décembre 2026 — 43 conversions après la qualification des 150

Le lot est poussé et vérifié sur GitHub au commit b7b95820256ffdaa677c5a6639f09eb7385acf59.
Sur `migration/p08-p09-apres-qualification-150-261231`, cinq conversions
depuis `8e10657ae` portent à 43 les renommages vérifiés depuis
`3f782cffc`. La branche garde **557 fichiers JavaScript actifs** dont
37 sources, 64 outils, 446 tests et 10 prototypes. Les 1 063 fichiers
gelés sont identiques à ceux de `24fab513d`.

- Les statistiques, les évolutions des villes et la réduction des
  dégâts magiques conservent 8 cas et 1 788 assertions Node. Le lecteur
  vérifie les chemins relatifs et la fusion des définitions de villes.
- La règle des textes affichés conserve 63 cas et 154 assertions.
  Le générateur des modules conserve 16 cas et 52 assertions. Les deux
  outils ont une couverture Vitest complète. Le contrôle direct des
  modules produits passe, ainsi que la comparaison des traces par cas.
  Les sorties des doubles de journalisation ont leur signature d’appel.
- TypeScript strict, lint indexé, format et inventaire passent.
  Les diagnostics hérités sont comparés à la source JavaScript
  sous extension virtuelle. Les 39 suites de contrôle passent (513 cas).
- Groupe navigateur 04, premier envoi `52918513454` terminé.
  Trois propositions présélectionnées sur vingt, aucune intégrée ici.
  Pour les portraits de ville, 160 comparaisons et 320 images identiques,
  66 assertions Node et 2 432 Playwright par version. Les totaux par
  méthode concordent mais l’ordre Playwright diffère. Le workflow G2
  lance directement le chemin .mjs. Conserver le candidat à part.
  Les deux autres demandent le serveur de partie natif.

Suivre la correction `52922431181` et le groupe 05 déjà programmé.
Poursuivre P08 et P09 sans renvoyer ces groupes. Ne modifier ni le registre privé ni la 3D. Le lot de 150 et le correctif
OPFS qualifiés restent à publier après résolution du blocage des
références de couverture Pages.

## 31 décembre 2026 — 38 conversions après la qualification des 150

Le lot est poussé et vérifié sur GitHub au commit 8e10657aedc30411c77a48de9c10fdd9e2faee14.
Sur `migration/p08-p09-apres-qualification-150-261231`, les cinq suites
suivant `0ffaf2540` portent à 38 les renommages vérifiés depuis
`3f782cffc`. La branche de travail garde **562 JavaScript actifs** dont
37 sources, 66 outils, 449 tests et 10 prototypes. Aucun changement
dans les 1 063 preuves gelées par rapport à `24fab513d`.

- Les conditions de campagne, les portraits des héros et des factions,
  les poses des créatures et la progression conservent 16 cas et
  3 665 assertions Node. Les traces restent identiques par cas et au
  chargement après retrait des anciens fichiers. Les tests de rejet
  des paramètres de compilation passent aussi pour les tableaux et
  la valeur nulle explicitement contrôlés par le parseur.
- La lecture des configurations locales est vérifiée séparément des
  imports des compilateurs. Les tests du hook emportent le nouveau
  module. Les cinq cas Node du hook passent. Le contrôle qualité
  TypeScript strict, le lint indexé, le format, la vérification des
  styles et la réconciliation passent. Vitest valide 504 cas dans
  39 suites. Les diagnostics de style sont transférés à total constant.
- Sur la référence JavaScript du groupe navigateur 04, huit des neuf
  comparateurs passent. Le téléchargement initial passe sur Chromium
  mais WebKit attend deux fois en vain la fin du premier enregistrement.
  Sur WebKit, le choix de cible reste au salon sans la carte de test.
  Chromium réussit. Ces deux parcours restent à vérifier avant tout port.

Suivre l’envoi `52918513454` et ses corrections automatiques. Ne pas
relancer le groupe 04 ni le 05 déjà en attente. Continuer P08/P09
sans modifier le registre privé ou la 3D. Les 150
conversions qualifiées et le correctif OPFS restent à publier après
résolution du blocage des références de couverture Pages.

## 31 décembre 2026 — 33 conversions après la qualification des 150

Le lot est poussé et vérifié sur GitHub au commit 0ffaf2540f8171e0e81ff4967a8c5f1a222fab92.
Sur `migration/p08-p09-apres-qualification-150-261231`, six tests Node
s’ajoutent aux 27 conversions de `29272db16`. La branche de travail
compte **567 fichiers JavaScript actifs** dont 37 sources, 66 outils,
454 tests et 10 prototypes. Les 1 063 fichiers gelés restent identiques
à `24fab513d`. Ces chiffres concernent la branche de préparation du lot.

- TUM, illustrations de niveau 8, appels ERA3, tableaux locaux,
  variables locales et compétences avancées conservent 24 cas et
  987 assertions. Les traces par cas et au chargement sont identiques
  avant et après conversion, y compris après retrait des anciens fichiers.
- Les nouvelles gardes vérifient les structures lues par les tests.
  Les contrôles refusent un import détourné, des arguments modifiés
  et une commande de compétence sans opération.
- Les 33 renommages depuis `3f782cffc` sont reconnus. Inventaire,
  typage strict qualité, lint indexé, format et contrôle du style passent.
  Vitest a exécuté 487 cas dans 38 suites, tous réussis.

DeepSeek navigateur 03 termine à 2/20 intégrés au lot. La dernière
correction `52914613632` a rendu 7 propositions sur les 18 restantes,
dont 3 refusées par le contrôle du code exécutable et 4 par le typage
ou le lint. Aucun nouvel envoi de ces 18 fichiers. Le groupe 04 a
démarré automatiquement avec `52918513454`. Suivre ce lancement et
le groupe 05 déjà en attente. Continuer les conversions P08/P09 et
regrouper les lots pour la qualification. Les publications des 150
et du correctif OPFS attendent toujours les références de couverture
Pages. Aucun changement de workflow, de registre privé ni de branche 3D.

## 31 décembre 2026 — 27 conversions après la qualification des 150

Le lot est poussé et vérifié sur GitHub au commit `29272db16fcf075ccf1b67dec0403b9228ebf930`.
Sur `migration/p08-p09-apres-qualification-150-261231`, sept tests
supplémentaires rejoignent les vingt de `7f52dbb2c`. Le registre
compte **573 fichiers JavaScript actifs** sur la branche de travail,
dont 37 sources, 66 outils, 460 tests et 10 prototypes. Les 27 paires
depuis `3f782cffc` sont reconnues. Les 1 063 preuves gelées restent
identiques à `24fab513d`. Ces chiffres ne décrivent pas la publication.

- Les deux parcours DeepSeek rejoués dans Chromium et WebKit conservent
  les 976 assertions du chantier de la grotte en français et anglais
  et les dix assertions du salon local. Les anciennes commandes passent
  encore par le lanceur après retrait des sources JavaScript.
- La partition de configuration Vitest conserve trois cas, 24 assertions
  et les compteurs c8. Le contrat CI locale conserve 62 assertions
  et les compteurs V8 des onze exécutions. Le contrôle CSS conserve
  372 assertions, dont 289 comparaisons avec le parseur antérieur
  à `f056cbd8d`. PostCSS utilise ses déclarations ES dans le projet qualité.
- Les commandes du moteur gardent 110 cas et 216 assertions. Deux
  erreurs de paramètres injectées en mémoire ont bien été refusées.
  Les trois cas des créatures gardent leurs 1 188 assertions. Le harnais
  reconnaît maintenant les lectures JSON locales directes et vérifie
  les liaisons. Les dépôts temporaires copient le nouveau module.
- Les 37 suites ciblées passent avec 470 tests, ainsi que les cinq
  tests du hook UI. TypeScript strict, lint, format, inventaire et
  transfert des diagnostics hérités passent. Le contrat Git reste
  différé pour promesse non attendue et accès non typé.

Le groupe navigateur 03 a fourni un candidat validé au premier envoi
`52907460664` et un autre à la première correction `52911054929`.
Suivre la dernière correction `52914613632` des 18 autres fichiers.
Les groupes 04 et 05 sont en attente séquentielle avec 20 fichiers
distincts chacun. Vérifier leurs pilotes avant toute reprise et ne pas
renvoyer les mêmes fichiers. Continuer les tests à lecteur JSON partagé.
La publication des 150 et du correctif OPFS dépend toujours des
références de couverture Pages. Aucun workflow ni registre privé modifié.

## 31 décembre 2026 — 20 conversions après la qualification des 150

Le lot est poussé et vérifié sur GitHub au commit `7f52dbb2ca99d0ea7bd15e18c4638b595e4ca98a`.
Sur `migration/p08-p09-apres-qualification-150-261231`, les 16 ports
de `faddacb44` sont complétés par la règle des identifiants interdits,
le contrôle des alias ESLint, le test commun aux règles des délais
et de useEffect, et le générateur de galerie. L’inventaire passe à
**580 fichiers JavaScript actifs** sur cette branche, soit 37 sources,
66 outils, 467 tests et 10 prototypes. Les 1 063 preuves gelées sont
intactes. Les 20 paires sont reconnues depuis `3f782cffc`.
Le comparateur accepte les parenthèses de mise en forme des expressions
logiques et refuse les changements de priorité, d’opérateur ou d’ordre.

Les 35 suites ciblées passent avec 332 cas. Les vérifications strictes
TypeScript, ESLint, format, registre et transfert du style hérité
passent. La règle des identifiants conserve 42 cas et 72 assertions,
l’alias quatre cas Node avec 30 assertions et trois cas Vitest avec
23 assertions. Couverture intégrale des deux outils, avec deux tests
supplémentaires pour les gardes. Les partitions rule-effect et
rule-timeout gardent chacune neuf assertions et les mêmes compteurs c8.
Les deux générations des 96 captures de la galerie donnent le même
HTML de 152 331 octets pour chaque révision comparée. Les sorties
publiées et les URL sont inchangées.

DeepSeek navigateur 03, exécution `52907460664`, a ouvert les 20
réservations. Attendre la classification et les corrections automatiques
sans doubler l’envoi. Le test des fortifications reste différé car son
reçu de substitution ajoute trois assertions au total de 246.
La qualification des 150 et celle du correctif OPFS restent à publier.
Depuis `d6a8a78b9` sur main, Pages exige la preuve `52904309498`
de `2bed7a190` avec 1 214 entrées. Aucun workflow modifié.
Avant la prochaine qualification, rapprocher les deux relais, le
registre, les parcours et les trois références de style de main.
Continuer les conversions actives par lots sans modifier la 3D.

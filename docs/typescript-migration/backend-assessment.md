# Évaluation du refactoring backend et architecture DDD

Une séparation plus nette des responsabilités est utile sur le backend Node de Heroes Goonk. L’observation porte sur les sources du dépôt voisin `heroes-goonk-relay` au commit `d7299abdbe508b7bb0060a8befd3e211d9066c0a`, lu le 3 décembre 2026, et sur les frontières natives repérées dans Heroes Goonk. Ce n’est pas un audit de sécurité complet ni une preuve de tests exécutés. Aucun fichier du backend n’est modifié par ce plan.

## Les parties à distinguer

| Partie | Rôle observé | Conséquence pour le chantier |
| --- | --- | --- |
| Frontend Heroes Goonk | UI MUI, pont vers le moteur, stockage navigateur et clients réseau | Migration JS/TS et règles de rendu du plan principal |
| Backend Node `heroes-goonk-relay` | HTTP, relais WebSocket/TCP, parties hébergées, sièges, checkpoints S3, lancement VCMI et notifications | Refactoring DDD ciblé, contrats et tests propres au service |
| Serveur natif VCMI C++ | Règles et état du jeu, protocole, sauvegarde et exécution des parties | Frontière externe conservée ; pas de réécriture en TypeScript ou DDD globale implicite |

Le frontend possède déjà une configuration Netlify. Le backend Node maintient des connexions et processus longs ; son déploiement Render est distinct. Employer Netlify pour le frontend ne signifie pas convertir le serveur en fonctions éphémères.

## Constats concrets dans les sources

- `server.mjs` comporte 254 lignes et combine serveur HTTP, validation des upgrades, transport WebSocket/TCP, backpressure, heartbeat et démarrage depuis l’environnement. Les responsabilités de transport peuvent être extraites en gardant un point de composition explicite.
- `hosted-match-pool.mjs` comporte 558 lignes. `createHostedMatchPool` assemble registre des parties, rétention, invitations, contrôle des sièges, routes HTTP et état de lancement ; `launchPoolMatch` gère aussi processus, sockets de disponibilité et nettoyage. Cette concentration justifie un découpage par responsabilité, au-delà d’un simple changement d’extension.
- Des frontières utiles existent déjà : `store`, `launch`, `now`, `matchStore` sont injectés dans le pool. Les tests `test/hosted-match-pool.test.mjs`, `test/checkpoint-store.test.mjs`, `test/native-match.test.mjs` et `test/relay.test.mjs` donnent une base à caractériser, sans présumer leur couverture.
- `checkpoint-store.mjs` isole déjà un adaptateur S3, mais contient aussi format de checkpoints, contrôle des versions et sérialisation des accès. Préserver la sémantique des ETags, écritures conditionnelles et reprises pendant tout déplacement de logique.
- `hosted-seats.mjs`, `turn-push.mjs` et `native-match.mjs` sont des points de départ pour séparer accès des joueurs, notifications et cycle de vie des processus. Leur existence ne justifie pas une reconstruction complète.

L’inventaire initial du service contient huit modules MJS de premier niveau et quatre fichiers de test suivis. Son `npm test` utilise `node --test` ; ni une mesure Vitest à 100 % ni des résultats de test backend courants ne sont produits par cette évaluation statique.

## Architecture cible proposée

Privilégier un monolithe modulaire avec ports et adaptateurs. DDD sert à isoler les politiques de parties et d’accès ; il n’impose ni microservices, ni bus d’événements, ni CQRS, ni duplication des règles de combat du moteur.

```text
src/
  domain/
    matches/          identités, états et politiques de parties
    seats/            sièges, droits et règles d’invitation
    checkpoints/      références de version et invariants de reprise
  application/
    matches/          créer, rejoindre, reprendre, terminer, retirer
    checkpoints/      charger et enregistrer avec gestion des conflits
    notifications/    décider des destinataires et coordonner l’envoi
    ports/            interfaces stockage, moteur, horloge et notifications
  infrastructure/
    persistence/      implémentations S3 et sérialisation existante
    native-engine/    lancement VCMI, supervision et disponibilité
    notifications/    adaptateur web-push
  interfaces/
    http/             validation du transport et conversion des réponses
    websocket/        upgrades, protocoles et relais binaire
  composition/        configuration et assemblage des dépendances
```

Cette arborescence est un point de départ à confirmer par le graphe et le premier lot, pas une obligation de créer un fichier par fonction. Évaluer les frontières matches/sièges/checkpoints sur les invariants réels ; ne pas inventer des agrégats ou transactions incompatibles avec le stockage actuel.

Le domaine ne dépend ni de HTTP, `ws`, S3, `web-push`, FS, `spawn`, React ni de `process.env`. L’application dépend des politiques du domaine et de ports. Les adaptateurs implémentent les ports et les interfaces appellent les cas d’usage. La composition est l’endroit qui connaît les implémentations concrètes. Les erreurs métier ne sont pas des réponses HTTP ; la traduction se fait dans l’adaptateur.

Contrôler ces dépendances avec ESLint et des tests d’architecture, incluant la détection des cycles. L’horloge, l’aléatoire, les identifiants, le lancement moteur et les interruptions sont injectables pour permettre des tests déterministes. Les formats binaires, routes, statuts HTTP, messages WebSocket, clés et jetons restent compatibles.

## Lots backend et portes d’entrée

Ces lots sont rattachés au même point d’entrée et ont une fiche par commit/révision. Avant toute modification du dépôt voisin, y lire ses instructions applicables, confirmer branche et travaux en cours, établir son inventaire et sa référence ; ne pas copier aveuglément la règle de publication Pages dans ce service.

| Lot | Objectif | Validation avant achèvement |
| --- | --- | --- |
| B00 | Inventaire, contrats et caractérisation sur le Node existant | Couverture à 100 % du code actif du service, scénarios transport et persistance, absence de secrets dans les artefacts |
| B01 | Extraire les politiques de parties, sièges et rétention | Mêmes décisions et limites ; tests d’horloge, invariants et cas refusés |
| B02 | Extraire les cas d’usage et ports | Même séquence et sémantique des opérations, tests de contrats avec adaptateurs actuels |
| B03 | Séparer routes et transport du pool | Statuts, CORS/origines, autorisations, protocole et backpressure inchangés |
| B04 | Isoler stockage et supervision native | Reprises, erreurs S3/ETag, conflits, processus et arrêt propre conservés |
| B05 | Typer les modules par petits lots | Mode strict, absence de dépendances interdites et suite de contrats inchangée |
| B06 | Valider le service intégré et sa publication | Tests du vrai moteur, compatibilité frontend/backend et déploiement du service observé |

L’inventaire et les tests B00 peuvent préparer P01 ; le premier refactoring et la conversion backend ne commencent pas avant les portes de qualité définies dans [quality-gates.md](quality-gates.md). Garder séparés le changement d’architecture et le changement de types lorsque leurs effets ne peuvent pas être vérifiés ensemble. Les lots B01 à B04 sont également des refactorings soumis aux baselines, pas une façon de contourner la porte avant migration.

### B00 Mesure reproductible du relais

Le 4 décembre 2026, le checkout du relais est propre à la révision `5637a95` (après ajout de `test/b00-characterization.test.mjs` et `test/b00-native-and-pool.test.mjs`, sans aucune modification des sources applicatives depuis `d7299abd`). Le runner historique Node 26.8.2 exécute les six fichiers `test/*.test.mjs` avec **33 réussites** et zéro échec ou test ignoré. Reproduire depuis le dépôt frontend avec `npm --prefix tests/quality run baseline -- relay /chemin/vers/heroes-goonk-relay` (mesure globale c8 : **96,98 % lignes/instructions (`1 481/1 527`), 90,07 % branches (`944/1 048`), 95,69 % fonctions (`89/93`)**). Le détail par fichier relevé par `node --test --experimental-test-coverage --test-coverage-exclude='test/**'` est :

| Module actif | Responsabilité | Lignes | Branches | Fonctions |
| --- | --- | ---: | ---: | ---: |
| `bake-hosted-catalogue.mjs` | Génération du catalogue de cartes par le moteur | **100 %** | **100 %** | **100 %** |
| `checkpoint-store.mjs` | Checkpoints et stockage S3 | 96,48 % | 89,92 % | **100 %** |
| `hosted-match-pool.mjs` | Parties, réservation, rétention et lancement | 98,92 % | 88,99 % | 93,00 % |
| `hosted-scenarios.mjs` | Lecture et sélection des cartes hébergées | **100 %** | 96,00 % | **100 %** |
| `hosted-seats.mjs` | Attribution et authentification des sièges | **100 %** | 93,88 % | **100 %** |
| `native-match.mjs` | Processus natif et préparation de partie | 99,46 % | 90,60 % | 86,67 % |
| `server.mjs` | HTTP, WebSocket, TCP et assemblage | 89,76 % | 88,60 % | 69,70 % |
| `turn-push.mjs` | Notifications de tour | **100 %** | **100 %** | **100 %** |
| Ensemble (baseline c8) | Huit modules, générateur inclus | **96,98 %** | **90,07 %** | **95,69 %** |

B00 atteint **96,98 % lignes/instructions** (77,79 % → 85,46 % → 94,76 % → **96,98 %** ; 4 modules sur 8 à 100 % de lignes, 2 au-dessus de 98,9 %). Les 46 lignes restantes sont principalement des timers réseau longs (heartbeat 30 s, sonde 1 s `hostedGame`), le tampon de backpressure 8 Mo et le démarrage R2 pool CLI de `server.mjs` ; elles pourront être injectées ou testées par horloge au début de B01/B03 sans compromettre la reproductibilité.

### Contrats caractérisés au 5 décembre 2026

Sur `b8ffacb`, 55 tests Node 22 réussissent sous Linux sans privilèges root. Les huit modules actifs atteignent 100 % des lignes, 95,57 % des branches et 95,75 % des fonctions. Les branches et fonctions sous le seuil se concentrent dans `server.mjs`, `hosted-match-pool.mjs` et `native-match.mjs`. La CI de cette révision réussit. [Exécution du relais](https://github.com/pikipiki/heroes-goonk-relay/actions/runs/47484139185).

- Le port de persistance doit préserver les octets et la révision lors d’une réponse d’écriture perdue, et reprendre à la dernière version réellement lisible quand l’objet a disparu après lecture de ses métadonnées.
- Le registre relâche la réservation sur erreur sans exposer de partie partielle. Rejouer le même identifiant rend la même place et les mêmes codes. Une indisponibilité de lecture au démarrage suspend la rétention et une demande valide reprend la vérification.
- Le CLI du relais ne rend la partie jouable qu’une fois le checkpoint restauré et le moteur accessible. Le pool doit isoler le préfixe de chaque partie, permettre un aperçu sans réveil et nettoyer le dossier du moteur après interruption ou échec de démarrage.
- La sélection de carte d’un service dédié précède le lancement. Le moteur reçoit les places et la carte attendues. Un arrêt SIGTERM laisse le dernier checkpoint validé.

Sur `50da874`, les 56 tests passent en Node 22 sous Linux sans privilèges root. Les huit modules atteignent 100 % des lignes, 95,97 % des branches et 95,75 % des fonctions. Un conflit d’écriture lors de la réservation d’une place par invitation préserve le registre, laisse la partie disponible et permet de rejouer le même identifiant. Le pool atteint 93,32 % des branches.

Sur `d7b798f`, deux connexions à la même place restent comptées comme un joueur. La première déconnexion préserve la présence. La dernière la retire et autorise la suppression de la partie. Les 56 tests passent lors des deux exécutions Linux et sur GitHub Actions. Les deux relevés Node 22 donnent 100 % des lignes, 95,75 % des fonctions et entre 95,79 % et 96,07 % des branches sur les huit modules. Les branches asynchrones varient entre les passages. [Vérification du relais](https://github.com/pikipiki/heroes-goonk-relay/actions/runs/47493442450).

Les étapes restantes de B00 portent sur les branches de transport et de fin de processus non exercées. La mise en place des ports TypeScript et la séparation de la composition attendent la clôture des portes du plan.

Le prévol natif refuse les chemins relatifs ou absents avant d’accéder au stockage. Si le fichier local est tronqué entre son relevé de taille et sa lecture, le démarrage échoue et n’écrit aucun checkpoint. Le test provoque cette interruption sur un fichier temporaire et conserve les octets et la révision 7 du checkpoint distant. **58 tests passent sous Linux avec Node 22 sans privilèges root**, avec 100 % des lignes, 95,98 % des branches et 95,75 % des fonctions sur les huit modules. `native-match.mjs` atteint 98,36 % des branches.

La suppression d’une partie pendant la réservation d’une autre rend une réponse de report. La première place reste utilisable tant que le registre n’a pas fini d’écrire. Après la réservation, la suppression rejouée retire une seule partie et le premier code de la nouvelle partie fonctionne. **59 tests passent sous Linux et Node 22**, avec 100 % des lignes, 96,08 % des branches et 95,75 % des fonctions sur les huit modules.

`7655ce7` maintient la première réservation d’invitation en attente dans le stockage. La même demande reçue pendant cette écriture renvoie un report et la place durable reste unique. La deuxième suppression du même match arrive avant la fin de la première. Les deux demandes réussissent et partagent un seul nettoyage de la sauvegarde. **59 tests passent sous Linux et Node 22**, avec **100 % des lignes, 96,47 % des branches et 95,75 % des fonctions**. Le pool atteint 94,04 % des branches. [CI du relais](https://github.com/pikipiki/heroes-goonk-relay/actions/runs/47501382544).

Le parcours d’une création solo révélait un rejet 503 après écriture du registre. `6eaa2a0` autorise la place humaine unique lorsque le pool connaît la composition. Le test vérifie l’accès de l’hôte, les données de présence, le rejeu de création et la restauration de la place au redémarrage, sans lancer un moteur pour un aperçu. Une configuration sans place reste invalide et l’ancien serveur exige deux places. Les 60 tests Linux passent. Le relevé atteint 100 % des lignes, 96,39 % des branches et 95,75 % des fonctions. [CI du relais corrigé](https://github.com/pikipiki/heroes-goonk-relay/actions/runs/47503223491).

## Scénarios de non régression backend

- Création concurrente, limite de parties, réservation et conflit ETag ; aucune double allocation ni écrasement silencieux.
- Invitation valide/invalide, expiration, normalisation des codes, droits de chaque siège et suppression d’une partie inactive.
- Upgrade avec origine/protocole autorisés ou refusés, reconnect/remplacement du même siège, trames binaires et client lent.
- Checkpoint valide, version précédente, checksum invalide, objet absent, timeout, interruption et reprise après redémarrage.
- Lancement VCMI, détection de disponibilité, échec de démarrage, arrêt SIGTERM, nettoyage et conservation du dernier checkpoint durable.
- Notifications idempotentes selon les garanties existantes, destinataire correct, erreur du fournisseur et absence de jetons sensibles dans les journaux.
- Contrats frontend/backend sur routes, payloads, erreurs, délais et versions ; les doubles de tests ne remplacent pas le parcours réel avec moteur.

Employer Vitest pour les décisions et cas d’usage Node ; ajouter des tests d’intégration locaux des adaptateurs et conserver les preuves natives. La couverture ne prouve pas seule l’absence de course, perte de sauvegarde ou faille : ces garanties demandent des scénarios explicites.

## Priorité et limites de l’évaluation

Le premier bénéfice attendu est dans le pool de parties et sa séparation des routes et du cycle de vie du moteur, car ces responsabilités évoluent ensemble dans le même module. Le service possède déjà une base modulaire et des injections utiles : conserver ces points forts. Cette lecture ne démontre pas une vulnérabilité ou une panne actuelle.

Le moteur C++ n’a pas été audité en profondeur ici. Examiner un éventuel refactoring natif séparément, avec ses propres contrats, tests, historique de sauvegardes, instructions moteur et compilation `ninja -j32 html5`. Il n’est pas nécessaire de le réécrire pour bénéficier de TypeScript et DDD sur la couche Node.

Le lot `f0e4b8f` vérifie le rejeu d’une notification à la suite d’un échec transitoire. Une horloge contrôlée avance le délai de reprise de 30 secondes. Le véritable processus de test écrit la sauvegarde, le relais l’enregistre une seule fois, puis les deux tentatives portent le même siège, jour et numéro de révision. **56 tests passent avec Node 22 sous Linux**, à 100 % des lignes, 95,67 % des branches et 96,23 % des fonctions. Les branches résiduelles restent suivies en B00.

Le lot `f1ae7ec` ajoute le cas d’un conflit sur l’écriture finale du registre, après le nettoyage des sauvegardes. La partie reste retirée du pool et la suppression peut être rejouée. La seconde partie conserve sa place. Les 56 tests locaux Linux réussissent, avec 100 % des lignes, 95,86 % des branches et 95,75 % des fonctions. Le pool atteint 93,27 % des branches dans ce relevé.

### B00 Relevé croisé des branches

Le relais `162d0da` passe **88 tests** sous Node 22.11, et sa [CI Linux](https://github.com/pikipiki/heroes-goonk-relay/actions/runs/47544703523) réussit. Le relevé du runner Node couvre **1 531 lignes sur 1 531, 212 fonctions sur 212 et 1 054 branches sur 1 062**. Le même ensemble de 88 tests mesuré avec `npm --prefix tests/quality run baseline -- relay` sous Node 26.8.2 et c8 donne **1 531 lignes sur 1 531, 93 fonctions sur 93 et 1 208 branches sur 1 231**, pour les huit sources actives. Les deux outils comptent des ensembles différents. Les chiffres des branches restent propres à chaque mesure.

| Branche relevée | Contrat ou existence du parcours | Suite avant B01 |
| --- | --- | --- |
| `hosted-match-pool.mjs:90` | L’activité d’une partie est revérifiée après la lecture asynchrone du checkpoint. La nouvelle épreuve de correction d’horloge rejoue un réveil concurrent et couvre ce garde. | Préserver ce comportement et le test de mutation qui échoue si le garde disparaît. |
| `hosted-match-pool.mjs:411` | `test/hosted-match-pool.test.mjs` force le stockage à répondre 412 pendant l’admission, observe 503 et vérifie l’absence de siège en mémoire. Le rejeu suivant admet le joueur. | Rapprocher les emplacements du rapport avec le code et son compteur. Le contrat est déjà exécuté. |
| `native-match.mjs:79` | Le rappel d’intervalle n’appelle `synchronize` qu’en l’absence de transfert actif. À l’arrêt, le transfert en cours est attendu, l’intervalle est déjà annulé et les deux écritures finales sont séquentielles. | Vérifier le contrat lors d’une réduction ciblée de dette sous tests. |
| `server.mjs:67` | L’upgrade de WebSocket rejette déjà une demande sans le protocole `binary` avant l’appel à `handleUpgrade`. Le sélecteur rappelle le même prérequis. | Garder les tests des deux côtés de la frontière et qualifier le garde redondant séparément. |

Rapports locaux `/tmp/goonk-dec5-relay-clock-final.lcov` et `tests/quality/coverage-baseline/relay/`. B00 reste ouvert. Aucune exclusion de mesure ni modification des sources du service n’est appliquée.

### B00 Registre antérieur aux options de jeu

Le nouveau test crée une partie puis réinstancie le pool avec le même registre, dans lequel les anciens champs `cheatsAllowed`, `turnMinutes` et `humanSeats` sont absents. Une création rejouée avec les valeurs par défaut retrouve le même identifiant et les mêmes places. Une demande avec un autre délai reçoit 409. Le registre ne reçoit qu’une seule écriture et le moteur reste inactif. La requête et le stockage sont simulés en mémoire. Sans les valeurs par défaut, le test échoue car le rejeu reçoit 409. Rapport négatif `/tmp/goonk-dec5-relay-legacy-negative.log`.

Les **89 tests** passent sous Node 22.11 avec **1 531 lignes sur 1 531, 212 fonctions sur 212 et 1 056 branches sur 1 064** pour les huit sources de production. Rapports `/tmp/goonk-dec5-relay-legacy-final.log` et `/tmp/goonk-dec5-relay-legacy-final.lcov`. La mesure c8 de la même suite donne **1 212 branches sur 1 233**, 1 531 lignes sur 1 531 et 93 fonctions sur 93. Rapport `/tmp/goonk-dec5-relay-legacy-c8.log`. Le commit `fac06d3` est poussé et sa [CI Linux](https://github.com/pikipiki/heroes-goonk-relay/actions/runs/47551209217) réussit. Le relais reste en B00.

### B00 Arrêt du relais pendant l’écriture finale d’un worker

Le test demande l’arrêt avec une partie active et suspend, par promesse, la fin de son worker après l’annulation. Le relais rend immédiatement la partie non jouable, ne démarre aucune autre partie et attend la fin de l’écriture simulée. La seconde partie reste en attente avant et après l’arrêt. Aucune entrée du registre ni sauvegarde n’est retirée. Le test appelle les gestionnaires directement, avec stockage et requêtes en mémoire.

Le test échoue si le garde d’arrêt est supprimé. La demande attendue comme occupée annonce alors un démarrage. Rapport `/tmp/goonk-dec5-relay-shutdown-negative.log`. Les **90 tests** passent sous Node 22.11 avec **1 061 branches sur 1 068**, **1 531 lignes sur 1 531** et **212 fonctions sur 212**. Rapport `/tmp/goonk-dec5-relay-shutdown-final.lcov`. c8 relève **1 217 branches sur 1 237**, avec les 1 531 lignes et les 93 fonctions au complet. Rapport `/tmp/goonk-dec5-relay-shutdown-c8.log`. Le commit `1166e98` est poussé et sa [CI Linux](https://github.com/pikipiki/heroes-goonk-relay/actions/runs/47554542051) réussit.

### B00 Aperçu d’une partie ancienne avec deux joueurs connectés

Le test ouvre les deux sièges d’une partie active avec le pool en mémoire. L’horloge est avancée au-delà du délai de rétention. La requête d’aperçu renvoie toujours la bonne partie, deux joueurs connectés et le renvoi désactivé. Le stockage n’est ni consulté pour la rétention, ni écrit, ni nettoyé. Le worker simulé reste en place jusqu’à l’arrêt du test.

Les **91 tests** réussissent. Les huit sources de production couvrent **1 531 lignes sur 1 531 et 212 fonctions sur 212** sous Node 22.11. Le relevé produit **1 059 branches sur 1 066**, avec sept branches restantes comme pour la mesure précédente. c8 produit **1 217 branches sur 1 236**, 1 531 lignes sur 1 531 et 93 fonctions sur 93. Les dénominateurs des mesures V8 varient selon les parcours instrumentés. Les rapports `/tmp/goonk-dec5-relay-active-preview.lcov` et `/tmp/goonk-dec5-relay-active-preview-c8.log` conservent les deux vues.

### B00 Alerte après changement de joueur le même jour

Les suites de reprise et d’alertes du processus natif ont chacune leur fichier et réutilisent le faux exécutable de `test-support/native-match-fixture.mjs`. Le nouveau cas restaure un checkpoint, persiste une position différente avec le même jour et le même joueur sans émettre d’alerte, puis restaure cette nouvelle révision. Le jour reste identique lorsque la main passe au second siège. L’alerte du second siège est émise seulement après la persistance de la révision 3. Sur une copie où la comparaison de siège est retirée, le test échoue car l’alerte manque.

Les **92 tests** passent sous Node 22.11 et sous Node 26.8 avec c8. Les lignes restent à **1 531 sur 1 531**, les fonctions à **212 sur 212** sous Node et **93 sur 93** sous c8. Les branches atteignent **1 061 sur 1 068** sous Node et **1 220 sur 1 237** sous c8. Rapports `/tmp/goonk-dec5-relay-same-day.lcov`, `/tmp/goonk-dec5-relay-same-day-c8.log` et `/tmp/goonk-dec5-relay-same-day-negative.log`.

### B00 Configuration de la destination privée

Le test appelle `createRelay` sans requête ni socket. Il fournit un registre de sièges dont la lecture doit échouer, puis vérifie que la configuration est refusée avant toute lecture. Les cas couvrent une clé absente ou invalide, un port absent ou fractionnaire et les limites hors plage. La CI de [`04f0560`](https://github.com/pikipiki/heroes-goonk-relay/actions/runs/47557413329) a validé le lot précédent.

Les **93 tests** passent sous Node 22.11 et sous Node 26.8 avec c8. Les huit sources couvrent **1 531 lignes sur 1 531** et toutes leurs fonctions dans les deux rapports. Les branches sont à **1 065 sur 1 072** sous Node et **1 222 sur 1 238** sous c8. Les sept branches non couvertes de Node restent à rapprocher des cas de c8. Rapports `/tmp/goonk-dec5-relay-config.lcov` et `/tmp/goonk-dec5-relay-config-c8.log`.

### B00 Entretien pendant la suppression d’une partie

Le scénario en mémoire compare le passage de l’entretien avant et après l’écriture persistante qui marque la suppression d’une partie. La requête est un flux local et l’écriture est suspendue par une promesse. L’entretien termine la vérification d’une autre partie. Aucun nettoyage de la partie en cours de suppression ne se produit pendant l’écriture suspendue. La reprise de l’écriture laisse une seule suppression et conserve l’autre partie. La suite comprend **94 tests** et relève **1 064 branches sur 1 071** sous Node 22.11 et **1 225 branches sur 1 240** sous c8. Les 1 531 lignes et toutes les fonctions passent dans les deux mesures. Rapports `/tmp/goonk-dec5-relay-sweep-pending.lcov` et `/tmp/goonk-dec5-relay-sweep-pending-c8.log`.

### B00 Entrée supprimée pendant un balayage

Le balayage garde un itérateur sur le registre initial pendant qu’une promesse suspend le contrôle de la première partie. Le propriétaire supprime la deuxième partie via un flux HTTP en mémoire. La reprise du balayage ignore l’entrée devenue obsolète et vérifie la troisième partie. Le test vérifie exactement les lectures du stockage et le seul nettoyage de la partie supprimée. Sans la garde qui relit le registre, le runner Node signale l’accès à une entrée absente et la troisième partie est ignorée. L’essai mutant reste temporaire.

Les **95 tests** du relais passent. Node 22.11 donne **1 531 lignes sur 1 531, 212 fonctions sur 212 et 1 064 branches sur 1 071** pour le même périmètre que précédemment. C8 donne **1 222 branches sur 1 237**, 1 531 lignes et 93 fonctions couvertes sur 1 531 et 93, après filtrage des huit sources applicatives. Les deux outils conservent leur nombre précédent de branches sans passage. La preuve cible une possibilité distincte au sein d’une branche déjà comptée. Rapports `/tmp/goonk-dec5-relay-obsolete-entry.log`, `/tmp/goonk-dec5-relay-obsolete-entry.lcov`, `/tmp/goonk-dec5-relay-obsolete-entry-mutation.log` et `/tmp/goonk-dec5-relay-obsolete-entry-c8`.

### B00 Partie connectée au moment du balayage

La fenêtre d’inactivité est dépassée pendant que deux joueurs occupent les sièges. Le test appelle le déclencheur du balayage, puis la consultation de présence. Le relais conserve les connexions et le siège hôte et ne lit pas le checkpoint. Dans une copie temporaire, enlever la garde dédiée à la partie active déclenche précisément la lecture interdite. Les **95 tests** passent. Node 22.11 visite désormais **1 065 branches sur 1 071** ainsi que les 1 531 lignes et 212 fonctions des huit sources. Rapports `/tmp/goonk-dec5-relay-connected-sweep{.log,.lcov,-mutation.log}`. La [CI `b9b3f90`](https://github.com/pikipiki/heroes-goonk-relay/actions/runs/47565325152) a confirmé le sous-lot précédent.

### B00 Collisions d’invitations dans le registre

Un double du générateur d’identifiants et un registre en mémoire provoquent deux conflits. Le premier oppose deux parties. Le second touche deux sièges d’une partie de huit joueurs. Le relais renvoie 409 sans écrire le doublon et une nouvelle tentative avec un identifiant distinct réussit. Les deux mutations temporaires qui enlèvent séparément les gardes renvoient 201 à la place du 409 attendu. Les requêtes unitaires restent des flux locaux.

Les **96 tests** réussissent. Node 22.11 relève **1 066 branches sur 1 073**, 1 531 lignes et 212 fonctions couvertes sur 1 531 et 212. La commande canonique c8 sous Node 26.8 relève **1 230 branches sur 1 243**, 1 531 lignes et 93 fonctions couvertes sur 1 531 et 93. Le nombre de branches instrumentées a changé sur ce parcours. Les rapports `/tmp/goonk-dec5-relay-invite-alias-final{.log,.lcov}`, `/tmp/goonk-dec5-relay-invite-alias-baseline.log` et les deux journaux de mutation conservent les résultats exacts.

### B00 Démarrage natif sans port de jeu

La configuration hébergée de test ne fournit ni liste de sièges ni port. Le superviseur charge la référence de sauvegarde avec le verrou de siège, transmet la liste vide au sélecteur de carte, puis refuse le lancement avant toute persistance. Le test utilise un stockage en mémoire et ne lance aucun processus natif sous cette configuration invalide. **97 tests** passent. Node 22.11 relève **1 066 branches sur 1 071** ainsi que les 1 531 lignes et 212 fonctions couvertes sur 1 531 et 212. Rapports `/tmp/goonk-dec5-relay-native-port{.log,.lcov}`.

### B00 Alerte de rencontre après reprise

Une rencontre envoie une alerte quand le premier checkpoint est durable. Le processus redémarre avec ce checkpoint, puis écrit une deuxième révision avec les mêmes marqueurs de rencontre et de tour. Le test vérifie l’écriture de la révision 2 et une seule alerte au défenseur, rattachée à la révision 1. Retirer la comparaison des marqueurs dans une copie temporaire fait apparaître une deuxième alerte et échouer le test.

Les **97 tests** passent sous Node 22.11. Le rapport c8 couvre les huit sources, avec 1 531 lignes sur 1 531, 93 fonctions sur 93 et 99,19 % des branches. Voir `/tmp/goonk-dec5-relay-encounter-same-marker-all.log` et `/tmp/goonk-dec5-relay-encounter-same-marker-mutation.log`. La [CI du sous-lot `c041b3b`](https://github.com/pikipiki/heroes-goonk-relay/actions/runs/47566259258) est verte. Reprendre les chemins de libération des réservations et les variantes de requêtes suivies dans le pool.

### B00 Capacité du journal de connexion

Le test envoie 501 tentatives à travers les flux locaux du pool avec une horloge fixe et un processus de jeu simulé. Le journal conserve la deuxième tentative et la plus récente, puis accepte leurs résultats dépourvus de mesures optionnelles. La première tentative reçoit le même code de réponse, mais ne génère plus d’entrée de diagnostic. Retirer la règle de capacité dans une copie temporaire fait apparaître une entrée en trop.

Les **98 tests** passent sous Node 22.11. Le rapport c8 mesure **1 239 branches sur 1 247**, 1 531 lignes sur 1 531 et 93 fonctions sur 93 pour les huit sources. Voir `/tmp/goonk-dec5-relay-trace-retention{.log,/lcov.info,-mutation.log}`. La [CI de `683835e`](https://github.com/pikipiki/heroes-goonk-relay/actions/runs/47567158112) a confirmé l’étape précédente. Restent les refus de demandes pendant la suppression d’une partie, la remise à disposition des réservations et les deux gardes de transport et de synchronisation.

### B00 Invitation pendant la suppression de partie

Le stockage simulé suspend la première écriture qui marque la partie pour suppression. Pendant cette attente, une demande via son code d’invitation renvoie `409 retry`. Après confirmation de la suppression, la même demande renvoie `401 invalid-invite`. Le test vérifie l’unique suppression durable et zéro démarrage natif. Enlever la garde dans une copie temporaire change la première réponse en `409 host-offline` et fait échouer le contrôle.

Les **99 tests** passent. C8 mesure **1 242 branches sur 1 249** et couvre toutes les lignes et fonctions des huit sources. Voir `/tmp/goonk-dec5-relay-claim-during-removal{.log,/lcov.info,-mutation.log}`. La [CI du sous-lot `64bd454`](https://github.com/pikipiki/heroes-goonk-relay/actions/runs/47567755401) a confirmé le contrôle du journal.

### B00 Reprise d’une invitation après conflit de version

Un changement de version concurrent provoque un refus de l’écriture de l’invitation. Le relais relit le registre, répond `503 retry` et ne persiste aucun siège. La deuxième tentative écrit avec la nouvelle version. Une troisième demande avec le même identifiant rend exactement le résultat durable sans nouvelle écriture. Si le refus après conflit est retiré, le témoin renvoie prématurément 200 et le test échoue.

Les **100 tests** réussissent. C8 mesure **1 243 branches sur 1 250** et 100 % des lignes et fonctions sur les huit sources. Le total de branches a augmenté de un. Voir `/tmp/goonk-dec5-relay-claim-registry-retry{.log,/lcov.info,-mutation.log}`. La [CI de `d386440`](https://github.com/pikipiki/heroes-goonk-relay/actions/runs/47568201499) a confirmé le sous-lot précédent.

Le scénario vérifie aussi le refus `400` d’un contenu JSON `null` et d’une demande dépourvue d’identifiant. Le test démarre avec une deuxième partie dans le registre et contrôle sa conservation à l’identique après confirmation de l’invitation. Une copie temporaire qui ne conserve que la partie modifiée échoue sur cette assertion. Les **100 tests** passent. C8 mesure **1 249 branches sur 1 253** et 100 % des lignes et fonctions. Rapports `/tmp/goonk-dec5-relay-claim-other-match{.log,/coverage-final.json,-mutation.log}`. La [CI de `d2e0e4b`](https://github.com/pikipiki/heroes-goonk-relay/actions/runs/47568543307) est verte.

| Entrée à zéro dans c8 | Source exacte et accès |
| --- | --- |
| `hosted-match-pool.mjs:75`, col. 5–6 | Un espace entre `}` et `finally`. Les assertions de reprise du registre vérifient les mises à jour et la libération. |
| `hosted-match-pool.mjs:232`, col. 7–8 | Un espace entre `}` et `finally`. Deux tests vérifient les effets de fin de suppression et de nouvelle réservation. |
| `native-match.mjs:79`, col. 18–34 | `return inFlight`. La sonde ne lance la synchronisation que si aucun appel n’est actif. La sortie du processus arrête la sonde, attend l’appel courant et lance ensuite les synchronisations séquentiellement. |
| `server.mjs:67`, col. 69–76 | `: false` dans le choix du sous-protocole. La mise à niveau refuse déjà les demandes qui ne proposent pas `binary`, avant `handleUpgrade`. |

Les quatre entrées demeurent incluses. Le rapport n’atteint pas le seuil strict de B00. Poursuivre la caractérisation des frontières actives avant tout nettoyage de branche ou évolution de l’outil de mesure.

### B00 Ordre des sauvegardes lors de l’arrêt

Une archive de `c278cf2` sous Node 22.11 reproduit les quatre plages à zéro et les **100 tests** réussis. Le nouveau test suspend l’acquittement de la première sauvegarde avec une promesse contrôlée. Il attend la sortie du processus de jeu fictif, vérifie qu’une seule écriture a été lancée, puis acquitte la révision 1. La révision 2 reprend les octets du checkpoint actualisé et le superviseur rend le statut de sortie attendu.

Les **101 tests** réussissent. C8 couvre 1 531 lignes et instructions sur 1 531, 93 fonctions sur 93 et **1 251 branches sur 1 255**, avec les quatre mêmes plages à zéro. Journaux `/tmp/goonk-dec6-relay-exact-c8.log` et `/tmp/goonk-dec6-relay-shutdown-final.log`, détails `/tmp/goonk-dec6-relay-shutdown-coverage/coverage-final.json`. Le delta du relais est limité à `test/native-match.test.mjs`. La [CI de `c278cf2`](https://github.com/pikipiki/heroes-goonk-relay/actions/runs/47568886610) a confirmé le sous-lot précédent. B00 reste ouvert et les prochains lots backend attendent les portes qualité.

La [CI de `2570503`](https://github.com/pikipiki/heroes-goonk-relay/actions/runs/47584684945) passe sous Node 22. Pour vérifier l’incidence du collecteur, les 101 tests ont aussi tourné sous Node 26.8. Ils donnent 1 249 branches sur 1 253 et les mêmes quatre plages à zéro. Toutes les lignes, instructions et fonctions sont couvertes. Le relevé officiel du lot reste celui sous Node 22.11. Rapport `/tmp/goonk-dec6-relay-node26.log`.

Dans une archive temporaire, enlever les deux gardes identifiées donne 1 250 branches sur 1 252. Les deux espaces devant `finally` restent les seules entrées à zéro. Enlever uniquement ces caractères dans cette archive conduit à 1 248 branches sur 1 248 avec les mêmes 101 tests. La mesure dépend donc de ces plages sans instruction. Ces essais n’affectent ni le dépôt du relais, ni le format, ni le seuil officiel. Rapports `/tmp/goonk-dec6-relay-guard-probe.log` et `/tmp/goonk-dec6-relay-whitespace-probe.log`.

### B00 Seuil de couverture par fichier

Le sous-lot de finalisation s’appuie sur les cas d’arrêt, de conflit et de gestion de registre déjà exécutés. Dans `native-match.mjs`, la sonde et l’arrêt sérialisent l’appel privé qui persiste le checkpoint. Dans `server.mjs`, toute requête admise à la négociation a déjà proposé `binary`. Les gardes redondantes de ces fonctions privées sont retirées. Dans `hosted-match-pool.mjs`, la réconciliation est encore exécutée à la sortie et la réservation ainsi que l’identifiant de suppression sont libérés avant résolution ou rejet. Le résultat explicite puis le nettoyage de promesse remplacent les deux plages sans instruction relevées précédemment.

Le lot est validé depuis le checkout du relais **au-dessus de `2570503`**. Les **101 tests** réussissent sous Node 22.11 et son contrôle global à **100 % des lignes, branches et fonctions** passe. C8 applique en plus les quatre seuils par fichier avec découverte des huit sources racine et confirme **1 531/1 531 lignes, 1 531/1 531 instructions, 93/93 fonctions et 1 249/1 249 branches**. Les rapports locaux figurent sous `/tmp/goonk-dec6-relay-integrated.vpw72b6x/{node.log,relay.lcov,c8.log,c8}`. Le workflow `relay.yml` reprend les seuils du runner Node et conserve l’artefact LCOV. B00 attend la vérification de ce run. B01 et le DDD attendent G0 à G5.

### B00 Reprise après un refus de connexion

Le [run Linux de `8827492`](https://github.com/pikipiki/heroes-goonk-relay/actions/runs/47696805238) réussit les 101 tests et atteint 100 % sur les lignes et branches du runner Node. Il échoue au seuil des fonctions. Son LCOV situe l’unique fonction à zéro dans le gestionnaire `error` de la sonde de connexion au moteur, à la ligne 531 de `hosted-match-pool.mjs`. Une connexion refusée sur un vrai socket arrivait par hasard sur le poste local.

Le test de sonde émet de façon déterministe une expiration, puis un refus `ECONNREFUSED`. Il vérifie la fermeture de chaque socket, la tentative suivante et l’état non prêt jusqu’à l’abandon. Les **101 tests**, le contrôle Node et le contrôle c8 par fichier passent. C8 mesure **1 250/1 250 branches**, **1 531/1 531 lignes et instructions** et **93/93 fonctions**. Les rapports locaux sont dans `/tmp/goonk-dec6-relay-refusal.Q4LUfnqN`. La prochaine vérification est le run Linux du test corrigé.

Le [run Linux de `ea25acd`](https://github.com/pikipiki/heroes-goonk-relay/actions/runs/47697132125) confirme B00. Les seuils de couverture Node 22, les 101 tests, l’artefact LCOV et l’audit production passent. Les seuils complémentaires c8 par fichier sont consignés ci-dessus. B01 attend la clôture des portes G1, G2, G4 et G5 du jeu.

### B01 Politique de rétention

Les [portes communes](lots/PORTES-validation-commune-2026-12-23.md) et la [preuve du relais à `c6788c6`](https://github.com/pikipiki/heroes-goonk-relay/actions/runs/51872591081) permettent de préparer l’extraction. Le témoin exécute 103 essais et couvre le changement d’horloge pendant la lecture du dernier checkpoint. La [PR 1 du relais](https://github.com/pikipiki/heroes-goonk-relay/pull/1) contient les témoins préalables.

Le contrat autonome destiné à la génération comporte une source `.mts` sans dépendance, une durée exportée de `1_814_400_000` ms et deux prédicats à paramètres numériques explicites. `creationIsStale(createdAt, currentTime)` renvoie vrai quand `createdAt <= currentTime - inactivityLimit`. `checkpointProtects(lastCheckpointAt, currentTime)` renvoie vrai quand `lastCheckpointAt > currentTime - inactivityLimit`. Les deux comparaisons utilisent l’horodatage reçu et la valeur zéro du checkpoint suit la comparaison ordinaire.

| Horloge fictive | Horodatage évalué | Création périmée | Checkpoint protecteur |
| ---: | ---: | :---: | :---: |
| 2 000 000 000 | 185 599 999 | oui | non |
| 2 000 000 000 | 185 600 000 | oui | non |
| 2 000 000 000 | 185 600 001 | non | oui |
| 2 000 000 000 | 0 | oui | non |

Le pool lit l’horloge une première fois pour la création et à nouveau après la résolution de `lastCheckpointAt`. Le contrôle du match actif garde sa place dans cette seconde décision. La lecture du stockage, l’attente de l’écriture de la marque de retrait et le nettoyage conservent leurs effets et leur ordre. Le pool importe une sortie `.mjs` émise par la compilation stricte pour préserver Node 22.0 et son export historique `inactivityLimit`. La CI doit vérifier l’émission à l’octet près, la couverture par fichier, les courses et la qualification des deux images.

Le manifeste de génération peut contenir le contrat et les cas fictifs sans fichier du relais. Le circuit actuel ne prend en charge que les conversions avec une entrée JavaScript du dépôt frontend et une destination `src/browser` ou `src/scripts`. La génération B01 attend un profil synthétique qualifié et la relecture du lot exact.

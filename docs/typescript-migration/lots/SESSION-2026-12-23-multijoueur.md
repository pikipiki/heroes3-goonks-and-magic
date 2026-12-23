# Multijoueur, 23 décembre 2026

Branche `quality/agent-multijoueur-20261223`, à partir de `77a7f632`. Travail hors migration, demandé par le propriétaire. La branche se fusionne après la fin de la migration. Rien n’est publié. Aucune phase ne change d’état.

## Vitesse des combats

### Delta

- Les réglages proposent « Vitesse des combats » : Lente, Normale ou Rapide. Normale reste la valeur par défaut. Le choix est gardé sur l’appareil et repris à chaque partie (`web/battle-speed.mjs`).
- Le pont natif publie `battleSpeed` et reçoit la commande 125, limitée aux valeurs 1 à 3. Le format des sauvegardes ne change pas.

### Mesures

Moteur recompilé, Chromium puis WebKit, durée du premier tour de monstres. Les deux premières lignes partent de la même sauvegarde. La troisième vient d’un autre combat du même scénario.

| Départ                    | Normale  | Rapide   |
| ------------------------- | -------- | -------- |
| Même sauvegarde, Chromium | 7 270 ms | 5 251 ms |
| Même sauvegarde, WebKit   | 7 107 ms | 4 823 ms |
| Autre combat, Chromium    | 7 245 ms | 5 471 ms |

Le gain est d’environ 30 % depuis la même sauvegarde, avec une mesure par case. Les pertes varient d’un combat à l’autre, à la même vitesse aussi : ces essais ne comparent pas les résultats à tirage égal.

## Retour automatique dans une partie hébergée

### Delta

- `web/hosted-link.mjs` surveille la connexion : fermeture, 30 s sans message du serveur, contrôle 4 s après le retour sur la page. Le temps passé page cachée ou moteur occupé ne compte pas.
- `web/hosted-reconnect.mjs` relance la reprise après 1, 2, 4, 8 puis 15 s, pendant dix minutes au plus. Le retour du réseau ou de la page relance un essai tout de suite.
- Un message français ou anglais dit ce qui se passe et propose le retour au menu. Si le dernier ordre n’a pas été confirmé, le joueur est invité à le vérifier. Aucun ordre n’est renvoyé.
- Une place reprise par un autre appareil arrête les essais. Si le serveur ne donne pas la raison de la fermeture, le jeu demande au joueur avant de revenir.
- `web/hosted-match-connection.mjs` reprend la connexion extraite de `web/hosted-turn-notifications.mjs`. Le client natif n’ouvre plus sa fenêtre de déconnexion dans une partie hébergée.

### Essais

`hosted-reconnect-native-e2e.mjs` utilise le moteur du navigateur, le serveur natif et un relais de remplacement, avec Chromium et WebKit.

| Situation          | Retour sur la carte |
| ------------------ | ------------------- |
| Coupure franche    | 0,6 à 1,1 s         |
| Réseau absent 1 s  | 1,6 à 1,9 s         |
| Réseau absent 10 s | 15,1 à 15,4 s       |
| Réseau absent 60 s | 60,8 à 61,1 s       |
| Connexion muette   | 29,9 à 31,1 s       |

Avant ce changement, le joueur devait reprendre la partie lui-même et une connexion muette n’était pas signalée.

### Limites

- La mise en veille d’un vrai téléphone n’a pas été essayée, ni la fin de partie. Les dix minutes sont vérifiées par un test unitaire.

## Retour pendant un combat

### Delta

- Le serveur ne revient jamais en arrière. Au début d’un combat qui engage un joueur, il garde en mémoire l’état de la partie, puis chaque message envoyé (`serverapp/BattleRecording.h`, `HostedBattleServer.h`). Le joueur qui revient reçoit cette suite : il revoit le combat avec les mêmes tirages et les mêmes ordres, puis reprend au tour attendu.
- Tous les joueurs peuvent revenir pendant ce combat, y compris ceux qui n’y participent pas et l’adversaire d’un combat entre joueurs.
- Avant un pas de héros qui peut déclencher un combat, le serveur sauvegarde la partie. Il ajoute les ordres reçus au départ d’un joueur (`BattleJournal.h`). Un serveur relancé rejoue ce pas et ces ordres, puis compare les tirages et les unités à l’état enregistré.
- Une sauvegarde suit la fin du combat : une défaite reste acquise après un arrêt du serveur.
- Le serveur hébergé n’accepte « recommencer le combat » que s’il l’a proposé, et plus après un retour en cours de combat.
- Un message explique que le jeu rejoue les coups déjà joués. Il se ferme quand le joueur reprend la main.
- Correction du retour automatique : fermer le message « Connexion rétablie » arrêtait la surveillance de la connexion.

Le protocole et le format des sauvegardes ne changent pas. Le journal du combat est une ligne ajoutée après la sauvegarde, comme le repère de tour existant.

### Essais

`hosted-battle-return-native-e2e.mjs` joue avec le moteur du navigateur et le serveur natif, dans Chromium et WebKit : déploiement, premier tour, tours suivants, retour de l’autre joueur, arrêt du serveur, défaite, choix d’un niveau et combat entre joueurs. Le serveur précédent refuse le retour et le parcours échoue.

| Mesure, serveur natif sur Mac                        | Résultat         |
| ---------------------------------------------------- | ---------------- |
| Sauvegarde avant un combat, carte 144x144            | 4 à 8 ms         |
| État gardé au début du combat, carte 144x144         | 571 Ko, 4 à 5 ms |
| Sauvegarde avec 19 ordres, carte 144x144             | 579 Ko           |
| Préparation du retour, carte 36x36, 10 à 94 messages | 6 à 16 ms        |
| Connexion rétablie, carte 144x144                    | 1,0 à 1,1 s      |
| Retour après 87 messages, animations comprises       | 28 s             |

Les cartes mesurées sont au premier jour. Une partie avancée donne une sauvegarde plus grande.

### Limites

- Le joueur revoit tout le combat à la vitesse réglée. Un long combat demande donc plusieurs minutes.
- Si le serveur s’arrête sans qu’un joueur ait quitté la partie, il repart de la dernière sauvegarde, comme avant.
- Une attaque lancée par l’ordinateur et un combat déclenché par un script ne sont pas journalisés. Le retour fonctionne tant que le serveur tourne. Après un arrêt, la partie repart de la dernière sauvegarde.
- Le combat contre une ville ou un héros de l’ordinateur n’a pas été essayé : il demande le client natif des joueurs ordinateur.
- Si l’absent ne revient pas, la partie attend. Rien n’indique encore à l’adversaire qu’il attend un absent.

## Reprise

Compiler le moteur avec `bash scripts/wasm-native/build-engine.sh`. Les archives d’`outputs/` ne contiennent pas ces changements C++. Avec l’ancien moteur, le réglage reste désactivé et sa fenêtre de déconnexion s’ouvre encore. Le retour pendant un combat ne change que le serveur natif et le site. Prochaine étape : essayer un combat contre un joueur ordinateur sur un serveur Linux.

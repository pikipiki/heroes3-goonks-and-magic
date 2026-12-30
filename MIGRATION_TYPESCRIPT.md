# Migration TypeScript et relais entre assistants

Ce fichier est le point d’entrée commun à lire à chaque nouvelle session et après toute reprise de contexte. Il porte l’état courant de la migration de Heroes Goonk. Les conversations et mémoires propres aux outils ne remplacent pas cet état versionné.

La cible de l’interface est **React avec TypeScript strict et MUI**. Les écrans, menus et dialogues passent progressivement à des composants `.tsx` réutilisables. Les règles de jeu, le pont natif, les workers et le rendu canvas restent derrière des contrats TypeScript. Le moteur WebAssembly demeure propriétaire de l’état du jeu et des animations. Le relais Node suit sa migration TypeScript et DDD.

## P08/P09 — report du style hérité

Le contrôle mesure les diagnostics de style du JavaScript sous
l’extension TypeScript virtuelle avant la passe mécanique ou la revue
DeepSeek. La CI recalcule ce niveau depuis le prédécesseur actif,
avec un renommage et un AST exécutable vérifiés. Après indexation des
renommages, lancer depuis `tests/quality/` la commande
`QUALITY_BASE=<base-du-lot> node check-browser-signals.mts --transfer-migration-style`.
Indexer ensuite les références recalculées. Le total de style est
comparé au total virtuel de la base et peut uniquement diminuer.
Les nouveaux fichiers partent de zéro. Les règles propres aux
annotations, les contrôles de sûreté et le rejeu exact restent bloquants.

DeepSeek ajoute les types stricts, les types de retour explicites
et les imports de types groupés. Les groupes font huit appels en
parallèle dans le lanceur normal, avec au plus deux corrections par
fichier. Rejouer les réponses avant toute nouvelle demande et ne pas
reprendre les envois refusés par le contrôle automatique. Regrouper
environ 150 à 200 ports validés par qualification et par publication.
Mettre à jour le relais à la clôture du lot ou de la vague, puis
vérifier GitHub Pages et Safari. Les offres qui passent le rejeu et
les contrôles entrent dans le lot sur la foi de leurs résultats.

## Préparation du prochain lot P09

Le budget de performance des combats et le harnais qui transmet
les déclarations de fixtures sont intégrés sur la base de
qualification `164ff9d0a`. Le projet qualité strict et les trois
cas ciblés passent. Le lanceur de cycle de vie passe en TypeScript,
avec les mêmes parcours et les mêmes commandes après retrait des
types. Les 22 cas de contrôle sont verts avant et après. La fixture
des variantes mobiles est aussi portée à AST exécutable identique.
Les fixtures des réponses de campagne et des accusés de notification
sont également portées. Les 18 cas G2 et de contrôle des scripts
embarqués passent avec les deux fixtures typées. Six suites de la sixième vague ont rejoint la préparation après rejeu.
La passe mécanique en ajoute trois. Les 18 cas ciblés gardent
les mêmes noms et résultats. Deux témoins G2 de stockage et de
transfert d’armée sont aussi portés. Les deux horloges de test
passent en TypeScript avec 233 cas inchangés. G0 compte 1025
fichiers JavaScript actifs sur cette préparation.
Attendre Pages et Safari pour le lot de 93 ports avant de rattacher
ce travail à la révision publiée.

## Contrôle du lot séparé de 93 ports

Le lot séparé de 93 ports ramènera l’inventaire à 1043 fichiers
JavaScript actifs. Le rejeu public des suites passe sur `bf48ba545`.
Le dernier contrôle de couverture a rencontré des délais de tests
sous charge. Le prochain précontrôle répartit les mêmes fichiers
sur huit machines avec un seul processus Vitest par machine.
Les délais par test et seuils finaux restent identiques.
Les deux tests de contrat de la répartition vérifient les huit
shards. Les huit cas du préparateur compilent séparément les
fixtures simples et les fixtures Playwright, avec les mêmes
assertions. Les 24 cas ciblés passent sous Node 22. Le contrôle
mécanique calcule ses diagnostics finaux sur les candidats
qu’il compare. Le contrôle strict complet reste obligatoire.
Les huit mesures du précontrôle public suivant ont abouti. Le
rapprochement a révélé trois modules sans mesure complète. Le
registre G0 est réconcilié, le comparateur a un reçu natif vérifié
et les tests locaux couvrent le chemin d’archive du build TypeScript
ainsi que les cas de refus du préparateur.
Le dernier rejeu public a isolé trois espacements du témoin visuel
et un dépassement de délai du test de lint virtuel. Les espacements
sont corrigés et les trois sondes de ce témoin partagent un projet
TypeScript. Les 27 cas ciblés et le contrôle des signaux du navigateur
passent localement.

## Priorité du 29 décembre pour la suite P08 à P10

La préparation auditée compte 90 ports et 1046 fichiers JavaScript
actifs. Neuf suites P09 et deux outils P08 sont différés après
détection de valeurs `any` non vérifiées. Le constructeur de page
garde son port avec la déclaration du module de démarrage, dont le
fichier JavaScript gelé garde les mêmes octets. L’audit des 119
nouveaux fichiers TypeScript et les 19 cas ciblés passent.


Le relecteur applique les règles existantes contre les valeurs
`any` non vérifiées aux candidats Node sous `tests/*.test.mts`.
Les onze cas du harnais passent. Le témoin de la Pierre de savoir
passe ses deux cas sur Linux avec le même AST, mais son offre
reste écartée. La valeur de fixture issue de JSON.parse garde le type
`any` et doit être traitée avant l’intégration.

Les diagnostics des parcours navigateur utilisent le type Playwright
`Page` dans les fonctions qui appellent ses méthodes reconnues. Le
rejeu statique sur 101 scripts a retiré 710 diagnostics nets à AST
inchangé. Aucun de ces scripts ne passe encore le strict complet.
Les corrections suivantes partent de ces diagnostics actualisés.

Le port `build-ui` est préparé sur `migration/zero-js-build-ui-261229`.
La branche retire un fichier JavaScript actif et en compte 1047 sur la
base `3aac7d63a`. Les cinq sorties et les 20 cas existants sont
identiques. Le lint indexé et les trois projets TypeScript stricts
passent. Reprendre ce commit pour le lot P08, puis rejouer les contrôles
sur la révision groupée avant publication.

Le contrôle global des signaux est vert après correction des diagnostics
déjà présents sur `3aac7d63a`. Les 65 cas des 12 suites du harnais
rejouent à l’identique. Reporter ce commit dans le lot P08/P09 avant
sa qualification.

Trois fixtures de parcours sont migrées sur la même branche. Le lot
isolé compte 1044 fichiers JavaScript actifs. Les exports et les
45 cas des cinq suites de registre sont identiques. Rejouer les
parcours navigateur sur le lot final.

L’outil `screen-capture-process` rejoint la préparation P08. La branche
isolée compte 1043 fichiers JavaScript actifs avant réunion avec la
troisième vague. Les 32 cas de capture, de partitionnement et de
preuves G2 sont identiques et verts. La préparation combinée compte
95 ports et 1041 fichiers JavaScript actifs.

Deux ports P09 de la quatrième vague rejoignent la préparation.
Les trois cas de `era-henchmen-ai-no-actor` et
`era-map-eighth-upgrades` passent après retrait des sources JavaScript,
avec les mêmes noms et le même AST exécutable. Le contrôle ERA résout
les empreintes historiques depuis les transitions déjà enregistrées et
exige encore les empreintes exactes de départ et d’arrivée. La
préparation compte 97 ports et 1039 fichiers JavaScript actifs.

Le témoin binaire des calculs Henchmen rejoint ensuite la préparation.
Ses deux cas conservent leurs noms, résultats et AST exécutable après
retrait du JavaScript. Le premier tour de corrections ajoute le
témoin d’affichage du mithril. Ses deux cas passent après retrait,
avec le même AST et les mêmes noms. Le total est de 99 ports et
1037 fichiers JavaScript actifs. Dédupliquer ces ports si la vague
les retient aussi.

Les deux suites de campagne d’origine passent leurs huit cas sans
saut sur [GitHub Actions 52600283117](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52600283117).
Le workflow Linux dédié ne publie rien. Les deux suites doivent encore
être rejouées sur leurs ports avant intégration.

DeepSeek Flash produit les ports des scripts et des tests courants.
Codex prépare les contrats partagés et les dépendances, améliore le
harnais, relit les offres, vérifie les résultats et pilote les lots.
Les interventions directes se limitent aux helpers et contrats qui
débloqueront plusieurs fichiers, aux fichiers résiduels après deux
corrections, puis à C01–C04 et P10.
Le contrat commun des tests d’armée décrit les champs de saisie natifs,
le premier emplacement garanti et les fiches historiques sans identifiant.
Le reviewer reconnaît les directives TypeScript dans les commentaires.
Les textes de témoins restent soumis aux portes d’AST, de strict et de lint.

Le planificateur P08 sait déplacer les références des déclarations
`.d.mts`. Quatre outils ont encore des importateurs gelés. Leur
traitement doit préserver les chemins attendus par ces importateurs.
Le registre G2 suit les dépendances TypeScript des témoins. Le
contrôle des parcours résout les entrées comme le lanceur CI.
Le contrat commun des parcours natifs décrit le navigateur, les
actions de test, les services WoG et l’état réellement publié
par le moteur.
Le parcours des machines de guerre est typé et ses deux cas
Chromium ont été rejoués à l’identique.
Le contrat de la fixture de combat mobile permet le port du témoin
d’aperçu de résurrection avec le même cas et le même AST exécutable.
La liste des trois unités par défaut retire 24 diagnostics des offres
de combat. Deux offres de la troisième vague utilisent ce contrat.
Le contrat du livre de sorts conserve la garantie d’au moins un sort
quand la page en fournit. Le JavaScript émis reste identique.
Le témoin des changements de propriétaire d’armée conserve ses
deux cas pour les fiches courantes et historiques.
Le contrat des bonus d’artefacts décrit les entrées réellement émises
et les deux paramètres des sorts d’ouverture. Il permet le port du
témoin de l’Orbe du chaos, repris après deux corrections DeepSeek.
Le contrat des échanges décrit la paire de héros créée par défaut et
laisse les sélections DOM optionnelles. Il permet le port du témoin de
renvoi après changement de propriétaire sans changement d’AST exécutable.
Le contrat Node des noms de fichiers sans encodage explicite permet
de porter le test de syntaxe des modules publics à l’identique.
Les suites ERA migrées conservent leurs empreintes historiques
et associent chaque port vérifié à sa nouvelle empreinte.
Le contrat des Dragonlings expose les cinq paires et les options
existantes. Les deux cas du port ont été rejoués à l’identique.
Le pré-commit résout les scripts de contrôle dans leur extension
présente sur le checkout.

Traiter d’abord les helpers et les contrats de mocks dans l’ordre
de leurs dépendances. Pour chaque envoi, fournir les diagnostics
TypeScript strict de la copie `.mts` avec leurs positions, ainsi que
les signatures des imports utiles. Le prompt système fixe impose les
`import type` groupés après les imports de valeurs, les types de retour,
l’identité du code et des assertions, et un blocage expliqué si le
mock exige une modification d’exécution. Utiliser Flash avec réflexion
activée et effort `low` dès l’envoi initial.

Le registre durable réconcilie chaque vague, avec zéro réservation
ouverte avant la suivante et huit envois simultanés au plus. Les
diagnostics TypeScript, ESLint et de syntaxe accompagnent chaque offre
refusée aux deux tours de correction. Préserver les dépenses déjà
comptabilisées. Si le service devient indisponible durablement ou que
son solde est épuisé, le consigner et reprendre directement.

Le seuil d’ouverture des vagues de 50 est de 8 réussites sur 20.
Le préparateur infère les variables de test reprises depuis les
propriétés d’une fixture nommée. La comparaison sur 27 suites
mobiles réduit les diagnostics stricts de 978 à 321, sans hausse
sur aucune suite. Le lint et le rejeu restent requis pour chaque port.
L’inférence de `Page` couvre aussi les API de capture, d’attente et
de workers de Playwright. Les propositions qui ne réduisent pas les
diagnostics d’un fichier restent écartées du prompt.
Le projet qualité inclut les sources TypeScript des prototypes.
Les imports navigateur sous `/web/ui/` y prennent les types des
modules compilés depuis `src/browser/ui/`.
Le précontrôle public des 93 ports a relevé un import de type
généré avec un chemin local. La fixture utilise le type public
de Vitest et le préparateur écarte ces chemins.
Les copies de test du lint incluent le normaliseur d’AST. Les
processus Vitest sont limités à deux par shard de couverture.
Les preuves historiques reconnaissent l’entrée TypeScript du build
UI et le port du témoin de calcul des mercenaires.
Le témoin Playwright vérifie les cas valide et invalide dans
une seule compilation.
La preuve ERA des armées hors carte vérifie les trois sources
TypeScript du build UI avec leurs empreintes exactes.
Le contrôle des commentaires analyse les déclarations TypeScript
en mode ambiant.
Les huit témoins du préparateur partagent le même lot de compilation
pour éviter les délais dépassés sur les machines de couverture.
Le contrôle de lisibilité vérifie aussi les annotations portables
et la préparation des sondes de navigateur.
Le troisième essai a confirmé 9 ports et 94 cas. Lancer les vagues
dès le rapprochement du groupe 52537579522, avec une passe mécanique
gratuite, les diagnostics TypeScript exacts au premier appel et les
offres par extraits. Après au plus deux corrections, intégrer les
ports vérifiés et mettre les autres de côté pour un nouveau passage
après typage des aides partagées. Pour chaque port,
vérifier le strict, le lint et ses références, l’AST effacé et le
nombre exact des tests exécutés et réussis. Qualifier et publier
des lots de 150 à 300 avec une seule vérification complète, une
publication et Safari quand l’empreinte publique le requiert.

Préserver les 1063 fichiers gelés, toutes les branches, les sauvegardes,
les tests et les seuils. B00–B06 reste prêt sur la branche vérifiée
`9ce5e52` sans déploiement Render. Terminer l’audit des sources actives,
les 15 prototypes, les comparaisons de performance, la qualification
P10 et les preuves Pages et Safari finales. Pousser le relais après
chaque lot.

## File d’attente après la clôture P10

Commencer cette suite après la migration P08 et P09, la clôture
C01 à C04 et la validation de P10 publié sur `main` et GitHub Pages.
Préparer six lots séparés avec une qualification et une publication
Pages chacun. Préserver la compatibilité, les URL publiques, les
empreintes ERA et les 1063 fichiers gelés.

1. Rompre les huit cycles d’import actifs dans `src/`. Ajouter à
   `tests/quality/eslint.config.mjs` des contrôles bloquants des cycles
   et des frontières, dont les imports de `components` vers
   `containers` ou `pages` et ceux de `engine` vers `components`.
2. Auditer les adaptateurs impératifs résiduels de `src/browser/ui/`
   et `src/providers/material/`, y compris les cinq `useLayoutEffect`.
   Retirer le code mort seulement après preuve et préserver les ponts
   utilisés.
3. Ranger les fichiers à plat de `src/browser/` par domaine selon
   `src/components/` et `src/containers/`. Regrouper les modules
   artificiellement découpés de 30 lignes ou moins.
4. Écrire une ADR sur la génération de `generated/` au build et son
   retrait de Git. Introduire le chargement dynamique sur les écrans
   lourds et préparer le chargement du relief 3D.
5. Étendre `react-hook-form`, `@hookform/resolvers` et Zod à
   `LoanForm`, `OnlineLoginContainer`, à la création de partie en ligne
   et aux questions de campagne. Consigner en ADR le choix de garder
   les champs MUI contrôlés lorsqu’il convient.
6. Réduire les baselines et contournements ESLint sur le code et
   les tests actifs. Traiter en priorité les neuf suppressions de
   `web/` et les vrais problèmes de fiabilité couverts par
   `goonk/no-fixed-test-wait`, `playwright/no-force-option`,
   `goonk/no-dom-test-bypass`, `goonk/no-browser-test-bypass` et
   `playwright/no-raw-locators`. Conserver toutes les assertions et
   leurs exigences. Isoler les 1063 fichiers gelés hors de la dette
   active. Les 17 721 violations historiques `id-length` de
   l’outillage et des tests restent hors du nettoyage. La règle
   reste bloquante sur le nouveau code.

## Plan optimisé du 29 décembre

L’étape 0 précède les lots de conversion. Elle authentifie la réutilisation
des preuves navigateur et Safari, fixe le périmètre JavaScript, ouvre la
découverte des tests `.mts` et vérifie le registre DeepSeek. Le sélecteur
`node tests/quality/scope-reconcile.mjs --javascript-scope` combine le
registre courant et le CSV initial avec les fichiers effectivement suivis.
Au point de départ, il recense 50 `active_source`, 96 `active_tool`,
1 131 `active_test` et 15 `design_prototype`, soit 1 292 fichiers actifs.
Les 1 034 `historical_evidence`, les 28 sorties `generated_reproducible`
sous `scripts/` et `work/vcmi-wasm/lib/html5/mini-lz4.js` sont gelés.
Leurs fichiers et les empreintes historiques ERA restent intacts.
Les preuves de parcours reconnaissent la découverte Node des tests
`.test.mjs` et `.test.mts`, dans la commande de qualification.
Le lanceur des parcours accepte le fichier TypeScript après conversion du
fichier JavaScript et reconnaît le chemin canonique de son entrée sur Mac.

Publier dans l’ordre le mobile (A), le worker Pages seul (B), puis les
trois ponts natifs P07 (C). Préparer le lot suivant durant la CI et lancer
en parallèle les travaux P08/P09 et B00–B06. Rejouer les témoins historiques
du mobile, qualifier le fonctionnement hors ligne et les notifications du
worker, puis compiler les ponts Emscripten en natif et rejouer leurs trois
parcours. Éviter un Safari redondant uniquement si l’empreinte publique du
paquet coïncide avec une preuve d’exécution Safari authentifiée.

Pour P08/P09, relire d’abord les PR 123 à 126, 130, 152, 226 et 228.
Faire ensuite une passe mécanique sur les fichiers actifs, puis envoyer les
résidus au pilote de 20 fichiers. Pour chaque conversion, prouver le
TypeScript strict, l’équivalence exécutable après effacement des types, le
même nombre de tests exécutés et réussis et la décroissance des références
du lint. DeepSeek Flash reçoit le fichier et les contrats de ses imports,
avec un préfixe stable, effort `none` puis `low` sur diagnostic exact.
Conserver huit réservations simultanées et deux corrections par fichier,
sans plafond cumulé. À partir de 15 réussites sur 20, travailler par vagues
de 50 et qualifier des lots de 150 à 300 fichiers. Sous ce seuil, revoir la
demande et rejouer le pilote une fois. Préserver toutes les branches.

Préparer B00–B06 dans `../heroes-goonk-relay` et consigner son SHA vérifié.
Le déploiement Render reste interdit. Traiter C01–C04 sur les sources
actives et mesurer les écarts de temps de build, de poids JS et de démarrage
avant la qualification finale P10, Pages et Safari. Garder les seuils et
tous les tests. Les relances CI se limitent à une tentative pour les jobs
d’infrastructure en échec. Pousser le relais de migration après chaque lot.

## Suite du plan vers zéro JavaScript applicatif manuel

Décision du 29 décembre. `web/mobile.mjs` et `web/coi-serviceworker.js`
restent dans le périmètre du port. Le worker est une source maintenue par
Heroes Goonk. L’exception proposée au lot précédent est refusée.

1. **Mobile, critique.** Reprendre les deux fichiers du brouillon à 137 erreurs
   conservés dans `/private/tmp/goonk-261228-mobile`. Fixer les types des
   événements moteur et de la projection de combat. Extraire ensuite les
   gestes, la projection, les options de combat, les événements puis le
   montage, un morceau à la fois. Après trois essais bloqués sur un morceau,
   consigner son diagnostic et passer au suivant. Garder `mount()` en service
   pendant les extractions et retirer le fichier manuel en fin de port.
2. **Worker Pages, critique.** Émettre depuis TypeScript strict un seul
   `coi-serviceworker.js` à son URL actuelle. Séparer cache, isolation et
   notifications dans les sources. Conserver le manifeste injecté et les
   textes. Vérifier la première installation, la mise à jour depuis la
   version en ligne, le mode hors ligne et les notifications. Publier ce
   lot seul.
3. **P07.** Faire l’inventaire précis du stockage, des workers et du
   multijoueur et rattacher chaque élément à sa source et à ses preuves.
   Fermer P07 après preuve si le périmètre est terminé.
4. **P08 et P09.** Essayer 20 anciens tests ou scripts avec DeepSeek. Ajouter
   seulement les types en gardant le style, sans `any` ni assertion de type.
   Prouver automatiquement la parité du code après effacement des types et
   l’égalité du nombre de tests. Passer aux lots de 50 si au moins 15 des 20
   passent. Sinon, améliorer la demande et refaire l’essai. Le registre
   compte les envois et les usages, avec huit envois à la fois. Après deux
   corrections, mettre le fichier de côté si la preuve échoue encore. Le
   propriétaire autorise les dépenses et les envois sans plafond global ni
   étape d’accord budgétaire. Si le solde est vide ou le service indisponible,
   poursuivre directement le travail.
5. **Suite.** Faire le relais Node B01 à B06, puis le travail sur les
   commentaires et P10. Toute mise en ligne du serveur du relais requiert
   l’accord du propriétaire.

Trier les PR ouvertes et fermer celles dont le remplacement est vérifié,
avec un lien vers ce remplacement. Conserver toutes les branches. Travailler
sans sous-agent, avec un contrôle complet, une publication Pages et un essai
Safari par lot. Actualiser le relais après chaque lot et enchaîner.

L’objectif P04 à P10 est atteint après migration, vérification et mise en
ligne de tout le périmètre publiable sur GitHub Pages. Préparer le lot suivant
pendant les contrôles GitHub et poursuivre le pilote DeepSeek en parallèle du
port mobile. L’ordre de publication est mobile, worker Pages seul, trois
ponts natifs P07, tests et scripts, puis la suite du plan. Pousser le relais
après chaque lot. Si un point bloque, consigner le diagnostic et avancer sur
le suivant. Annuler une publication qui casse le jeu avant de la corriger.
Préserver les branches, les sauvegardes, tous les tests et leurs seuils.
Préparer et vérifier le serveur Node sans le mettre en ligne.

Le [point de reprise du 29 décembre](docs/typescript-migration/lots/SESSION-2026-12-29-zero-js.md)
consigne les modules mobiles typés et leurs contrôles, le
reclassement du worker et l’inventaire restant de P07. Le worker Pages reste
la seule source manuelle du lot initial, avec trois ponts JavaScript natifs
recensés séparément en P07.
Le rendu de la navigation et du canvas, les projections tactiles, les portraits,
les ordres de combat et le démarrage de la coque sont en TypeScript. L’état
du moteur et les réceptions utilisées par le montage ont un contrat commun.
Le suivi des recrutements, les champs de quantité, le panneau de combat,
l’inspection des unités, la liaison des boutons et la mise à jour des écrans
sont également typés. Le montage construit la coque et les surfaces dans un
module strict et partage un modèle pour l’état natif, les sélections et la
caméra. L’affichage du combat, son changement d’orientation, l’installation
des vues et le branchement des commandes natives sont également typés.
Le terrain de jeu raccorde désormais les gestes, le viewport et les images
du moteur depuis TypeScript. Les menus, la navigation et les panneaux de
connexion au jeu en ligne partagent aussi un montage typé.
Le cycle de partie raccorde désormais les mises à jour du moteur et les
transitions des écrans depuis TypeScript. Les panneaux et les interactions
de la carte et du combat sont aussi raccordés en TypeScript.
L’entrée mobile est maintenant en TypeScript strict et la compilation génère
le module à la même URL. Sur `085e08ca`, 297 tests mobiles passent avec
100 % aux quatre mesures pour le montage émis. Le témoin source127 et les 23
cas natifs de bannières passent, y compris le chargement d’une sauvegarde
937 avec le moteur actuel qui écrit en version 964. Les témoins ont été rejoués sur le paquet émis final `962fee77`. Le premier précontrôle a relevé une ancienne entrée de couverture et deux
branches de l’outillage sans témoin. Après correction, 26 tests ciblés
passent et les deux modules d’outillage atteignent 100 % aux quatre mesures.
Le registre associe maintenant l’ancien chemin à sa sortie TypeScript et
le lint complet est vert. Reprendre le précontrôle et la qualification
sur le commit corrigé. Le site sert toujours `08b83da7`.

La première préparation P09 renomme quatre tests et conserve les neuf
cas et leur code après effacement des types. La suite mécanique conserve
les contrôles de style et les fichiers du second pilote restent en revue.

Le second pilote P09 a ajouté trois conversions vérifiées et conservé
leurs cinq tests. Le reste de la vague dépend des confirmations du registre,
avec huit réservations simultanées au maximum.

Le lot P09 prépare les commandes de criblage TypeScript, de comparaison
AST et de comparaison des résultats Vitest. Le projet de contrôle inclut
les tests racine `.test.mts` lorsqu’ils sont migrés.

La qualification de `bab2de51` a arrêté le scénario de progression à
320 px. L’adaptateur mobile tronquait les arguments des commandes de dialogue.
Le montage transmet maintenant la fonction complète, avec l’identifiant de
requête `42` du témoin de progression. Les six comparaisons ciblées et les 25 témoins rejoués passent. Le lot A
reprend le précontrôle et la qualification sur ce nouveau code exact.

Le précontrôle du correctif a relevé l’ordre des imports de types du
dialogue. Ils sont regroupés et la référence diminue de six occurrences.
La sortie navigateur et ses preuves conservent leurs empreintes.

Le worker Pages a sa source stricte dans `src/worker/`. Le paquet le sert
à `/coi-serviceworker.js` avec l’injection habituelle du manifeste. Les
preuves locales du lot B sont vertes. Ce lot attend la qualification,
Pages et Safari du lot A avant son contrôle de publication.

Les trois ponts natifs P07 sont préparés en TypeScript strict. Les sorties
reproductibles passent le lien natif Emscripten et le contrôle du paquet. Les
cinq modules mesurés passent le seuil de 100 % aux quatre mesures. Le
rapprochement stockage, workers et multijoueur figure dans le dernier relais.

## Conversion des 35 fichiers restants de P04, P05 et P07

Convertir les fichiers entiers en TypeScript strict et retirer les anciennes
sources manuelles. Conserver les URL publiques, les fonctions et l’apparence.
N’extraire une expression que si elle aide à terminer son fichier. Abandonner
les quatre candidats différés du Circuit A : `skill-tree-known-ids`,
`kingdom-ranking-metric`, `kingdom-ranking-metric-tab` et
`battle-unit-subtitle`.

| Lot | Périmètre |
| --- | --- |
| 1 | Les sept fichiers de données de `web/` : médias et films, profils de combat, portraits, icônes et bâtiments. Pour une sortie de script, corriger la génération et placer la sortie sous `generated/`. |
| 2 | Les 18 modules de `src/ui` et les cinq de `web/ui`. DeepSeek écrit fichier par fichier, avec types et usages. Codex garde `src/ui/game/services.jsx` et `src/ui/runtime.mjs`. Supprimer `src/ui` une fois tous les usages déplacés. |
| 3 | `web/mobile-viewport.mjs`, puis `web/mobile.mjs`, découpé par responsabilité en plusieurs petites PR. |
| 4 | `web/engine-startup.mjs` et `web/temporary-startup.mjs`. La décision sur `web/coi-serviceworker.js` est consignée dans le plan de reprise ci-dessus. |

Travailler sans sous-agent et limiter les jetons. Le budget et les reprises suivent le plan de reprise ci-dessus. Enchaîner les lots sans attendre.

Relire chaque diff. Préparer de petites PR lisibles et regrouper leurs commits
pour un seul contrôle complet, une seule publication GitHub Pages et un seul
essai Safari par lot. Fusionner seulement si le contrôle complet est vert
sur le code exact. Corriger ou annuler un échec après publication avant de
continuer. Actualiser le relais et le nombre de fichiers restant sur 35
après chaque lot.

Base de reprise : `origin/main` à `66057287`. Le [Circuit A](docs/typescript-migration/lots/SESSION-circuit-a.md)
a publié les seize modules précédents. Pages et Safari ont passé sur cette
base. Le lot 1 déplace sept sorties, ce qui laisse **28 fichiers sur 35**
sur la branche de travail. La [PR 236](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/236)
a passé le [précontrôle](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52349643379)
sur `ccf62560`. La [qualification](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52350997457)
est verte sur ce même commit après deux relances ciblées. Le [workflow Pages](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52358120600)
a validé `19956cb8`. Les sept catalogues servis sont identiques aux sorties
validées. L’[essai Safari](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52361778284)
a échoué après l’appui sur Towns, la carte restant affichée. Les archives
Pages avant et après contiennent les mêmes 79 686 entrées. Le [correctif du
parcours](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/241)
a [passé le parcours complet](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52367935774)
sur le site existant, sans nouvelle publication ni reprise de l’appui.
Le lot 2 convertit les 23 fichiers UI et retire `src/ui`. Ce commit de
publication ramène le total à **5 fichiers sur 35**. Dix-neuf appels DeepSeek
totalisent 0,072466092 USD au tarif plafond. La [qualification exacte](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52396860977)
sur `4b72ffbf` passe sur 1 065 fichiers à 100 % aux quatre mesures. Les
4 680 écrans et les 40 comparaisons Storybook passent. [Pages](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52400971086)
a publié et vérifié `f8051f46`. Le [parcours Safari](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52404648965)
sur ce commit est vert en portrait et paysage. Le [premier précontrôle UI](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52381648574)
a repéré des preuves historiques et deux contrôles encore liés aux anciens
chemins. Le second candidat `c11b7747` passe les 981 tests unitaires actifs.
Son [précontrôle](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52383500022)
a repéré des écarts aux règles d’écriture corrigés dans `0fd15328`. Le
[précontrôle suivant](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52387632916)
a repéré un import Storybook interrompu et une branche de couverture du
panneau des sauvegardes. Le panneau retrouve ses quatre mesures à 100 %.
Sur `7ad4fade`, le rapprochement complet est vert. Le préchargement MUI de
Storybook corrige ensuite la course de démarrage de Chromium et passe à
cache neuf dans les deux navigateurs. Le [précontrôle exact](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52391520787)
sur `42d2ac17` confirme 1 065 fichiers à 100 % aux quatre mesures. Sa
[qualification](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52392742264)
a repéré trois dépendances Vite supplémentaires et une compilation JSX
classique dans la fixture média. Les corrections portent sur les outils
de test. Les 688 interactions Storybook et le parcours média complet
passent dans Chromium et WebKit. Le parcours WoG anglais passe en local.
Le groupe FR/EN passe en CI. Le [précontrôle du correctif](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52395224145)
et sa qualification sont verts sur `4b72ffbf`.

Le viewport du lot 3 est candidat dans un checkout séparé. Les 18 tests Node,
les 19 tests DOM et la couverture ciblée à 100 % passent. Il reste
4 fichiers sur 35 sur ce checkout. La PR 247 porte le viewport. Le cycle
de mise en page de `mobile.mjs` est isolé et couvert à 100 % sur ses quatre
mesures dans la [PR 248](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/248).
Le port complet de `mobile.mjs` est mis de côté au troisième blocage de
typage. Le relais conserve le brouillon et les erreurs. Les deux PR
mobiles sont assemblées sur la publication UI `f8051f46`. Le témoin natif et
la couverture ciblée et le lint complet sont verts. Les 688 interactions
Storybook passent après le préchargement des dernières dépendances Vite.
Le lot 3 porte le viewport complet et le cycle de mise en page. Son
[précontrôle](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52405621645)
et sa [qualification exacte](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52408411552)
sont verts sur `a7dc665f`. Le rapprochement couvre 1 071 fichiers à 100 %
aux quatre mesures. Le parcours plein écran inclut le module extrait.
Le commit `dad502f5` ramène le total à **4 fichiers sur 35**. Sa
[publication Pages](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52411709141)
et son [essai Safari](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52414356823)
sont verts. Le port complet de `mobile.mjs` reste différé.

Le lot 4 déplace le chargeur moteur vers TypeScript et génère le catalogue
de démarrage temporaire depuis ses 1 417 lectures initiales et 17 lectures
de jeu. Le compilateur vérifie la sortie et le linter exige son chemin
sous `generated/`. Les tableaux émis sont identiques à l’original. Il reste
**2 fichiers sur 35** dans ce commit de publication. `web/mobile.mjs` est
différé après trois blocages. Le [registre G0](docs/typescript-migration/g0-scope-registry.md)
classe `web/coi-serviceworker.js` comme source active à migrer.
La [qualification exacte](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52415535504)
est verte sur `8c229cb9`, avec 1072 fichiers à 100 % aux quatre mesures.
[GitHub Pages](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52418512363)
a publié et vérifié `08b83da7`. Le [parcours Safari](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52421150808)
a passé sur le même commit. Le relais de clôture consigne les preuves des
quatre lots sur cette branche, sans nouvelle publication. Le test
qui régénère tous les modules à cache froid conserve ses assertions et
reçoit un délai maximal propre au test après un dépassement en CI.

## Suivi commun à Codex, Claude et Antigravity

P05. Le lot commun du circuit A est [qualifié](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52332330812) sur `cad21a2b`. Pages et Safari sont à vérifier.

P05. Circuit A corrige les écarts de mise en forme du précontrôle et réduit une référence historique.

P05. Circuit A prépare skill-tree-subtitle, battle-action-disabled, battle-result-stats-label.

P05. Circuit A prépare creature-ability-key, recruitment-creature-disabled, hero-hire-disabled, hero-hire-inspection-tab.

P05. Circuit A prépare market-exchange-disabled, market-quantity-disabled, market-trade-selection, kingdom-ranking-player-options, kingdom-ranking-rank-label.

P05. Circuit A prépare building-prerequisites-visible, building-prerequisite-variant, building-construction-disabled, evolution-card-disabled.

CI. Le lot a passé sa [qualification complète](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52307628576) sur `5acfbd0d`. Pages et Safari doivent confirmer la publication.

L’essai Safari conserve son parcours complet et vérifie l’ouverture de session Appium sans lancer une seconde session après une coupure.

La qualification confirme aussi que le succès Pages apparaît dans la liste des références, après un décalage d’indexation observé.

La qualification laisse une publication Pages en cours finir avant de choisir sa référence visuelle. Les suites et la couverture peuvent avancer pendant cette attente.

P05. Le lot Circuit A a passé sa [qualification complète](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52282312923) sur `ed4b81ec`. Pages et Safari doivent confirmer la publication.

P05. Le second groupe du circuit A est composé sur le premier publié. Il passe son précontrôle et sa qualification avant fusion.

P05. Le lot Circuit A a passé sa [qualification complète](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52277748281) sur `9a81b4fa`. Pages et Safari doivent confirmer la publication.

Les rattachements de parcours conservent le format des lignes existantes.

Le groupe P05 des sélecteurs rattache ses nouveaux modules aux parcours existants et corrige le signalement de nommage du premier précontrôle.

P07. Démarrage et hébergement P07 passe sa [qualification complète](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52196794526) sur `9d4d85fb`. Pages et Safari doivent confirmer le nouveau commit de publication.

P05. Les sélecteurs et onglets sont vérifiés par [Safari iPhone](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52196151133) sur `6d6cee325`. Le rapport authentifié indique un appui en portrait et un en paysage.

P07. Le [rejeu WebKit isolé](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52198622554) passe sur les sources du candidat. La [qualification](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52196794526) rejoue le groupe en échec et son rapprochement.

P04. Les [témoins moteur](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52196146813) et le [précontrôle complet](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52197158437) passent pour le lot de décisions mobiles sur P05. [P07 passe son précontrôle](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52195862214) et occupe la seule [qualification complète](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52196794526).

P09. Quatorze conversions antérieures repassent la [première](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52197103719) et la [seconde](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52197115550) vérification sur la base P05. Un nouveau test passe dans la première vague du pilote de vingt.

P05. Les sélecteurs et onglets sont [publiés](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52192046579/attempts/2) sur `6d6cee325`. Le [parcours Safari iPhone](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52196151133) tourne. Les 18 derniers contrôles complets comptent 11 réussites et 7 échecs.

P04. L’[essai Safari iPhone](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52189457617) passe sur la géométrie mobile publiée, avec un appui dans chaque orientation. La branche de décisions mobiles sur P05 rejoue le précontrôle après nettoyage d’un minuteur de test.

P05. Les 101 tâches de la [qualification](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52189706429) sont vertes, avec deux mesures réutilisées et les 992 entrées de couverture vérifiées à 100 % aux quatre mesures. Le commit `6d6cee325` est poussé et [Pages](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52192046579) est en cours.

Le deuxième lot A accepte dix modules, sept au premier envoi, en 28 min 30 s. Les cinq modules P04 et les cinq modules P05 sont intégrés dans leurs branches distinctes. Les huit derniers anciens tests du pilote P09 reprennent en parallèle.

P04. La [géométrie mobile est publiée](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52186809184) à `8ebedb8c5`. Les dix tâches Pages sont vertes. [Safari iPhone](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52189457617) est en cours.

P05. La [PR 220](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/220) passe son [précontrôle](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52188963228) et sa [qualification](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52189706429) se poursuit sur `a8a3f9d18`.

DeepSeek A. Premier lot de dix accepté après relecture, dont quatre au premier envoi. Trois modules sont dans la branche P07 et sept dans la branche des décisions mobiles. Le deuxième lot est lancé.

P06. Le [parcours Safari corrigé](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52183162208) réussit sur `a24e59a99`. Les fichiers Pages correspondent avant et après le test. Le rapport montre les bâtiments, le deuxième jour et les menus en portrait et paysage. P04 qualifié peut être publié.

DeepSeek. Le [comparatif](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52177149372) accepte les dix modules en Flash « high » par le circuit direct. Les deux variantes OpenCode reçoivent les réponses des modèles demandés et ne produisent aucun candidat qui atteint les contrôles. Le circuit direct est conservé.

P06. Safari ouvre le salon lors du deuxième essai. La capture montre « Start adventure », mais le débogueur a consommé le délai avant la vérification. Le [pilote corrigé](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52183162208) rejoue le parcours sur les fichiers Pages exacts.

P04. La [qualification](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52178775743/attempts/2) réussit après le rejeu de la seule tâche classique et de son agrégation. Le candidat est prêt pour Pages après Safari P06.

P04. L'[essai classique anglais](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52178775743/job/161352874789) rencontre une erreur de déplacement de l'IA. Le [rejeu isolé](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52180633764) tourne avec les mêmes sources et le même moteur.

P06 reste publié sur `a24e59a99`. Le premier essai Safari s'arrête pendant la préparation initiale. Le [rejeu Safari sur la même révision](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52176956828/attempts/2) est en cours. La [qualification complète P04](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52178775743) continue. Sa publication attend les deux réussites.

P04. Le [précontrôle exact](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52177880900) passe en 6 min 51 s sur `bb0a3b507` après validation isolée des suites et du rapprochement. P05 et P07 ont des compositions sauvegardées sur des branches distinctes.

P06. Les dix tâches [Pages](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52174612610) sont vertes sur `a24e59a99`. Il reste [Safari iPhone](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52176956828) avant de fermer les six PR. Le [comparatif DeepSeek](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52177149372) est relancé après correction des droits GitHub. Le premier lancement s’est arrêté avant le premier appel.

P06. Les PR 174, 214 à 217 et 219 sont fusionnées sur `a24e59a99`. [GitHub Pages](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52174612610) vérifie cette révision. Safari Échange est vert. Le précontrôle P04 tourne sur `ff2ce2d95`. Safari final et le comparatif DeepSeek sont programmés après la réussite de Pages.

P06. La [variante finale](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52170706385) passe 101 tâches en 22 min 33 s sur `cb5150a92`. Deux mesures sont reprises du précontrôle. Le lot est prêt à publier après [Safari Échange](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52170641402).

P06. Les six PR Échange sont [en ligne sur Pages](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52157790401) à `df81fecca`. Les dix tâches Pages passent. [Safari iPhone](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52170641402) vérifie la version exacte. La [qualification de la variante de réemploi](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52170706385) tourne simultanément.

P06. Le [précontrôle de la variante de réemploi](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52167190073) passe en 6 min 12 s sur `cb5150a92`. Pages Échange termine les parcours moteur. La variante peut être qualifiée pendant Safari Échange et publiée seulement si ses preuves sont réunies à temps.

P06. Pages Échange termine les parcours moteur. Une [variante sans répétition des mesures déjà rapprochées](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52165410706) passe son précontrôle. Elle est admissible uniquement si sa qualification exacte sur Pages Échange réussit avant Safari Échange.

P06. La [qualification finale](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52159748847) est verte à la deuxième tentative sur `e10a813c4`. Elle passe 101 tâches et reprend les deux mesures exactes du précontrôle. Les 978 modules distincts atteignent 100 % aux quatre mesures. Attendre Pages et Safari Échange avant le dernier push.

P06. Les suites et le rapprochement de la qualification finale sont verts. Les deux parcours du groupe Taverne et Armée passent leur [rejeu isolé](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52161084920) après le téléchargement interrompu. La relance officielle du seul groupe attend la fin de la [qualification](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52159748847).

P06. Les 14 tâches du [dernier précontrôle](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52158839949) passent en 7 min 28 s, avec les quatre fragments et le rapprochement. La [qualification complète](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52159748847) tourne sur `e10a813c4`. Sa référence est la qualification acceptée d’Échange.

P06. Le rapprochement du premier précontrôle final signale la disposition horizontale des onglets. La mesure ciblée corrigée passe cinq tests et 100 % aux quatre mesures. Le [précontrôle exact corrigé](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52158839949) tourne sur `e10a813c4`.

P06. [Safari iPhone](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52154084727) a validé Présentations, dont les neuf PR sont closes. Échange est poussé sur `df81fecca` et [Pages vérifie ce commit](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52157790401). Le [précontrôle du dernier lot](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52157822864) tourne sur `cdac03cd0` pendant Pages.

P06. Les 101 tâches de la [qualification Échange](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52153491505) passent en 19 min 52 s. Les deux tâches de mesure répétées sont ignorées après réutilisation des rapports exacts du précontrôle. Attendre Safari Présentations avant le push.

P06. Présentations et garde du disque est en ligne sur `66c408dec`. [Pages](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52151740548) passe 10 tâches. Le [test Safari iPhone](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52154084727) vérifie ce SHA. La qualification Échange a repris et revalidé les mesures du précontrôle.

P06. Les 14 tâches du [précontrôle Échange](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52152579221) passent en 7 minutes, avec les quatre fragments et le rapprochement. La [qualification unique](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52153491505) tourne sur `01fa0ed20`, pendant Pages Présentations.

P06. Les 106 tâches Présentations passent. Le lot est sur main à `66c408dec` et [Pages est en cours](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52151740548). Le précontrôle complet Échange corrigé tourne en parallèle sur `01fa0ed20`.

P06. Les fragments et le rapprochement de Présentations sont verts. La dernière comparaison Chargement se poursuit après la récupération lente des dépendances de navigateur. Le précontrôle complet du prochain lot est sauvegardé à `ec3479a62`. Les quatre fragments tournent dans son propre essai GitHub.

La publication de P06 reste prioritaire. DeepSeek prépare en parallèle des modules simples de P04, P05 et P07 ainsi que le pilote des 20 anciens tests sur des branches séparées. Suivre les modules acceptés et refusés. Après la dernière publication P06, comparer le circuit flash high, OpenCode flash high et OpenCode V4 Pro sur les mêmes dix modules, sous 5 USD au total, avec vingt étapes maximum par essai OpenCode et chaque appel réservé dans le registre.

P04. Le premier brouillon de géométrie mobile est sauvegardé à `12780f165`. Les 18 tests DOM couvrent les deux modules à 100 % aux quatre mesures. Les 27 tests Node et les parcours Chromium et WebKit passent. Reprendre ce brouillon après la fin publiée et vérifiée de P06.

P06. Les six tâches du [précontrôle Présentations](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52146349686) passent en 5 min 28 s. La [qualification unique](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52147062770) tourne sur `7a9cd3626`. Le lot mobile est vérifié sur Pages et Safari iPhone.

P06. Ossature mobile et Combat est vérifié sur Pages et [Safari iPhone](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52143202517) à `9ce6a7c23`. Les PR 201 à 203 sont closes. Le [précontrôle Présentations](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52146349686) tourne sur `7a9cd3626`, avec la mesure des illustrations et le checkout réduit.

P06. Les suites locales passent sur la composition Écrans en ligne et Échange avec le candidat Présentations `9de43f266` et le checkout réduit `f5639f8bf`. Elles conservent 981 réussites et 55 cas conditionnels. La qualification Présentations et Safari du lot mobile se poursuivent chez GitHub.

P06. Ossature mobile et Combat est en ligne sur `9ce6a7c23` après les [dix tâches Pages réussies](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52139908590). [Safari iPhone](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52143202517) est en cours. Les présentations corrigées `9de43f266` passent le précontrôle en 7 min 18 s et leur [qualification unique](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52143614479) tourne.

P06. Les catalogues des présentations sont corrigés sur `9de43f266`. Les 836 tests du fragment local passent. Le [précontrôle exact](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52142192935) se poursuit pendant la fin de la première qualification. Pages mobile passe les suites et vérifie Storybook.

P06. Les six tâches du précontrôle Présentations passent en 6 min 16 s. La [qualification complète](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52140823157) tourne sur `f98c3cd75` pendant la [publication Pages mobile](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52139908590). Les deux parcours moteur prévus pour Écrans en ligne et Échange passent localement.

P06. Rang et Accordéons est vérifié sur Pages et Safari GitHub. Les PR 187 à 191 et 198 sont closes. Ossature mobile et Combat `9ce6a7c23` est sur main avec 106 tâches réussies et 945 modules entièrement couverts. [Pages mobile](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52139908590) et le [précontrôle Présentations](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52139946369) se poursuivent ensemble.

P06. Rang et Accordéons est vérifié sur Pages et [Safari iPhone](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52129748446/attempts/2) sur `9d47e5ff8`. Ossature mobile et Combat peut être publié avec ses 106 tâches réussies et 945 modules entièrement couverts. Le précontrôle Présentations commence pendant Pages mobile.

P06. Les validations des dépôts confirment 945 modules à 100 % pour le lot mobile. Les quatre projets Storybook ciblés du dernier lot passent. Le lot Écrans en ligne et Échange stabilise le trait horizontal à `22a689115`, avec 159 tests et deux séries de 24 captures identiques.

P06. Rang et Accordéons passe Safari iPhone local sur `9d47e5ff8`, avec un appui par orientation et le passage au jour 2. Le [second essai GitHub](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52129748446/attempts/2) reste en cours. La publication mobile et la fermeture des six PR Rang attendent ce résultat GitHub.

P06. Ossature mobile et Combat est qualifié sur `ea9c06bd2`. Les [106 tâches passent](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52131462654/attempts/2) après relance du parcours classique et du rapprochement. Le commit de publication attend la confirmation Safari sur Rang et Accordéons.

P06. Safari Rang affiche la carte et « End turn », puis le pilote Web Inspector cesse de répondre. Le [second essai iPhone](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52129748446/attempts/2) tourne sur la révision Pages intacte. Le [précontrôle indépendant des neuf présentations](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52134365452) est lancé sur `67143cf8d`. La prochaine publication attend une preuve Safari réussie sur Rang.

P06. La [qualification mobile](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52131462654) passe 104 tâches. Le cas classique anglais signale un déplacement incomplet du héros Christian et sa preuve manque au rapprochement. Le jeu empaqueté a la même empreinte que lors du passage des deux cas classiques sur le candidat précédent. Le seul parcours classique est relancé.

P06. Les quatre fragments de couverture de la qualification mobile corrigée passent sur `ea9c06bd2`. Présentations et Écrans en ligne passent chacun les suites locales de qualification, avec 981 tests Node réussis. Recomposer Présentations dès que le lot mobile est sur main.

P06. Les six tâches du précontrôle mobile corrigé passent en 4 min 04 s. La [qualification unique](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52131462654) tourne sur `ea9c06bd2`. Le dernier lot P06 est sauvegardé à `8d0ede768` après 981 tests Node réussis et la vérification des contrats de mana et de compagnon.

P06. Le lot mobile corrige deux suites DOM arrêtées au décodage des portraits. Le fragment rejoué passe 1 041 essais et le [précontrôle du candidat corrigé](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52130403877) tourne. Le dernier lot P06 est sauvegardé à `d70369aa2` avec 941 essais et 32 modules à 100 %.

P06. Rang et Accordéons est en ligne sur `9d47e5ff8`. [GitHub Pages](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52127501623) a réussi les dix tâches. [Safari iPhone](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52129748446) vérifie la même révision. Ossature mobile et Combat passe son précontrôle en 6 min 16 s et tourne en [qualification](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52128457379) sur `ca73f2ce9`.

P06. Rang et Accordéons passe son précontrôle en 4 min 20 s et tourne en [qualification complète](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52124516704). Ossature mobile et Combat est sauvegardé à `b2d97267a`. Le lot non critique des présentations et du garde du disque est sauvegardé à `bc06a98b3`. Créatures reste en ligne sur `2fd50da38`.

P06. Créatures reste en ligne et passe Safari sur `2fd50da38`. Rang et Accordéons a renouvelé à 100 % la preuve native du comparateur après un échec du rapprochement. Le [précontrôle du candidat corrigé](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52123956763) tourne. Le lot critique Ossature mobile et Combat (PR 201, 202 et 203) est prêt à reprendre sur la publication de Rang. L’essai des anciens tests reste suspendu jusqu’à la fin de P06.

P06. Créatures est vérifié sur Pages et Safari iPhone au commit `2fd50da38`. Le précontrôle Rang et Accordéons passe sur `0fc38aa6f` après correction du contrat de suites. Le fragment de qualification en échec passe seul avec 826 essais. Attendre la fin du contrôle complet en cours avant de lancer celui du commit corrigé.

P09. Les 14 conversions déjà validées restent sauvegardées sur `eb33f4ee6`. La file reprend dès maintenant dans une branche séparée, avec un essai de 20 anciens tests, puis les scripts. Les essais lourds se font sur GitHub. Ajouter uniquement les types nécessaires à TypeScript strict, sans `any` ni cast. Reporter leurs défauts de style dans les références du linter sous le nouveau nom, à total constant ou décroissant pour chaque règle. Les nouveaux fichiers et le code du jeu gardent toutes les règles. Comparer le code une fois les types retirés, hors chemins d’import, et vérifier le même nombre de tests réussis. Mettre de côté tout fichier exigeant un changement de code. À partir de 15 réussites sur 20, poursuivre par lots de 50, huit envois à la fois. Appliquer les corrections automatiques de style dans des lots séparés après la conversion.

P06. Créatures est en ligne sur 2fd50da38 et attend Safari iPhone. Rang et Accordéons est en précontrôle GitHub sur b81b8187c. La navigation et l’échange sont sauvegardés dans les PR 214 et 215. Le registre DeepSeek conserve ses dépenses avec les nouveaux plafonds de 50 USD et 5 000 envois.

P06. Téléchargements et Recrutement est vérifié sur Pages et Safari iPhone. Créatures est sur main à 2fd50da38 avec 930 modules à 100 % et [Pages est en cours](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52114063445). Rang et Accordéons passe ses suites sur ce parent.

P06. Sélecteur et Fiche de créature passe ses [105 tâches de qualification](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52110901641). Safari iPhone vérifie encore Téléchargements et Recrutement sur 038527172. La navigation mobile passe les essais ciblés et poursuit les parcours natifs.

P06. Téléchargements et Recrutement est en ligne sur 038527172. Safari iPhone vérifie cette version. Sélecteur et Fiche de créature est en qualification sur 26b1704aa.

P06. Les 105 tâches de Téléchargements et Recrutement passent. Le commit 038527172 est sur main et attend [Pages](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52108288401).

P06. Les PR 192 à 197 sont closes. [Téléchargements et Recrutement est en qualification](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52105804920) et Créatures est corrigé en préparation.

P06. Château, Scénario en ligne et Créatures est en ligne sur 67ce4e2e9 et [vérifié sur Safari iPhone](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52101405882). Le lot Sélecteur et Fiche reste ouvert. Téléchargements et Recrutement est repris sur ce parent public.

P06. Château et Scénario en ligne a passé 105 tâches et 922 modules couverts. Le commit 67ce4e2e9 attend [Pages](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52098914460) et Safari iPhone.

P06. Château et Scénario en ligne est de nouveau en [qualification](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52096672837). La mesure de couverture manquante est corrigée et les suites exactes passent.

P06. Point de reprise avant publication de Château et Scénario. Le contrôle unique se poursuit et les deux prochains lots sont sauvegardés.

P06. Château et Scénario en ligne poursuit sa [qualification corrigée](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52093875538). Les mesures de Rang sont complétées et le lot qui suit est préparé.

P06. Rang et Accordéons est en [qualification](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52089824376). La correction de la liste de caractéristiques est vérifiée et sauvegardée. Château reste la version publique.

P06. Téléchargements à Recrutement est bloqué sur le tir perforant du jeu classique. Rang, Amélioration et Accordéons est repris séparément sur Château publié.

P06. Téléchargements à Recrutement poursuit sa [qualification corrigée](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52086431030). Château reste la version publique vérifiée sur iPhone.

P06. Safari iPhone GitHub confirme la version Pages Château. Le lot Téléchargements à Recrutement poursuit sa qualification.

P06. Téléchargements, Filtres, Équipement et Recrutement est en [qualification](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52083647182) après réussite des suites locales sur Château publié.

P06. Château, Suppression et Actions de troupe est en ligne sur cdf722202 et vérifié sur Safari iPhone. Les six PR de Téléchargements à Recrutement forment le prochain lot.

P06. Les deux groupes après Château sont sauvegardés. La PR 200 couvre la description de recrutement et rétablit l’audit des composants. Château reste le seul contrôle complet actif.

P06. Château, Suppression et Actions de troupe est en [qualification](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52077768737) après les 981 tests des suites locales. L’en-tête de créature est vérifié et sauvegardé dans la PR 199.

P06. Dialogue et Lobby reste bloqué par un SIGABRT du moteur pendant le test des cartes aléatoires. Le groupe Château, Suppression et Actions de troupe est préparé sur Pages e065bd8e0.

P06. Dialogue et Lobby reste en seconde qualification. La correction de propriété du titre de créature est sauvegardée pendant ses tests.

P06. Safari iPhone GitHub confirme Présentations et Échange. La seconde qualification de Dialogue et Lobby se poursuit et l’intégration de l’en-tête de créature est sauvegardée.

P06. Dialogue et Lobby est en seconde qualification sur 52074911901. La stabilisation indépendante de la capture WebKit est vérifiée et sauvegardée dans la PR 198.

P06. Dialogue et Lobby passe 103 tâches. Une capture WebKit instable bloque la première qualification. La seconde capture est identique à Pages. Les suites sont rejouées avant une reprise au même SHA.

P06. Présentations et Échange est en ligne et essayé sur iPhone. Dialogue et Lobby 4054e6af5 est en qualification sur 52072606849.

P06. Les dix tâches Pages de Présentations et Échange passent sur e065bd8e0. Safari iPhone est en cours. Les suites locales de Dialogue et Lobby 4054e6af5 passent.

P06. Les 105 tâches de Présentations et Échange passent sur d34b2427c. Le commit e065bd8e0 est sur main et attend Pages. Dialogue et Lobby est assemblé sur ce commit.

P06. Les PR Bâtiments 160 à 162 sont closes après Pages et Safari iPhone. Les travaux suivants sont sauvegardés pendant la qualification unique de Présentations et Échange.

P06. Présentations et Échange d34b2427c est en [qualification](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52067853403) sur Bâtiments 44397cb0d, en ligne et essayé sur iPhone.

P06. Bâtiments 160 à 162 est en ligne sur 44397cb0d et Safari iPhone ouvre le menu au premier appui dans les deux orientations. Le candidat Présentations et Échange d34b2427c est prêt pour son contrôle complet.

P06. Point de reprise sauvegardé. Pages Bâtiments confirme dix tâches sur 44397cb0d et Safari vérifie ce même SHA. Le prochain candidat exact est d34b2427c.

P06. Bâtiments 44397cb0d est en ligne après réussite de Pages 52065492281. Le contrôle Safari iPhone 52067116277 est lancé. Présentations et Échange d34b2427c attend sa fin.

P06. Bâtiments 44397cb0d est sur main avec sa qualification complète. Le déploiement Pages et Safari iPhone restent à confirmer. Présentations et Échange passe ses suites sur ce parent.

P06. Bâtiments 97c0c231a est en [nouvelle qualification](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52063389165). Les suites locales passent après mise à jour du contrat Pages.

P06. Les PR Bâtiments 160 à 162 sont en [qualification](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52061274819) après les 981 tests des suites locales. Présentations et Échange est préparé sur ce candidat.

P06. Présentations et Échange est en [qualification](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52058187153) sur cd701dd26. La référence partagée se restaure hors ligne. Les deux pilotes des anciens tests valident onze conversions, conservées sur leur branche.

P06. Présentations et Échange est en [nouvelle qualification](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52054825021) sur 14fca1e66. Le lot Dialogue et Lobby est préparé sur ce candidat et les preuves natives des actions différées passent.

P06. Présentations et Échange est en [qualification](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52052115979) sur 48891272c. Les suites locales et les preuves natives passent. Dialogue et Lobby est préparé pendant ce contrôle.

P06. Le troisième contrôle Bâtiments a produit ses références Pages et Storybook. Trois tâches empêchent sa publication. Présentations et Échange est préparé sur la version réellement en ligne et doit actualiser les preuves natives affectées.

P06. Bâtiments est en qualification sur 52046736931 après réussite des suites locales. Le job de référence Pages partagée est vert. La file TypeScript des anciens tests a sa preuve et sa propre branche.

P06. Les PR 179 et 180 sont sauvegardées. Les deux groupes prêts en aval de Bâtiments conservent sa correction de couverture. Le contrôle 52042122940 continue. La vague DeepSeek 52042788366 passe ses quatre modules au premier essai.

P06. Bâtiments corrigé 78d85a853 est en qualification sur 52042122940. Armée 1a2e0b1f8 reste en ligne. Les groupes suivants sont sauvegardés.

P06. Les illustrations Bâtiments atteignent 100 % aux quatre mesures. Le candidat exact 78d85a853 est sauvegardé sur le parent Pages 1a2e0b1f8 et attend la fin de 52039180160 avant relance.

P06. Relais au seuil des 10 %. Le contrôle Bâtiments 52039180160 signale une couverture incomplète du module des illustrations. Les projections suivantes sont sauvegardées. Armée 1a2e0b1f8 reste en ligne et vérifiée sur iPhone.

P06. Safari iPhone GitHub confirme Armée 1a2e0b1f8. Bâtiments 52039180160 tourne sur 65819e5d8. Les six PR Présentations et Échange sont assemblées et passent 397 essais ciblés. Dialogue et les trois brouillons de bibliothèque, lobby et équipement sont sauvegardés.

P06. Armée 137, 138, 139 et 141 est en ligne sur 1a2e0b1f8. Les neuf tâches Pages passent et Safari iPhone ouvre le menu au premier appui dans les deux orientations. Il reste 68 écritures HTML dans 35 fichiers sur la version publique. Le prochain contrôle porte sur Bâtiments 160 à 162.

P06. Armée 137, 138, 139 et 141 passe 104 tâches avec 874 modules à 100 %. Le commit 1a2e0b1f8 attend Pages et Safari. Le brouillon 173 pour la fiche Commandant réemploie trois composants DeepSeek.

P06. Armée 657ec5fe8 est en qualification sur 52033878985. Le brouillon 172 complète le groupe Échange et contrôles. La vague Dialogue accepte ses quatre modules, dont trois au premier essai. Le registre est à 219 envois et 2,468932992 USD.

P06. Les 16 comparaisons locales Armée sont à zéro sur la correction 3d0f928a6. Les cinq tests ciblés couvrent le dock à 100 %. Bâtiments dispose de la projection autonome 068216d56, avec le test de montage inscrit à l’inventaire. Pages sert toujours 7e829b4ba.

P06. Relais au seuil de contexte. Armée 52030256384 présente des écarts sur la fiche et la scission, localisés aux boutons. La version Pages 7e829b4ba reste vérifiée sur iPhone local. Les projections Bâtiments, Présentations et Échange sont sauvegardées.

P06. Armée 137 à 139 et 141 est en qualification sur 52030256384. Bâtiments 7512e6ccc et Présentations 7111e6dc2 sont sauvegardés avec leurs contrôles locaux. Pages et Safari iPhone local confirment 7e829b4ba. La vague des quatre composants de dialogue passe dès le premier essai.

P06. Commandant, Équipement et Chargement est publié sur 7e829b4ba. Pages vérifie les cinq fichiers publics et Safari iPhone local passe en portrait et paysage. Les PR 163 à 165 sont closes. La prochaine qualification porte sur Armée 137, 138, 139 et 141.

P06. Les 104 tâches de Commandant, Équipement et Chargement passent. Le commit 7e829b4ba est sur main avec 868 modules à 100 %, en vérification sur Pages et Safari. Les quatre modules DeepSeek Échange et Filtres sont acceptés et leurs trois règles de correction sont enregistrées.

P06. Les seules tâches en échec de 52018505420 sont relancées sur le même commit après deux téléchargements Git de référence interrompus. Les 101 autres tâches étaient réussies. Les nettoyages Campagne et Échange sont sauvegardés sur f2f0b9dd5.

P06. Les PR 163 à 165 restent suivies sur 52018505420. Armée est sauvegardé sur 9ab21f16f. Bâtiments est préparé sur 6f4cdb048 et deux parcours moteur sont rejoués localement. Le brouillon 168 retire trois écritures HTML avec 108 tests et 16 comparaisons locales conformes.

P06. Les PR 163 à 165 restent suivies sur 52018505420 avec 101 tâches réussies et deux comparaisons actives. Bâtiments est sauvegardé sur 6f4cdb048 avec 32 tests de montage et les types validés. Quatre nouveaux modules DeepSeek ont passé les contrôles dès le premier essai pour la suite Recrutement et achat. Pages reste sur Créatures et calendrier.

P06. Point de relais au seuil de contexte. Les PR 163 à 165 restent suivies sur 52018505420. Les correctifs Bâtiments et Armée sont sauvegardés. La version Pages reste Créatures et calendrier.

P06. Les PR 163 à 165 sont de nouveau en [qualification complète](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52018505420) sur la version Pages Créatures. Le candidat Bâtiments corrigé et le second lot Armée sont sauvegardés.

P06. Les PR 163 à 165 sont corrigées sur la branche de sauvegarde. Bâtiments passe 224 captures locales sans différence. Pages reste sur Créatures et calendrier.

P06. Les deux premières parties visuelles de Bâtiments passent 112 captures sans écart. Commandant attend la mesure complète de quatre modules après correction de Storybook. Les brouillons 166 et 167 sont ouverts.

P06. Les PR 163 à 165 sont en [qualification complète](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52014333654) sur Pages Créatures. Bâtiments reste bloqué par ses comparaisons et deux parcours moteur.

P06. [Safari GitHub](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52009525893) passe sur Créatures et calendrier, déjà en ligne. Les PR Bâtiments 160 à 162 sont de nouveau en [qualification complète](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52011838803) après correction du lint.

P06. Les PR Bâtiments 160 à 162 sont en [qualification complète](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52010858786) sur `e9f298ab8d`. Les 63 tests ciblés et les 14 modules à 100 % passent.

P06. Les PR 128, 158 et 159 sont en ligne à `ca8eabba5`. Safari passe sur l’iPhone 17 simulé. Le contrôle Safari GitHub reste en cours.

P06. Les PR 128, 158 et 159 sont [en ligne sur GitHub Pages](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52007230376) à `ca8eabba5`. Safari est en cours.

P06. Les reprises et projections sont en sécurité sur GitHub. La qualification Créatures 52004625576 attend les runners.

P06. Créatures et calendrier est en qualification. Les six brouillons Bâtiments, Commandant, Équipement et Chargement sont sauvegardés.

P06. Créatures et calendrier est en qualification sur `1551854ad`. Bâtiments est préparé sur ce candidat, Commandant et Équipement sont sauvegardés en brouillon.

P06. Le deuxième Armée attend le résultat terminal de GitHub avec des tâches déjà en échec. Créatures et calendrier est prêt à se qualifier sur Pages `00e662a67`.

P06. Préparation Bâtiments et Commandant pendant la qualification Armée. Le modèle DeepSeek reprend les règles précises des refus, et la vague suivante vise l’équipement des troupes sans PR ouverte.

P06. Armée #133 à #136 est en ligne et Safari iPhone passe sur GitHub. Les PR 137 à 139 et 141 sont en [nouvelle qualification](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51998216505) après le rejeu de l’embuscade native.

P06. Safari iPhone valide le premier sous-lot Armée sur Pages. Le deuxième sous-lot passe à la qualification complète.

P06. Les PR 133 à 136 sont en ligne et closes. Safari GitHub et le repli local vérifient la tête publiée. Le prochain contrôle du deuxième sous-lot Armée est prêt dans le relais.

P06. Armée #133 à #136 est en ligne sur `00e662a67` après les neuf tâches Pages. L’essai Safari est en cours. Le deuxième sous-lot Armée et le groupe Créatures sont sauvegardés.

P06. Point de contexte à environ 10 %. Pages vérifie le premier sous-lot Armée et le relais contient le prochain contrôle exact. Le patch Créatures en validation reste sur la branche de relais.

P06. Pages vérifie le premier sous-lot Armée. Le second sous-lot est prêt. Le relais conserve la correction en contrôle du cycle de vie du conseil et les commandes de reprise.

P06. Armée #133 à #136 réussit 104 tâches et 841 modules à 100 %. Son commit de publication `00e662a67` est poussé sur main. Pages puis Safari doivent le vérifier avant le deuxième sous-lot.

P06. Le premier sous-lot Armée est en qualification. Le second passe localement les 3 880 essais, les 25 mesures complètes et les 112 comparaisons sans écart. La projection Créatures et calendrier reste prête.

P06. Rejoindre est en ligne et Safari sur iPhone 17 passe les deux orientations du premier appui. Le contrôle complet Armée #133 à #136 est en cours. Les PR 128, 158 et 159 préparent le groupe Créatures et calendrier.

P06. Rejoindre reste en ligne. L’essai Safari GitHub s’arrête au téléchargement et le repli local se poursuit. Le premier sous-lot Armée repart en contrôle complet.

P06. La première mesure DeepSeek compte dix premières réponses acceptées sur vingt. Les candidats utiles sont archivés et le registre compte 167 envois pour 2,051811564 USD.

P06. Armée passe les 717 essais ciblés et les dix modules modifiés à 100 %. Son contrôle complet attend la validation iPhone de Rejoindre. Le conseil de créature, le rang et le calendrier passent leurs parcours ciblés sur Chromium et WebKit.

P06. Rejoindre avec un code est en ligne sur `6b3ab462a`. Pages est vert. Safari iPhone est en cours, puis vient la qualification complète du premier sous-lot Armée.

P06. Rejoindre réussit ses 104 tâches sur les 840 modules attendus. La publication `6b3ab462a` est poussée. Pages et Safari sont en vérification avant la qualification du premier sous-lot Armée.

P06. Les trois contrôles ciblés Armée sont verts. Rejoindre rejoue son combat WebKit et le rapprochement sur le même commit. Le registre DeepSeek garde les plafonds de 1 000 envois et 10 USD.

P06. Les contrôles Rejoindre et Armée ciblé sont actifs. Les candidats Armée sont sauvegardés sur les branches `backup/p06-army-exposed-20261226` et `backup/p06-army-second-exposed-20261226`.

P06. Les sauvegardes sont sur la branche `relay/p06-20261226`. Rejoindre est reparti en qualification après ajout du test manquant du paragraphe. Armée reprend ses parcours natifs ciblés. DeepSeek Flash high utilise maintenant les plafonds cumulatifs de 1 000 envois et 10 USD et signale les seuils de 800 envois ou 8 USD.

P06. Laisser une troupe est en ligne sur `260a51fa9` et le parcours Safari passe en portrait et paysage sur iPhone 17. Rejoindre reste bloqué par l’annulation du checkout GitHub. Armée reste bloqué par les parcours natifs des statistiques et portraits. Le deuxième sous-lot Armée est prêt localement et dépend du premier. DeepSeek Flash en mode `high` obtient cinq modules acceptés sur cinq. Reprendre par les parcours natifs ciblés du premier sous-lot Armée. Voir le dernier relais pour les preuves.

P06. Laisser une troupe est publié sur `260a51fa9`. Son essai iPhone échoue à l’initialisation de WebDriverAgent. La qualification de Rejoindre avec un code sur `6bb5f207` est annulée pendant un checkout de couverture. Le lot reste bloqué. Armée #133 à #136 est en contrôle complet sur `b360d191c`, composé depuis le dernier Pages après vérification de Storybook et du contrôle DOM. Le correctif Storybook Armée passe sur Chromium et WebKit. Les cinq modules Flash en mode `high` sont acceptés, sans correction envoyée. Voir le dernier relais pour les preuves et la suite.

Armée du héros attend la correction de l’import Storybook. Le groupe Laisser une troupe, PR 90, 97, 99, 100, 105 et 107, passe la couverture ciblée et les 104 tâches de la qualification. Pages a vérifié la publication `260a51fa9`. L’essai iPhone suit cette publication. Rejoindre avec un code suit.

Les PR 155, 156, 154, 122 et 157 passent la [qualification complète](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51940334932) sur `72b628de`. Les 104 tâches passent et 832 modules atteignent 100 % aux quatre mesures. Le [témoin Safari iPhone](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51937045806) passe avec un appui par orientation. La publication Pages doit être vérifiée sur le commit qui épingle cette preuve.

La [mesure native du comparateur hébergé](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51939327140) atteint 100 % aux quatre mesures. Le ZIP 17908877813 est authentifié et son empreinte est enregistrée. Prochaine action, requalifier le groupe avec cette preuve.

P06 reprend avec les PR 155, 156, 154 et 122, composées sur `ab1b7054`. Les 59 essais ciblés et les quatre configurations TypeScript passent. Les sept modules applicatifs mesurés atteignent 100 % aux quatre mesures. La qualification complète du groupe est lancée. Le contrôle Safari consigne chaque appui sur le menu et réessaie une fois si les réglages restent absents.

La première tentative du [contrôle 51922181358](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51922181358) a atteint 100 tâches vertes. Le job grimoire a atteint sa limite lors de la préparation de la référence Pages. L’assemblage a refusé la preuve empaquetée incomplète. Seul ce job et son assemblage ont été relancés sur 611beb6e.

Le [rapprochement de couverture](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51919140073/job/160527104847) a refusé la qualification sur quatre modules. L’artefact authentifié montre des branches manquantes dans les offres, le dialogue et la confirmation du Bâtisseur, ainsi que ses deux points d’entrée React. Les 100 % aux quatre mesures restent exigés avant fusion. Le premier témoin ciblé a signalé un séparateur de blocs manquant. Le contrôle structurel, les quatre projets TypeScript et les 23 essais du point d’entrée passent après correction.

Les [29 essais ciblés du Bâtisseur](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51918622537) passent avec le vrai runtime Zod. Le retour aux ruines est couvert dans son propre fichier de test.

Les [six PR de coordination](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51911091116) passent les 101 tâches en 19 min 09 s. Les shards de l’échange entre héros durent 4 min 14 s et 3 min 38 s, contre 8 min 08 s avant découpage. Le pic atteint 40 tâches, avec 57 attentes d’au moins une minute et un maximum de 8 min 56 s. Pages doit vérifier le nouveau déploiement avant la qualification du Bâtisseur.

| État | Sujet | Preuve ou prochaine action |
| --- | --- | --- |
| Validé et publié | Temps de qualification : répartir les parcours de publication entre trois tâches. | [Contrôle complet vert](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51896579013) en 18 min 23 s sur `91bdbe92`, couverture à 100 % aux quatre mesures pour 823 modules. [Pages vérifiée](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51898653397) pour `0b7217b8`, 5 fichiers servis vérifiés. |
| En cours | Structure des tests de qualification : dix lignes vides exigées. | [Premier passage GitHub](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51885642643) arrêté après `suites`. |
| Validé et publié | Temps de qualification : limiter le téléchargement des archives et captures historiques. | [Contrôle complet vert](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51896579013) en 18 min 23 s sur `91bdbe92`, couverture à 100 % aux quatre mesures pour 823 modules. [Pages vérifiée](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51898653397) pour `0b7217b8`, 5 fichiers servis vérifiés. |
| Validé et publié | Temps de qualification : lancer les tâches longues après la réussite de `suites`. | [Contrôle complet vert](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51896579013) en 18 min 23 s sur `91bdbe92`, couverture à 100 % aux quatre mesures pour 823 modules. [Pages vérifiée](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51898653397) pour `0b7217b8`, 5 fichiers servis vérifiés. |
| Validé et publié | Temps de qualification : découper les tâches de plus de sept minutes. | [Contrôle complet vert](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51896579013) en 18 min 23 s sur `91bdbe92`, couverture à 100 % aux quatre mesures pour 823 modules. [Pages vérifiée](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51898653397) pour `0b7217b8`, 5 fichiers servis vérifiés. |
| Validé et publié | Temps de qualification : reprendre la preuve navigateur si le jeu servi est identique. | [Contrôle complet vert](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51896579013) en 18 min 23 s sur `91bdbe92`, couverture à 100 % aux quatre mesures pour 823 modules. [Pages vérifiée](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51898653397) pour `0b7217b8`, 5 fichiers servis vérifiés. [Preuve documentaire](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51901161891) en 9 min 49 s. GitHub a réutilisé les résultats navigateur du donneur authentifié. Les suites et la couverture ont été exécutées. |
| Validé et publié | Deux nouvelles répartitions après mesure du contrôle complet. | [Contrôle complet vert](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51911091116) en 19 min 09 s sur `ad56cead`, couverture à 100 % aux quatre mesures pour 823 modules. [Pages vérifiée](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51913197409) sur `12df1be2`. |
| Validé et publié | Répartir les comparaisons de l’échange entre héros en deux tâches. | [Contrôle complet vert](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51911091116) en 19 min 09 s sur `ad56cead`, couverture à 100 % aux quatre mesures pour 823 modules. [Pages vérifiée](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51913197409) sur `12df1be2`. |
| Validé et publié | Paginer les résultats Actions lus par Pages et la qualification. | [Contrôle complet vert](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51911091116) en 19 min 09 s sur `ad56cead`, couverture à 100 % aux quatre mesures pour 823 modules. [Pages vérifiée](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51913197409) sur `12df1be2`. |
| Validé et publié | Consignes de qualification, délégation DeepSeek et premier appui Safari, PR 140, 127 et 115. | [Contrôle complet vert](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51911091116) en 19 min 09 s sur `ad56cead`, couverture à 100 % aux quatre mesures pour 823 modules. [Pages vérifiée](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51913197409) sur `12df1be2`. |
| Validé et publié | Répartir les comparaisons d’inspection du combat en deux tâches. | [Contrôle complet vert](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51915083947) en 20 min 42 s sur `6723f6d0`, couverture à 100 % aux quatre mesures pour 827 modules. [Pages vérifiée](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51917382037) sur `1b4633a8`. |
| Validé et publié | Frontière typée des offres du Bâtisseur, [PR 104](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/104). | [Contrôle complet vert](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51915083947) en 20 min 42 s sur `6723f6d0`, couverture à 100 % aux quatre mesures pour 827 modules. [Pages vérifiée](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51917382037) sur `1b4633a8`. |
| Validé et publié | Transitions de la session de confirmation, [PR 106](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/106). | [Contrôle complet vert](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51915083947) en 20 min 42 s sur `6723f6d0`, couverture à 100 % aux quatre mesures pour 827 modules. [Pages vérifiée](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51917382037) sur `1b4633a8`. |
| Validé et publié | Modèle des offres des villes intactes, [PR 110](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/110). | [Contrôle complet vert](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51915083947) en 20 min 42 s sur `6723f6d0`, couverture à 100 % aux quatre mesures pour 827 modules. [Pages vérifiée](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51917382037) sur `1b4633a8`. |
| Validé et publié | Modèle des offres de ruines rattaché au parcours joueur et références réduites, [PR 111](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/111). | [Contrôle complet vert](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51915083947) en 20 min 42 s sur `6723f6d0`, couverture à 100 % aux quatre mesures pour 827 modules. [Pages vérifiée](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51917382037) sur `1b4633a8`. |
| Qualifié, publication en cours | Lanceur MUI du Bâtisseur, [PR 112](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/112). | [Contrôle complet vert](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51922181358) en 70 min 08 s sur `611beb6e`, couverture à 100 % aux quatre mesures pour 831 modules. Pages à vérifier. |
| Qualifié, publication en cours | Coque MUI du Bâtisseur, [PR 116](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/116). | [Contrôle complet vert](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51922181358) en 70 min 08 s sur `611beb6e`, couverture à 100 % aux quatre mesures pour 831 modules. Pages à vérifier. |
| Qualifié, publication en cours | Identité des offres du Bâtisseur, [PR 117](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/117). | [Contrôle complet vert](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51922181358) en 70 min 08 s sur `611beb6e`, couverture à 100 % aux quatre mesures pour 831 modules. Pages à vérifier. |
| Qualifié, publication en cours | Présentation MUI des offres intactes du Bâtisseur, avec ses témoins. | [Contrôle complet vert](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51922181358) en 70 min 08 s sur `611beb6e`, couverture à 100 % aux quatre mesures pour 831 modules. Pages à vérifier. |
| Qualifié, publication en cours | Composition MUI des offres de ville intacte, [PR 121](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/121). | [Contrôle complet vert](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51922181358) en 70 min 08 s sur `611beb6e`, couverture à 100 % aux quatre mesures pour 831 modules. Pages à vérifier. |
| Validé et publié | Prérequis G0 à G5 sur `aabf4236`. P02 autorisée selon le journal du 24 décembre à 00 h 08. | [Publication Pages verte](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51444512493) et [journal de progression](docs/typescript-migration/progress.log). |
| Validé et publié | Premier lot P02 à `23a07a33` : pilote TypeScript, moteur 0.4.331, parcours réparés. | [Publication Pages verte](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51485167144), vrai démarrage vérifié le 24 décembre à 3 h 13. |
| Validé et publié | Deuxième lot à `96cc7d4a` : déclarations P03, dix modules des menus et de la ville, moteur 0.4.332. | [Publication Pages verte](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51494253242), vrai démarrage vérifié. |
| Validé et publié | Troisième, quatrième et cinquième lots sur `ab8f1836` : 47 modules, moteur 0.4.333. Soit 60 modules avec les deux premiers lots. | [Publication Pages verte](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51510253590), vrai démarrage vérifié. |
| Validé et publié | Sixième lot sur `744b12c1` : 12 modules, dont l’installation du jeu et les mises à jour hors ligne. Soit 73 modules en tout. | [Publication Pages verte](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51518996793), vrai démarrage vérifié. |
| Validé et publié | Septième lot sur `a26c9083` : 30 modules, et l’attente fragile de `town-building-menu` corrigée. Soit 103 modules TypeScript en tout. | [Publication Pages verte](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51539242527), fichiers servis identiques et vrai démarrage vérifié. |
| Validé et publié | Lots 8 à 14 sur `22f27cc4` : 113 modules. Soit 216 modules TypeScript en tout. | [Publication Pages verte](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51593540677), 216 fichiers servis identiques et vrai démarrage vérifié. |
| Validé et publié | Lots 10 A, 15, 16, 17, 19 et 21 sur `21b14daa` : 45 modules du navigateur et 11 scripts de construction, et « Copier le code » réparé. Soit 272 modules TypeScript en tout. | [Publication Pages verte](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51616374210), 261 fichiers servis identiques et vrai démarrage vérifié. |
| Validé et publié | Hors migration : moteur 0.4.334 sur `e1a2e0a5`, le chargement infini avec « Plusieurs exemplaires de machines de guerre » est corrigé. | [Publication Pages verte](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51621704059). |
| Validé et publié | Lots 20 et 22 à 29 sur `106c8458` : 59 modules du navigateur (menus, dialogues, construction en ville, fiches de créatures, contrôles communs, taverne, options WoG) et 15 scripts. Soit 346 modules TypeScript en tout. `troop-deployment` reste en `.mjs` à cette étape. Franky a approuvé ses boutons communs MUI pour un lot dédié. | [Publication Pages verte](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51655822903), 320 fichiers servis identiques et vrai démarrage vérifié. |
| Validé et publié | Porte unique vers le moteur sur `dc3252de` : ordres nommés, état du jeu et textes passent par `src/browser/engine/`, et l’état du combat est vérifié avec Zod. ESLint refuse les autres accès. | [Publication Pages verte](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51664489577), 333 fichiers servis identiques et vrai démarrage vérifié. |
| Validé et publié | Menu d’accueil, attente de lancement et écran « Reprendre la partie » en React TypeScript, sur `2996a140`. Pull requests [14](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/14) et [15](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/15). | [Publication Pages verte](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51719386724), 369 fichiers servis identiques et vrai démarrage vérifié. |
| Validé et publié | Salon de départ en React TypeScript, écran complet, et `within` écrit directement dans les tests, sur `31b343cb`. Pull requests [16](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/16) à [22](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/22). | [Publication Pages verte](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51732201847), 369 fichiers servis identiques et vrai démarrage vérifié. |
| Validé et publié | Moteur 0.4.336, une carte aléatoire ne se bloque plus, sur `73da69a5`. Guildes des mages et des voleurs en React TypeScript, et `mobile.mjs` mis en forme. Pull requests [23](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/23) à [27](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/27). | [Publication Pages verte](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51745893190), 369 fichiers servis identiques, vrai démarrage, contrôle C++ et [essai iPhone](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51750470395) réussis. |
| Validé et publié | Menu du jeu en React TypeScript, écran complet, et lignes vides dans 467 anciens tests, sur `66f712a5`. Pull requests [28](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/28) à [36](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/36). | [Publication Pages verte](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51750928817), 371 fichiers servis identiques et vrai démarrage vérifié. |
| Validé et publié | Écrans de la ville en React TypeScript : forge, taverne, fort de la colline, marché, banque et recrues. Page de gestion du stockage aussi, sur `cab35840`. Pull requests [37](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/37) à [46](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/46). | [Publication Pages verte](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51762841517), 375 fichiers servis identiques et vrai démarrage vérifié. |
| Validé et publié | Reprise de partie, préparation d’une campagne et résultat d’un combat en React TypeScript, sur `1df48dc9`. Pull requests [47](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/47) à [49](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/49). | [Publication Pages verte](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51771892230), 379 fichiers servis identiques et vrai démarrage vérifié. |
| Validé et publié | Connexion en ligne, mithril, livre de sorts, progression et recrutement en React TypeScript. Règles de lisibilité dans le linter. Pull requests [50](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/50) à [62](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/62). | [Contrôle complet vert](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51787817962) sur `62429f063`. [Publication Pages verte](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51792590122) sur `7677d9ab4`, 390 fichiers servis identiques et vrai démarrage vérifié. |
| Validé et publié | Rangement des 390 modules compilés du navigateur dans `generated/web`. Pull requests [63](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/63) à [67](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/67). | [Contrôle complet vert](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51815494006/attempts/2) sur `d25b18dc`, avec 818 modules à 100 % sur les quatre mesures. Comparaison de construction de 1 130 fichiers identiques. [Pages verte](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51823863144), 390 fichiers servis vérifiés. |
| Validé et publié | Guidage du combat, [PR 74](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/74). En mode allié, les cases déjà valides indiquent si une action réelle de soin ou de sort est disponible. | [Contrôle complet vert](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51827652111) sur `d9499883`, 43 contrôles et 818 modules aux quatre mesures à 100 %. [Pages verte](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51835671150) sur `3d60b36a`, 390 fichiers servis vérifiés et vrai démarrage réussi. |
| Validé et publié | Accessibilité. 46 stories de composants et de pages, trois règles ESLint et corrections des dialogues et guildes, sur `fecc264a`. | [Contrôle complet vert](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51837304570), 43 contrôles, 4 680 écrans comparés dans 27 suites et 822 modules à 100 % sur les quatre mesures. [Agrégat visuel vérifié](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51837304570/artifacts/17878195230). [Pages réussie](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51861000239) sur `03d9b6e6`. |
| Validé et publié | Liste des campagnes, premier écran écrit en React TypeScript, et règles d’écriture dans le linter, sur `34e46e15`. Pull requests [9](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/9) à [13](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/13). | [Publication Pages verte](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51704566343), 365 fichiers servis identiques, vrai démarrage et [essai iPhone](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51706881298) réussis. |
| Validé et publié | Moteur 0.4.335 sur `8320cfe3` : corrige le gel rare d’une partie au démarrage, dû à un défaut d’Emscripten. Règles d’écriture dans le linter. Pull requests [7](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/7) et [8](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/8). | [Publication Pages verte](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51685046688), vrai démarrage et [essai iPhone](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51690270385) réussis. |
| Validé et publié | Suivi commun des ordres en attente et six découpages de `mobile.mjs`, de 95 à 60 Ko, sur `925c2080`. | [Publication Pages verte](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51675277328), 362 fichiers servis identiques et vrai démarrage vérifié. |
| Terminé | Fichiers heroes dans Docker : 10 conteneurs et 15 volumes supprimés le 24 décembre avec l’accord de Franky. `heroes-goonk-era-oracle` et les images heroes sont conservés. | 2 362 fichiers absents de Git sauvegardés sur le Mac de Franky (privé, ne pas publier), relus sans erreur juste avant la suppression. |

Les chiffres de l’inventaire local sont des estimations signalées. La sauvegarde est vérifiée.

**Avant un changement d’assistant**, actualiser les lignes concernées et la fiche du dernier relais. Indiquer le dernier résultat vérifié, le SHA et le lien de CI, le responsable, la prochaine action et où retrouver les fichiers locaux. Utiliser **Validé et publié**, **Validé, publication à faire**, **En cours**, **Bloqué** ou **À faire** selon la preuve disponible. Ajouter les détails au [journal](docs/typescript-migration/progress.log). Suivre le [protocole de relais](docs/typescript-migration/handover.md) quand le contexte approche de sa limite.

**À la reprise**, lire aussi le journal du checkout principal `/Users/sevenone./Documents/git/heroes-goonk`, y compris quand la session travaille dans un clone. Comparer les SHA et les jobs avec GitHub, reprendre le prochain contrôle utile et conserver les résultats déjà validés. Si le clone a un tableau plus récent, partir de ses preuves et y reporter les décisions de conservation.

## Orchestration obligatoire à chaque reprise

Cette consigne s’applique à Claude Code, à Codex et à Antigravity dès la lecture de ce fichier. L’assistant actif pilote le chantier. À chaque nouveau lot, il vérifie les jobs déjà lancés, détermine quelles tâches ont des fichiers et des dépendances disjoints, puis applique la répartition suivante.

1. **DeepSeek exécute les lots indépendants et cadrés**, notamment les réécritures de tests dont le comportement attendu est établi. Utiliser jusqu’à quatre lots en parallèle dans des checkouts isolés, avec un seul rédacteur par lot. Un diagnostic de traces dont la cause reste à établir revient à l’assistant actif. Appliquer le [guide des modèles et efforts](docs/typescript-migration/coordination.md#moduler-leffort-par-signal-observable).
2. **Codex, Claude Code ou Antigravity vérifie les lots délégués avec son abonnement.** Le pilote cadre le lot, lit le diff complet et vérifie les preuves. Si un contrôle relève un défaut du candidat, DeepSeek reçoit l’erreur exacte et rédige la correction. Chaque module a droit à une première proposition et à deux corrections au plus, avec une nouvelle réservation et les mêmes contrôles à chaque réponse. Codex, Claude Code ou Antigravity traite les tâches complexes ou transversales. Les preuves et le code original de chaque essai restent accessibles depuis la PR. Suivre le [circuit de correction](docs/typescript-migration/coordination.md#corrections-deepseek-après-un-contrôle).
3. **Vérifier le registre avant chaque vague.** Lire en consultation seule le registre partagé dans `pikipiki/heroes-goonk-budget-ledger`. Vérifier l’éligibilité du lot et les huit réservations simultanées. Les nouveaux appels DeepSeek de cette migration sont autorisés sans plafond cumulé. Conserver l’historique des dépenses et des envois. Si le service ne répond plus ou si le solde est vide, poursuivre les travaux locaux.
4. **Réduire le contexte et valider à distance.** Consulter Graphify avant les lectures de code et agréger les preuves avec des appels d’outils filtrés. Exécuter les validations lourdes sur GitHub Actions et les parcours Playwright lorsque le lot touche le comportement ou le rendu. Après revue, intégrer les lots en séquence, mettre à jour `docs/typescript-migration/progress.log` et enchaîner sur le prochain lot autorisé. Les portes G0 à G5 restent préalables à la conversion.
5. **Ouvrir un serveur Hyperstack quand il accélère vraiment le travail.** Pour le plan du 29 décembre, ouvrir le serveur uniquement après un blocage instable et répété de la compilation WASM sur un lot critique. Limites de 1 USD par heure et 8 USD au total, avec destruction programmée et vérifiée. GitHub Actions reste la preuve de référence. Respecter les [règles du serveur](docs/typescript-migration/coordination.md#serveur-hyperstack-pour-accélérer).
6. **Écrire en parallèle, réunir un lot à la fois.** L’assistant actif prend les modules difficiles et travaille sans sous-agent. DeepSeek reçoit les petits fichiers simples, avec des cas de comparaison écrits avant l’envoi. Pendant qu’une vague tourne, préparer la suivante. Réunir ensuite les lots prêts et lancer un seul contrôle complet par publication. Suivre [la répartition en parallèle](docs/typescript-migration/coordination.md#avancer-en-parallèle-sans-régression).
   - **Un seul contrôle complet à la fois**, pour un groupe de trois à six pull requests. Chacune reste petite et lisible : on regroupe le contrôle, pas le code. Suivre [l’ordre des contrôles](docs/typescript-migration/coordination.md#garder-la-file-des-contrôles-courte). Pour gagner du temps sans retirer de test, appliquer les [changements mesurés](docs/typescript-migration/coordination.md#raccourcir-un-contrôle-complet), dans l’ordre.
   - **Huit envois DeepSeek à la fois** pour le plan optimisé du 29 décembre.
7. **Essayer chaque publication sur un iPhone simulé, sans son.** Le simulateur exige un Mac : utiliser ceux de GitHub, jamais Hyperstack ni un cloud sous Linux. Suivre [les règles de l’essai](docs/typescript-migration/coordination.md#essayer-le-jeu-sur-un-iphone-simulé).
8. **Passer chaque lot par une pull request lisible.** Franky y lit le code. Rester assez petit pour que GitHub affiche tous les fichiers. Ne jamais marquer du code comme généré dans `.gitattributes`. Fusionner après le contrôle complet, sans attendre une autre validation.
   - **Taille** : viser 500 lignes de code au plus, hors tests, preuves et fichiers produits. Plusieurs petites pull requests peuvent partager un seul contrôle complet.
   - **Catégorie** : le titre commence par `[critique]` quand le lot touche le moteur, les ordres envoyés, les sauvegardes, le démarrage, le combat ou le réseau. Sinon, il commence par `[non critique]`. La catégorie dit quoi relire en premier. Les contrôles automatiques restent les mêmes.

### Changer d’assistant selon les tokens restants

Franky alterne Claude Code et Codex selon l’abonnement qui a encore des tokens. Un seul assistant écrit à la fois.

- **Celui qui s’arrête** pousse son travail vérifié, note ici et dans le dernier relais les branches, les exécutions en cours et la prochaine action, puis arrête ses agents. Une branche non fusionnée est nommée avec son état.
- **Celui qui reprend** part de `origin/main` dans un clone à jour, lit ce fichier et le dernier relais, puis regarde les exécutions GitHub avant d’écrire. Le checkout principal peut être ancien et contenir des changements non validés : ne pas les effacer.

Le dossier `tools/migration-harness/` et `progress.log` restent hors Git, dans le checkout principal du propriétaire. Une session qui travaille dans un clone les lit à cet endroit.

## État courant

| Champ | Valeur |
| --- | --- |
| Mise à jour | 28 décembre 2026. P05 publié et vérifié dans les deux orientations sur Safari iPhone. |
| Phase en cours | P06 est clos et la géométrie mobile P04 est vérifiée. P04 et P05 poursuivent leurs lots restants. P07 est en qualification. |
| Lot en cours | Les [sélecteurs et onglets](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/220) sont publiés à `6d6cee325`. Le lot de [décisions mobiles](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/221) a passé son précontrôle et ses trois témoins moteur. |
| Responsable actif | Codex, avec les branches de préparation isolées. |
| Prochaine action | Suivre le rejeu de la [qualification P07](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52196794526). Le lot mobile est préparé sur P07 pour le prochain précontrôle exact. |
| Lot préparé | Accessibilité Storybook. Les PR [68](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/68) à [73](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/73) couvrent les 23 composants et activent les stories de pages. [Qualification en cours](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51817038644). Trois pages supplémentaires sur `quality/accessibility-entry-pages-20261225`. |
| Lot des stories de pages | Les 23 pages sont couvertes par les PR [73](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/73) et [75](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/75) à [83](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/83). Le lint complet passe et la [qualification des 46 stories](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51818471270) vérifie `7e2d294a`. Les règles ESLint d’accessibilité suivent par petites PR. |
| Règles d’accessibilité | Alternative d’image dans la [PR 84](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/84), prévention du clic seul dans la [PR 85](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/85), nom des boutons à icône dans la [PR 86](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/86). Leur qualification complète est lancée depuis la pile des 46 stories. |
| Corrections accessibilité | La [PR 92](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/92) adapte les tests, la [PR 93](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/93) rend les dialogues inertes à la fermeture et la [PR 94](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/94) corrige les guildes. Storybook, axe et les comparaisons Storybook passent sur [51822281675](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51822281675). La copie des nouvelles règles dans la fixture ESLint est corrigée et la couverture complète reste à relancer. |
| Autres lots préparés | Les 46 stories, les trois règles et les corrections axe sont [en qualification](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51822281675). Le guidage du combat est dans la [PR 74](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/74), les directions MUI dans la [PR 90](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/90), les dépendances et la normalisation des codes en ligne dans les PR [89](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/89) et [91](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/91). |
| Dernier relais | [Reprise vers zéro JavaScript applicatif manuel](docs/typescript-migration/lots/SESSION-2026-12-29-zero-js.md) |
| Porte avant migration | G0 à G5 ont une [preuve commune](docs/typescript-migration/lots/PORTES-validation-commune-2026-12-23.md) sur `aabf4236`. Une régression rouvre la porte concernée. |
| Preuve de couverture | [Qualification P05](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52189706429). 992 entrées à 100 % aux quatre mesures. 101 tâches réussies et deux mesures reprises du précontrôle. |
| Inventaire | [Base historique](docs/typescript-migration/inventory-baseline.csv) à `af811174`, 1 500 entrées. Au bilan, 2 060 MJS/JSX suivis, dont 560 ajoutés. Qualifier les tests, outils, prototypes et générés avant de chiffrer le portage |
| Backend | B00 qualifié à `ea25acd`, 101 tests et quatre mesures à 100 % sous Node 22 ([CI du relais](https://github.com/pikipiki/heroes-goonk-relay/actions/runs/47697132125)). La branche B01 à `c6788c6` et le premier module de rétention à `bfb4780` passent chacun 103 tests et les seuils à 100 % en local. CI du nouveau SHA en cours sur la branche du relais. |

Suivre le [plan par parcours](docs/typescript-migration/plan.md#p06-migrer-les-écrans-vers-react-typescript-par-parcours) et le [mode de coordination](docs/typescript-migration/coordination.md) pour passer de Codex à Claude Code ou OpenCode. Les [relais antérieurs](docs/typescript-migration/lots/) et l’[historique détaillé avant ce bilan](https://github.com/pikipiki/heroes3-goonks-and-magic/blob/69f5ec1c270787cb3d78c8314d3d1a31505d3bbd/MIGRATION_TYPESCRIPT.md) restent consultables à la demande.

Avant chaque commit, indexer ce fichier et la fiche « Dernier relais » actualisée avec delta, validations, reste et prochaine action. Vérifier le workflow du SHA poussé sur GitHub Pages. Netlify reste suspendu.

## Attentes fixes dans les tests

Le lint `goonk/no-fixed-test-wait` bloque les nouvelles pauses arbitraires dans les tests JS/TS et les parcours navigateur. Enchaîner sur un signal de fin ou un état observable. La référence historique doit décroître ; supprimer les délais par lots validés à distance avant la conversion du périmètre concerné. Voir le [relais dédié](docs/typescript-migration/lots/SESSION-2026-12-20-attentes-tests.md).

## Tests utilisateur et contournements

Appliquer les configurations officielles ESLint Testing Library React et Playwright, et les règles complémentaires `goonk/no-browser-test-bypass`, `goonk/no-dom-test-bypass`, `goonk/no-unawaited-browser-action`. Toute migration de tests remplace les interactions internes par des actions publiques et des assertions observables. Les tests de contrat technique sont séparés ; la référence historique est strictement décroissante. Voir le [relais dédié](docs/typescript-migration/lots/SESSION-2026-12-20-tests-utilisateur.md).

## Exception temporaire du 22 décembre 2026

Accordée par Franky pour employer un surplus de tokens, **du 22 décembre au soir au 23 décembre à 6 h**. Ensuite, la règle normale reprend : aucune conversion avant la validation de G0 à G5.

- **Permis :** convertir en TypeScript les modules simples (calculs, modèles, contrats) sans accès au DOM, sur des branches non publiées `quality/agent-ts-*-20261222`.
- **Interdit :** publier ces conversions, convertir un écran, changer un comportement, déclarer P02 ouverte.
- **Méthode :** la source `src/browser/*.mts` génère le `.mjs` déjà servi, comme dans l’essai `pilot/typescript-on-release-20261222`. Chaque module exige types stricts, tests, couverture à 100 % et preuve d’équivalence avec le fichier d’origine.
- **Après G0 à G5 :** rejouer chaque lot sur la révision commune, refaire ses preuves, puis publier par petits lots. Un module dont l’original a changé entre-temps est à reconvertir.
- **Reprise par Codex, Claude ou Antigravity :** lire le [guide de conversion](docs/typescript-migration/guide-conversion-module.md), puis les registres `TS-*-modules-2026-12-22.md` sur ces branches. Une branche sans registre est à considérer comme non vérifiée. Le lot B (16 modules, `cf0e703d`) a passé une relecture indépendante sans différence de comportement.

## Relais avant épuisement des tokens

Appliquer le [protocole écrit](docs/typescript-migration/handover.md) à **10 %, 5 % et 3 % du budget restant** : premier relais complet, actualisation avec gel des modifications, puis sauvegarde finale et restitution. Il doit couvrir tous les changements réalisés et tout le reste à faire. Sans compteur fiable, écrire des checkpoints préventifs fréquents et noter cette limite ; ne jamais attendre une coupure ni inventer un pourcentage. Cette règle vaut pour chaque LLM et client, y compris Antigravity.

## Lecture et reprise obligatoires

1. Lire ce fichier depuis le checkout courant, même s’il figurait déjà dans une conversation.
2. Lire `AGENTS.md`, puis les éventuels `AGENTS.md` du périmètre touché. Les règles UI, données privées et publication s’appliquent à tous les assistants.
3. Vérifier la branche, `git status --short`, `git log -5 --oneline` et les différences locales. Ne pas effacer ni embarquer les modifications d’un autre travail.
4. Lire le [plan complet](docs/typescript-migration/plan.md), puis le dernier relais et les sections pertinentes de la fiche du lot à reprendre. Ne pas charger tout l’inventaire si quelques chemins suffisent.
5. Réconcilier le statut avec les fichiers et commits présents. Un résultat de test n’est valable que pour la révision et l’environnement indiqués.
6. Pour une demande de migration, annoncer le lot, les fichiers prévus et les validations ; renseigner ici le responsable et le lot en cours avant de modifier le code. Pour toute autre demande, conserver le chantier en l’état.
7. Consulter Graphify avant les recherches dans le code, selon `AGENTS.md`. Si l’outil manque sur ce poste, consigner cette limite et utiliser des recherches ciblées ; ne pas inventer un résultat du graphe.

Un seul assistant écrit sur un même lot à la fois. Un nom dans cette fiche est une réservation documentaire, pas un verrou informatique. Ne jamais reprendre le lot d’un autre assistant actif sur la seule base du temps écoulé ; établir le relais ou obtenir l’arrêt explicite de l’autre session.

Le propriétaire demande de poursuivre les lots de migration séquentiellement avec un seul assistant. Les relais entre outils reprennent le dernier lot depuis ce point d’entrée.

## Ordre des travaux après l’audit du 24 décembre 2026

Franky a approuvé cet ordre le 24 décembre. Il passe avant l’ordre des phases ci-dessous et s’applique après la publication en préparation. Motifs et mesures : [audit de la stratégie](https://claude.ai/artifact/WdY4VXeKfSUTGPLFPZxPTM).

1. **Terminer P03, la frontière du moteur.** Une fonction nommée et typée remplace chaque numéro d’ordre, par exemple `inspectCreature(typeId)` au lieu de `command(42, …)`. Les nouveaux modules n’écrivent plus de numéro. Plus largement, aucune valeur en dur dans une fonction : constante nommée ou réglage passé en paramètre. Le linter compte ces valeurs et leur nombre ne peut que baisser (949 au départ, dans 141 fichiers). L’état du jeu a une seule description, comparée à ce que le C++ envoie.
2. **Vérifier les données reçues avec Zod**, dans sa version légère `zod/mini`. Le type TypeScript se déduit du schéma (`z.infer`) : ne pas l’écrire une seconde fois.
   - Où : données du moteur, sauvegardes et réglages relus, messages du réseau et des workers. Pas entre deux modules typés.
   - Un champ inconnu est accepté. En test, une donnée non conforme fait échouer l’essai. Chez le joueur, elle est signalée sans bloquer la partie.
   - Appeler `z.config({ jitless: true })` avant le premier schéma, pour ne pas créer une nouvelle dépendance à `unsafe-eval` dans la politique de scripts du site. Ne pas utiliser `z.compile`.
   - Commencer par un pilote sur un seul message. Mesurer le poids servi et le temps passé en combat avant de généraliser. Remplacer ensuite les contrôles écrits à la main, un par un. Pilote fait le 24 décembre sur l’état du combat : 7 Ko servis, 0,55 ms par état sur un processeur ralenti six fois. Décision et mesures dans l’[ADR 0003](docs/adr/0003-engine-data-checked-with-zod.md).
3. **Découper `mobile.mjs`** en plusieurs lots, un par responsabilité, publiés séparément.
4. **Publier 20 à 40 modules à la fois.** Avant chaque écran, trier les défauts volontaires non détectés qui touchent le focus, le défilement ou l’envoi d’ordres.
5. **Ranger les fichiers par domaine avant P05**, puis refuser les imports en boucle par ESLint. Essayer React sur un seul écran simple avant les autres.

### Architecture à suivre

Franky a approuvé ces décisions le 24 décembre. Elles précisent l’ordre ci-dessus. Motifs, mesures et schéma : [audit de l’architecture](https://claude.ai/artifact/CYy7T8x85hXnyksCj4Fpsh).

1. **Une seule porte vers le moteur.** Un module reçoit l’état du jeu, un module envoie les ordres nommés. ESLint refuse ensuite tout autre accès à `goonk-state`, à `Module._vcmi…` et aux variables globales `goonk…`. Cette étape passe avant le découpage de `mobile.mjs`, Zod et React. Les numéros sont dans `src/browser/engine/order-codes.mts` et les ordres nommés dans les fichiers voisins : ajouter un ordre à cet endroit, jamais dans un écran.
2. **Un type d’état par écran**, déduit de son schéma Zod. Le nom de l’écran choisit le type : le compilateur signale un écran oublié.
3. **Un seul suivi des ordres en attente** : envoyé, constaté dans l’état, ou expiré. Il remplace les variables `pending…` de `mobile.mjs`. Garder l’envoi de l’état répété chaque seconde tant que ce suivi n’est pas en place. Ne pas modifier le C++ dans ces lots.
4. **Toute l’interface en React et MUI, sans HTML écrit en texte.**
   - Cible : aucun appel à `renderMarkup` et aucun `innerHTML` dans l’interface à la fin de P06. Au départ, 73 modules et 151 appels. Leur nombre ne peut que baisser, et un nouveau module n’en ajoute pas. Le linter le vérifie avec `tests/quality/text-markup-baseline.json`, qui compte 165 écritures dans 78 fichiers, références de fonction comprises.
   - Convertir un écran entier à la fois : un écran est en HTML ou en React, jamais les deux. Un composant reçoit ses données et ses actions par ses propriétés, sans chercher ses boutons dans la page.
   - Un composant lit l’état du moteur avec `useSyncExternalStore`, sans `useEffect` et sans bibliothèque d’état.
   - Exceptions raisonnables : la page HTML de départ et son attente, affichées avant le chargement de React, et les dessins sur canvas de la carte et du combat. Toute autre exception s’écrit dans une ADR avec sa raison.
5. **Des dossiers par domaine, sans changer les adresses publiées.** Adapter d’abord la construction : elle réécrit les imports et garde l’adresse `web/…` actuelle, dont 35 modules sont cités par des preuves du moteur. Les `.mjs` produits restent dans Git jusqu’à la fin de P05. Leur retrait demandera une ADR. En attendant, les ranger dans un dossier `generated`, avec une règle de linter (demande de Franky du 25 décembre, premier lot du [dernier relais](docs/typescript-migration/lots/RELAIS-2026-12-25.md#suite-du-travail)).
6. **Les formulaires avec React Hook Form**, demande de Franky du 25 décembre.
   - Où : les écrans qui envoient une saisie. Créer une partie en ligne, la rejoindre avec un code, saisir son nom, emprunter à la banque, répondre à une question de campagne.
   - Les règles de saisie sont un schéma Zod, relié par `@hookform/resolvers`. Mesurer le poids servi au premier formulaire et vérifier que le schéma commun `engine/schema.mts` convient.
   - Une recherche, une quantité seule ou un choix envoyé tout de suite au moteur restent de simples champs MUI.
   - État : bibliothèque non installée. Commencer par les écrans de partie en ligne, encore en HTML, puis reprendre `LoanForm` et `OnlineLoginContainer`.
7. **Un rendu 3D facultatif, après P06.** Il lit l’état par la porte du moteur et envoie les mêmes ordres nommés que la 2D. Il ne touche ni aux règles ni aux sauvegardes. L’interface reste en React et MUI. Pour le préparer, garder dans P06 les données et les ordres hors des composants, et ne pas lier un écran à son dessin sur canvas. Voir l’[architecture du rendu 3D](docs/typescript-migration/relief-3d.md).

## Ordre des phases

| Phase | Objet | Dépendances | État |
| --- | --- | --- | --- |
| P00 | Préparer plan, inventaire et relais commun | Aucune | Préparé |
| P01 | Installer le socle qualité, atteindre 100 % et établir les baselines visuelles G0 à G5 | P00 | G0 à G5 validées sur `aabf4236`. À maintenir |
| P02 | Ajouter la chaîne TypeScript et un pilote sans changer les URL publiques | P01, G0 à G5 validées | Terminée, en ligne |
| P03 | Typer les contrats moteur, événements, identifiants et données externes | P02 | Porte unique vers le moteur en ligne. Schémas Zod ajoutés écran par écran |
| P04 | Migrer les fonctions pures et modèles métier par petites grappes | P03 | Terminée sur `64b93edd`. Pages et Safari ont vérifié le montage mobile TypeScript. |
| P05 | Migrer la bibliothèque vers React TypeScript, typer ses adaptateurs MUI et supprimer `src/ui` après déplacement | P04 | Bibliothèque et adaptateurs en TypeScript. `src/ui` supprimé. Pages et Safari ont validé le lot. |
| P06 | Migrer les écrans et leurs interactions vers React TypeScript, par groupe de parcours | P05 | Terminé. La référence compte zéro écriture applicative de HTML en texte. [Pages](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52174612610) et [Safari](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52183162208) valident `a24e59a99`. |
| P07 | Migrer démarrage, stockage, workers et multijoueur | P03, P06 | Terminée sur `cb86ff7c`. [Pages](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52473923810) et [Safari](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52477415632) sont verts sur ce commit. Zéro source JavaScript manuelle du jeu dans le périmètre. |
| P08 | Migrer générateurs et scripts actifs de construction et d’audit | P02 ; coordination avec P04 à P07 | 17 modules dans `src/scripts` et huit outils préparés et vérifiés. |
| P09 | Migrer tests, outils navigateur et prototypes actifs | Outillage P02 ; au fil de P04 à P08 | 103 suites et deux fixtures préparées et vérifiées. |
| B00 à B06 | Caractériser puis refactorer le backend Node en DDD et le typer | G0 à G5 avant refactoring | B00 qualifié sur la base indiquée. B01 à B06 à faire après validation des portes |
| C01 à C04 | Auditer et réduire les commentaires, créer ADR et issues, fermer les exceptions | G0 à G5 avant nettoyage | Audit préparatoire P01-07 terminé. 1 468 commentaires classés, aucun retrait. Nettoyage après les portes qualité |
| P10 | Fermer la dette de typage et valider la version complète | P03 à P09, B06, C04 | À faire |
| R00 à R11 | Ajouter un [rendu 3D facultatif](docs/typescript-migration/relief-3d.md), éteint par défaut et réglable dans la configuration du jeu. Il garde toutes les fonctions de l’interface | P06 terminée | À faire. Décision de Franky du 25 décembre : ne rien commencer avant la fin de P06, puis travailler sur une branche séparée |

Chaque phase devient plusieurs lots, par exemple `P06-01`. Les dépendances sont des portes de validation ; le temps passé et le nombre de fichiers renommés ne prouvent pas l’achèvement d’une phase.

## Estimation de durée, modèles et effort par phase

La [fourchette du 4 décembre](https://github.com/pikipiki/heroes3-goonks-and-magic/blob/69f5ec1c270787cb3d78c8314d3d1a31505d3bbd/MIGRATION_TYPESCRIPT.md#estimation-de-durée-modèles-et-effort-par-phase) de 125 à 280 heures d’agent incluait le backend et les commentaires. Elle précède les nouveaux parcours. Refaire le calcul après trois lots vérifiés puis le pilote P02, en séparant travail, revue, CI et attentes de quota. Les [réglages et mesures proposés](docs/typescript-migration/coordination.md) se fondent sur le risque de chaque lot.

## Documents de référence

- [Plan complet et critères de sortie](docs/typescript-migration/plan.md) : stratégie, lots, tests, risques, retour arrière.
- [Inventaire initial](docs/typescript-migration/inventory-baseline.csv) : tous les `.mjs` et `.jsx` suivis à la base indiquée, avec empreintes ; voir le [registre G0](docs/typescript-migration/g0-scope-registry.md) pour les catégories et ajouts.
- [Exigences qualité bloquantes](docs/typescript-migration/quality-gates.md) pour le lint, les tests, le cycle de vie du DOM et GitHub Pages.
- [Comparaisons visuelles](docs/visual-comparisons.md) : référence = dernier déploiement vert, ligne `Visual-change:` pour un changement voulu, bruits de capture neutralisés.
- [Publication P01-06](docs/typescript-migration/lots/P01-06.md) pour les contrôles bloquants Pages et l’historique des aperçus.
- [Évaluation du backend et DDD](docs/typescript-migration/backend-assessment.md) : constats, frontières et lots B00 à B06.
- [Empreintes de goonk-country](docs/typescript-migration/reference-goonk-country.json) : référence exacte et périmètre lu.
- [Commentaires, ADR et ratchet](docs/typescript-migration/comment-policy.md) : catégories, skill delete-comment et contrôle CI.
- [Audit sémantique P01-07](docs/typescript-migration/lots/P01-07.md) : inventaire, décisions à conserver et suivi des contournements.
- [P00-03](docs/typescript-migration/lots/P00-03.md) : estimation mesurée et mise en place du contrôle, sans nettoyage global.
- [Protocole de relais](docs/typescript-migration/handover.md) : prise en charge, arrêt, preuve, publication et modèle de fiche.
- [P00-02](docs/typescript-migration/lots/P00-02.md) : exigences complémentaires et limites ; [P00](docs/typescript-migration/lots/P00.md) conserve la préparation initiale.

Ne pas dupliquer l’état courant dans `CLAUDE.md`, `GEMINI.md`, les règles Cursor ou Antigravity. Ces fichiers restent des pointeurs vers cette page. Les fiches de lots sont des historiques de preuves ; seul ce fichier choisit le prochain travail.

## Règles à préserver pendant la migration

- Avant toute conversion ou refonte du code, valider G0 à G5 : 100 % lignes/instructions/fonctions/branches sur le code actif JS concerné, baselines visuelles et règles bloquantes ; ne pas assimiler ce 100 % à une couverture C++/WASM.
- Ne pas introduire de useEffect applicatif ; imposer sa détection ESLint. Démonter les éléments inutiles quand possible par leur propriétaire, sans supprimer les nœuds React ou natifs arbitrairement.
- Bloquer les nouveaux `setTimeout` par ESLint et réduire la référence des appels historiques sous tests.
- Reprendre l’[arborescence de goonk-country](docs/typescript-migration/plan.md#arborescence-du-frontend-react) sous `src` avec `components` (présentation, dumb), `containers` (logique applicative, smart), `pages` (assemblage des écrans), `hooks`, `i18n`, `providers` et `utils`. Nommer chaque composant de logique avec le suffixe `Container`. Appliquer BEM (`block__element--modifier`) aux classes CSS créées ou renommées pendant la migration. Colocaliser le `.tsx`, ses types dans un `.types.ts`, le CSS spécifique, la story `.stories.tsx` et les tests dans le dossier du composant. Storybook découvre les stories dans `src/components` et `src/containers`.
- Préserver les règles de jeu, identifiants, commandes du moteur, sauvegardes, animations et apparence. Un correctif fonctionnel découvert est traité séparément et explicitement.
- Écrire tout nouveau fichier en TypeScript, y compris les tests, les outils et les parcours de navigateur. Le linter refuse un nouveau `.mjs` écrit à la main et le nombre des anciens ne peut que baisser, jusqu’à zéro à la fin de P09.
- Les navigateurs continuent à recevoir du JavaScript ESM. Une source TypeScript n’est pas un module directement publiable.
- Ne pas renommer globalement les `.mjs` en `.ts`. Les URL `.mjs`, leurs chemins relatifs, les workers, le cache hors ligne et les empreintes des preuves ont des consommateurs existants.
- Faire hériter les futurs projets TypeScript de `tsconfig.strict.json` et appliquer `strict: true` au relais. Interdire tout `any`, tout cast et toute assertion non nulle. Utiliser les gardes de type et `satisfies`. Interdire aussi `@ts-nocheck`, `declare module '*'` et les exclusions destinées seulement à faire passer le contrôle.
- Les 54 fichiers `.ts` de `work/vcmi-wasm/launcher/translation/` sont des catalogues XML Qt : les exclure du compilateur TypeScript et les conserver intacts.
- Générés, tiers et preuves historiques sont classés et justifiés, pas convertis mécaniquement. Un généré `.mjs` peut rester `.mjs` si sa source typée et sa reproduction sont identifiées.
- Tout lot de code terminé exige des contrôles pertinents, une fiche de relais, un commit et un push vers `origin/main`, puis la vérification de GitHub Pages, conformément à `AGENTS.md`.
- Un test non exécuté, ignoré ou bloqué reste explicitement tel quel. « Aucune régression observée dans les contrôles exécutés » ne signifie pas une garantie universelle.

## Phrase de reprise commune

À coller dans Codex, Claude Code, OpenCode, Gemini, Antigravity ou Cursor si la lecture automatique n’est pas disponible :

> Dans le dépôt Heroes Goonk à jour, lis d’abord AGENTS.md et MIGRATION_TYPESCRIPT.md, puis les documents et le dernier relais qu’il indique. Résume le lot actuel, sa dernière validation et la prochaine action concrète. Si je te demande de poursuivre la migration, reprends uniquement le prochain lot autorisé, préserve le comportement, exécute ses validations et actualise le même point d’entrée avec un relais complet. Respecte les relais écrits à 10 %, 5 % et 3 % de tokens restants, ou les checkpoints préventifs si le compteur manque. Ne marque jamais un test non exécuté comme réussi.

Les agents qui ouvrent le dépôt peuvent lire ces fichiers. Dans un chat web sans accès au dépôt, fournir ces documents à jour et les sources nécessaires ; le chat ne peut pas découvrir les changements Git tout seul. Une configuration de lecture est une instruction, pas une garantie que tous les produits ou toutes les versions l’exécuteront : vérifier à la reprise que l’assistant cite le bon lot et la bonne base.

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

Le lot A a passé la [qualification complète](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52452543922)
sur `a01b00ed`. Le commit de publication rattache à Pages la couverture
vérifiée des 1115 modules de ce même arbre applicatif. Pages et Safari
restent à confirmer après publication.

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

Le correctif du premier lot `4d2e9013` a passé son précontrôle.
Sa [qualification 52492400395](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52492400395)
précède la publication Pages et Safari. Le deuxième lot poursuit les
ports soumis au filtre d’équivalence et au rejeu de leurs tests.

Le deuxième lot intègre le test DOM du calendrier et l’entrée du parcours
des cartes hébergées. Les deux cas du calendrier et le démarrage de 286
cartes sur Linux donnent les mêmes résultats dans les deux versions.
Le deuxième lot laisse 1121 fichiers actifs en JavaScript.

Les constantes du contrat de capture stable portent leur déclaration
ambiante explicite. L’inventaire AST des commentaires peut lire ce contrat
du deuxième lot, et les vérifications de capture sont conservées.

Trois tests DOM rejoignent le deuxième lot avec le contrat du montage
mobile existant. Les tests de titre de scénario, de rotation du combat
et de suppression de la sauvegarde automatique gardent le même AST et
leurs trois réussites. Il reste 1118 fichiers actifs en JavaScript sur
cette branche.

Le test de retraite mobile rejoint le deuxième lot après vérification
du même scénario Vitest et du même AST. Il reste 1117 fichiers actifs.

La passe mécanique peut déduire le type d’une variable de test depuis
la fonction de montage, y compris si le retour contient plusieurs champs.
Treize cas maintiennent la couverture de cette inférence à 100 % aux
quatre mesures. Le filtre strict, le lint et la parité des tests restent
requis pour chacun des ports.

Le contrôle du répertoire de l’archive moteur rejoint le deuxième lot.
Node 22 retrouve les mêmes quatre entrées de l’archive Git vérifiée.
Il reste 1116 fichiers actifs en JavaScript sur cette branche.

La vérification de parité accepte les rapports TAP de Node en plus des
rapports Vitest. Elle compare les cas et les résultats en ignorant
uniquement leurs durées.

La [qualification 52486744396](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52486744396)
a comparé les 4680 écrans une seule fois chacun. Le dernier contrôle
a ensuite échoué car son checkout partiel omettait les scripts du
sélecteur d’archive. Les deux chemins de checkout incluent désormais
ces scripts et le test vérifie les deux listes. Aucun commit du
premier lot P08/P09 n’a été publié. Reprendre le précontrôle et la
qualification du candidat corrigé.

Le deuxième lot reprend le correctif de checkout `4d2e9013` de la
qualification. Les preuves de sa branche et la publication du premier
lot restent suivies sur leurs SHA respectifs.

Les contrats partagés couvrent les signaux, les temporisations
simulées et le nom de sauvegarde réellement utilisé par la reprise.
Les sources exécutables de reprise et les modules servis gardent
les mêmes octets après effacement des types et émission.

Les déclarations des fixtures de commande utilisateur décrivent
leurs opérations existantes. La préparation communique les fichiers
de types locaux en plus des signatures et rafraîchit les diagnostics
avant les corrections suivantes.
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

Le deuxième lot reprend le premier lot publié sur `de105178`.
Les vérifications Pages et Safari ont confirmé l’identité du paquet
avec celui des trois ponts natifs. Les 20 ports du deuxième lot et
la préparation DeepSeek restent sur leur branche de travail.

Le compilateur des offres DeepSeek charge la déclaration de la matrice
navigateur déjà présente dans le projet qualité. Les diagnostics des deux
helpers de campagne reconnaissent désormais `calls`. Les 16 tests ciblés
et la compilation stricte du projet qualité passent. La prochaine étape
reste la revue de la correction en cours, puis le pilote de 20 tests.

Le contrat de fixture de l’équipement représente les instantanés natifs
partiels déjà exercés par les tests. Les deux fichiers du pilote perdent
11 diagnostics stricts au total. Les 78 scénarios d’équipement et de
fermeture passent. La prochaine étape reste la revue des helpers.

La préparation des ports de tests Node accepte les deux rapports TAP
par fichier. Elle exige les mêmes cas réussis avant la vérification de
l’AST. La préparation des suites Vitest conserve son format JSON.
Les neuf tests de parité passent et le contrôle de bout en bout sous
Node 22 confirme le rejet des rapports absents ou différents.

La passe mécanique précise les cas Vitest à valeurs littérales avec un
paramètre de type effaçable. Les 16 tests du préparateur couvrent ses
quatre mesures à 100 %. Le test de confirmation de combat passe de
sept à deux diagnostics dans la passe mécanique. Il reste à faire
revoir les deux points de contrat DOM avec le fichier d’origine.

La passe mécanique sans appel a vérifié 979 fichiers de test actifs.
Deux fixtures des parcours du bâtisseur et du recrutement rejoignent
le deuxième lot après comparaison de l’AST et des états sous Node 22.
Le lot prépare 22 ports et laisse 1114 fichiers actifs. Les témoins
navigateur ciblés doivent encore rejouer les nouveaux imports. La
fixture mobile attend le rejeu de son pilote historique.

Les offres DeepSeek reçoivent les emplacements des règles de structure,
de lisibilité et d’écriture, avec leurs compteurs historiques. Les
cas Vitest littéraux sont transmis comme suggestions de types, à côté
des sources et diagnostics d’origine. Les 136 tests ciblés et le
projet qualité strict passent. Les deux témoins navigateur du dernier
port mécanique sont en cours sur `9c92d6cdd`.

Les imports de mocks Vitest différés suivent les conversions avec
vérification de leur liaison à `vi`. Les 11 tests ciblés et le projet
qualité strict passent. Le pilote reste à 20 fichiers, dont deux suites
Node vertes, pour 104 cas de référence au total. Le rejeu des deux
anciens témoins sur `main` reproduit les échecs du candidat. Leurs ports
seront réservés à une reprise avec des témoins vérifiables.

La reprise du deuxième lot se fait sur
`migration/zero-js-tools-ready-261229` avec 20 ports préparés et 1116
fichiers actifs en JavaScript. Les deux conversions de fixtures déjà
validées par AST sont conservées sur `migration/zero-js-tools-second-261229`.
Les échecs de leurs témoins sont reproduits sur `main`. Les 13 tests
ciblés et le contrôle strict passent sur la branche de reprise.

Le premier tour de correction des huit helpers est réconcilié. Le
[dernier tour](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52509029371)
est actif. Le registre conserve les règlements individuels et vérifie
leur présence durable avant l’écriture suivante. Ses 41 tests passent.
Le pilote de 20 fichiers utilise ce correctif dès que le registre
est vide et que les offres des helpers sont revues.

Le dernier tour des helpers a été réconcilié. Une offre passe le
strict et le lint sur `screen-identity-cases`. Le contrat et l’AST
conservent leurs onze résultats Node 22. La variante navigateur
`weekly-roster` doit passer avant l’intégration et le pilote.

Le témoin ciblé de `screen-identity-cases` a comparé 32 cas sans
écart sur Chromium et WebKit. Le helper rejoint la branche du
lot, qui contient 21 ports et laisse 1115 fichiers actifs. Le
bilan G2 global reste rouge sur les variantes non rejouées. La
qualification complète du lot reste nécessaire avant Pages.
Les corrections DeepSeek reçoivent désormais le premier écart de
l’AST et la position exacte des syntaxes interdites.

Les contrats partagés des tests décrivent les contrôles qui peuvent
exposer `disabled`. Le transport attend la fin de la temporisation
et accepte les valeurs de retour qu’il ignore déjà. Les tests de
composants et de relance passent. L’AST du transport reste identique.
Ces contrats alimenteront les tours de correction du pilote.

Le premier pilote a validé 5 fichiers sur 20 après ses deux
corrections et ses rejeux. Ces cinq ports et le port mécanique du
chargement rejoignent le deuxième lot. Les six suites ont les mêmes
49 cas réussis. Le lot compte 27 ports préparés et 1109 fichiers
actifs. Un nouvel essai de 20 fichiers distincts est lancé avec
la demande précisée. La vague de 50 attend son résultat vérifié.

La relecture du reliquat du premier pilote a permis de récupérer la
suite d’équipement et d’autorisations via ses annotations seulement.
Elle conserve ses quatre cas et porte le deuxième lot à 28 ports.
Il reste 1108 fichiers JavaScript actifs sur sa branche.

La passe gratuite sait maintenant importer, en `import type`, un
type manquant exporté sans ambiguïté par une dépendance déjà importée.
La vérification ciblée de 36 fichiers affine les diagnostics et
laisse les conversions qui échouent aux contrôles dans la file active.
La prochaine sélection de 50 est distincte du nouvel essai. Ses
393 cas de référence passent. Son envoi attend toujours le seuil de 15.

Les dossiers d’envoi Flash conservent les positions et codes du
compilateur avec des chemins portables. Les déclarations locales
jointes correspondent à la version suivie par Git. Les 50
dossiers conditionnels ont été régénérés et leurs sources
correspondent à l’identique aux fichiers sélectionnés.

Les contrats des préférences décrivent les opérations réellement
lues ou écrites par le jeu. Le repérage de la cible d’un événement
demande sa propriété `target`. Le résumé d’un bâtiment accepte son
objet complet. Les cinq modules gardent leur AST exécutable et
les 19 cas ciblés restent verts.

La revue Flash vérifie désormais le code après son formatage
canonique, puis applique le strict et le lint sur ce même texte.
Le nouvel essai dispose de sept ports initiaux rejoués à
l’identique. Une huitième offre dépassait la limite de taille
après formatage et suit son propre cycle de deux corrections.

Les dossiers d’envoi incluent désormais les déclarations de types
du dépôt référencées par les signatures. Les extraits sont tirés
du code suivi par Git. La préparation des 50 dossiers garde leurs
sources identiques et regroupe 277 références vérifiées.

Treize offres du nouvel essai Flash conservent leurs 33 cas Node.
Le contrôle d’une offre supplémentaire après formatage se poursuit.
Le score Flash pourra atteindre au plus 14 sur 20. Une suite DOM
a été reprise séparément après les deux corrections, avec ses
deux cas à l’identique. Le lot compte 42 ports préparés et laisse
1094 fichiers actifs. Un autre essai de 20 fichiers distincts
est préparé avec 136 cas de référence et les contrats suivis.

Les règles de balisage natif exposent leur contrat ESLint côté
TypeScript. Les 56 cas existants sont verts. Les deux tests
candidats acceptent désormais une annotation `Linter.Config` en
préservant leur AST. Les corrections Flash reliront ces contrats.

Le contrat du constructeur de règles de restriction décrit les
métadonnées toujours présentes. L’offre de caractérisation les
utilise avec le même AST et passe désormais le strict et le lint.
Le format expérimental par extraits est vérifié sur deux offres.

Le troisième essai confirme neuf ports sur 20 avec 94 cas
identiques. Le deuxième lot atteint 51 conversions préparées et
1085 fichiers actifs. L’essai par extraits est lancé sur
20 autres fichiers et 75 cas de référence. La vague de 50 attend
toujours au moins 15 réussites sur un essai.

Le réconciliateur d’inventaire expose ses entrées facultatives et
ses résultats au compilateur. Les 33 cas existants passent.
La prochaine sélection de 50 est distincte de l’essai par extraits
et dispose de 161 cas de référence. Elle attend son seuil.

Les témoins TypeScript disposent désormais du contrat des deux
fonctions de preuve historique. Les huit cas ciblés passent.

Les prochains dossiers Flash peuvent inclure des annotations
mécaniques partielles qui réduisent les erreurs du compilateur
et conservent l’AST. Les diagnostics de la source initiale restent
joints. Les témoins restaurés depuis les objets Git fournissent
de nouvelles références de rejeu sur des octets identiques.

Le test d’aptitude du commandant a été porté après ses deux
corrections Flash. Le calcul déclare les seuls champs qu’il lit,
avec le même AST exécutable. Son cas Node passe à l’identique.
Le deuxième lot atteint 52 ports et 1084 fichiers actifs.

Les témoins visuels disposent des types PNGJS épinglés et de
déclarations pour la comparaison de pixels. Les 18 cas témoins
passent. Les algorithmes et leurs seuils restent définis dans les
modules existants. Utiliser ces contrats pour les offres de tests.

Les contrats du scénario mobile et de la comparaison matricielle
décrivent les valeurs échangées par leurs fixtures. Les 112 cas
des 32 suites mobiles et les 18 cas visuels passent.

Les règles existantes de visibilité native et React exposent leur
contrat ESLint à l’outillage de migration. Les 85 cas qui exercent
ces règles passent avec leurs assertions d’origine.

Les déclarations du paquet de données et de la compilation
d’artefacts exposent leurs résultats aux tests. Les 35 cas ciblés
passent, avec le strict de l’outillage et des tests. La passe gratuite
reconnaît le témoin Wayfarer parmi les fichiers en préparation.

Cinq ports déjà vérifiés de l’essai par extraits sont intégrés
avec le témoin Wayfarer de la passe mécanique. Les 33 cas sont
identiques. Le deuxième lot atteint 58 ports et 1078 fichiers
JavaScript actifs. Les deux sélections de 50 sont prêtes avec
190 et 354 cas de référence.

Les services de la politique ERA et la fixture de thème React
exposent leurs contrats aux tests. Les 41 cas Node exécutés et
les 31 cas Vitest ciblés passent.

Les types des cartes de dépendances et des impacts visuels
sont disponibles pour les ports de l’outillage. Les 40 cas
ciblés et le strict passent. La troisième sélection est
distincte des deux premières et dispose de 267 cas de référence.

Les 150 dossiers des trois vagues préparées sont distincts et
absents des envois déjà vérifiés, y compris les anciens essais.
Les sélections révisées disposent de 166, 194 et 266 cas de
référence. L’ordre des lanceurs reste lié aux preuves du registre.

Le pont de test navigateur expose les types Playwright, les
coordonnées et les messages qu’il enregistre. Seize parcours
actifs l’utilisent. Le témoin Chromium de la plage de recrutement
et le strict du projet qualité passent.

La vague `vague50-seuil8` a rejoué 9 ports et 32 cas à l’identique.
Le port des Dragonlings provient du rejeu mécanique après typage du contrat.
Le lot compte 68 ports et 1068 fichiers JavaScript actifs.
Les reçus GitHub vérifiés vont de `52548910163` à `52563520828`.
Les autres offres restent différées avec leurs diagnostics.
Poursuivre les vagues et qualifier le lot groupé avant publication.

La vague `vague50-lot-suivant` a rejoué 4 ports et 10 cas à l’identique.
Le lot compte 80 ports et 1056 fichiers JavaScript actifs.
Les reçus GitHub vérifiés vont de `52564091711` à `52578626018`.
Les autres offres restent différées avec leurs diagnostics.
Poursuivre les vagues et qualifier le lot groupé avant publication.

Le test de surveillance des mises à jour hors ligne est repris après
deux corrections DeepSeek. Le lot totalise 81 ports et laisse 1055
fichiers JavaScript actifs. Les 22 cas hors ligne passent, dont les
quatre cas exacts du témoin migré.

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

La vague `vague50-lot-troisieme` a rejoué 2 ports et 8 cas à l’identique.
Le lot compte 90 ports et 1046 fichiers JavaScript actifs.
Les reçus GitHub vérifiés vont de `52579468420` à `52594954442`.
Les autres offres restent différées avec leurs diagnostics.
Poursuivre les vagues et qualifier le lot groupé avant publication.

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

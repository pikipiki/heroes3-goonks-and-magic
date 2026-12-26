# Plan complet de migration vers TypeScript

La migration vise à détecter plus tôt les erreurs de données, d’identifiants et d’appels, tout en conservant le jeu publié. Elle se fait en lots vérifiables et reprenables par n’importe lequel des assistants. L’état courant est uniquement dans [MIGRATION_TYPESCRIPT.md](../../MIGRATION_TYPESCRIPT.md).

## Exigences renforcées du 3 décembre 2026

Adopter les principes de `goonk-country` après vérification de leur compatibilité et le skill Google **Modern Web Guidance** fourni par le propriétaire. Les [portes qualité](quality-gates.md) détaillent Google/Airbnb, le lint sans useEffect, le démontage DOM, la couverture totale, Vitest, Storybook, Playwright, GitHub Pages et Graphify. **P02 commence après la validation de G0 à G5 sur le code existant.** Les publications et leurs vérifications passent uniquement par GitHub Pages pendant la suspension de Netlify demandée par le propriétaire.

Le [backend Node](backend-assessment.md) est inclus dans le plan avec des lots DDD B00 à B06 et des validations propres. Le moteur C++ reste une frontière native, sans réécriture implicite. La [référence goonk-country](reference-goonk-country.json) fixe les fichiers et le commit effectivement lus. Les sources de ces dépôts voisins ne sont pas modifiées lors de cette préparation.

DeepSeek rédige les modules simples qui lui sont délégués et dispose de deux corrections au plus par module après sa première proposition. Codex, Claude Code ou Antigravity fournit le diagnostic exact, vérifie chaque résultat via son abonnement et prend les tâches complexes. Le [circuit de correction](coordination.md#corrections-deepseek-après-un-contrôle) précise les preuves et les réservations par tentative.

## Commentaires et ADR

La [politique des commentaires](comment-policy.md) applique la nouvelle demande : Tautology/Stale à supprimer, Excuse à suivre par issue avant retrait, Decision Record à déplacer en ADR. Le skill canonique `delete-comment` et le lint autonome par empreintes rendent le processus répétable. Le ratchet conserve les commentaires actuels puis n’autorise que leur réduction ; l’audit sémantique et le nettoyage restent à réaliser après caractérisation. Les licences, directives et types JSDoc utiles font l’objet d’une revue distincte.

Ajouter P01-07 pour l’audit avant nettoyage et C01 à C04 pour les suppressions vérifiées, issues, ADR et exceptions. La fermeture du chantier inclut ce reliquat. Les nouveaux outils de contrôle sont vérifiés par leurs propres tests ; leur installation ne vaut pas validation des portes sur le jeu entier.

## Périmètre et référence initiale

Inventaire Git du 3 décembre 2026, base `af811174e73b743e8b777da37162331223c3673f` :

| Zone | Fichiers MJS suivis | Traitement à qualifier |
| --- | ---: | --- |
| `web/` | 163 | Interface, adaptateurs, chargement, données et sorties générées |
| `src/` | 11 | Sources UI, thème et runtime |
| `scripts/` | 323 | Construction, génération, audits et port ERA |
| `tests/` | 316 | Tests Node et contrats de compatibilité |
| `work/browser-tests/` | 670 | Parcours navigateur, outils et preuves natives |
| `docs/` | 5 | Prototypes ou outils de documentation |
| `outputs/` | 4 | Artefacts suivis à classer avant toute conversion |
| Total | 1 492 | Aucun de ces fichiers n’a encore été migré par ce chantier |

Huit sources `.jsx` complètent le périmètre : cinq dans `src/`, deux dans `docs/`, une dans `work/browser-tests/`. Les 54 fichiers `.ts` du dépôt sont du XML Qt dans le lanceur natif ; ils ne constituent pas une base TypeScript. Le [CSV initial](inventory-baseline.csv) est un instantané de 1 500 entrées avec SHA-256, pas un compteur de sources actives ni de travail terminé.

P01 doit attribuer à chaque entrée une disposition : source active à migrer, généré à reproduire, code tiers à conserver, preuve historique à préserver ou outil obsolète à justifier. Les éventuels fichiers actifs `.js`, workers et points d’entrée HTML sont ajoutés au registre du périmètre après recherche ciblée. Ne pas ignorer un consommateur JavaScript au motif que la demande initiale portait sur `.mjs`.

Les modules générés restent comptabilisés comme sorties ; le progrès se mesure sur les sources actives typées et leurs contrôles, pas sur la disparition de l’extension `.mjs`. Aucun pourcentage de couverture n’est annoncé avant cette classification.

## Décisions techniques à appliquer ou à prouver

### Choix des langages

Conserver TypeScript strict pour les sources applicatives, React/MUI pour les écrans et le relais Node typé. L’interface manipule des événements, des objets JS, le DOM et des commandes du moteur déjà compilé en WebAssembly. Ajouter Rust à ce parcours demanderait une deuxième chaîne de compilation, des conversions de données et de nouvelles preuves de compatibilité. Aucun profil de cette session ne chiffre un bénéfice qui justifie ces coûts. Conserver le C++ et le format des échanges.

Un éventuel essai Rust relèverait d’une décision séparée après profilage d’un calcul pur coûteux. Comparer à l’implémentation TS optimisée sur le même appareil et les mêmes entrées, en incluant échanges JS/WASM, démarrage, mémoire, taille du paquet, latence p95 et égalité des sorties. Écarter l’essai si le gain de bout en bout ne rembourse pas le développement et la maintenance.

### Sources et distribution

**React + TypeScript strict + MUI est l’architecture cible des écrans.** Les menus, panneaux, dialogues et vues d’inventaire deviennent des compositions `.tsx` fondées sur la bibliothèque commune. Les modules métier, la distribution ESM et les frontières du moteur sont typés avec le format adapté à leur environnement. Le canvas et la boucle de rendu gardent leur cycle de vie piloté par le moteur.

Le dépôt n’a pas actuellement de `tsconfig` applicatif ni de dépendance TypeScript racine. Le navigateur importe les `.mjs` de `web/` ; `scripts/build-site.mjs` copie l’arbre public, réécrit les imports, calcule la CSP et les empreintes du service worker. Le serveur de développement sert les mêmes chemins. `npm test` utilise `node --test tests/*.test.mjs` et la CI utilise Node 22. Ces contraintes font partie de la migration.

Le choix de départ à éprouver en P02 est une source ESM `.mts` produisant un `.mjs` à la même URL publique. Réserver `.tsx` aux sources React JSX. Préférer des sources navigateur dans une arborescence dédiée, par exemple `src/browser/`, avec une correspondance explicite vers `web/`, plutôt que publier les sources typées à côté du jeu. P02 fixe les chemins définitifs dans une décision d’architecture après le pilote.

Comparer les alternatives sur le pilote : compilation préalable avec TypeScript ou transpilation esbuild existante accompagnée d’un vrai contrôle `tsc --noEmit`. esbuild seul n’est pas un contrôle de types. Les imports ESM, `import.meta.url`, les ressources relatives, le code injecté via `function.toString()`, les imports dynamiques et les workers doivent conserver leur fonctionnement. Le build, le serveur local et les tests doivent consommer le même code émis.

Séparer les configurations navigateur DOM, workers, Node et React afin de ne pas rendre accessibles des API absentes de l’environnement réel. Ne pas ajouter `"type": "module"` globalement sans examiner tous ses consommateurs. Fixer les versions du compilateur et des types avec le lockfile, sans mettre à jour les bibliothèques de jeu dans le même lot.

En début de migration, autoriser l’interopération JS/TS avec une liste explicite des modules contrôlés et des déclarations précises aux frontières. Augmenter cette liste à chaque lot. Un module importé peut être inclus par le compilateur malgré une exclusion : mesurer le graphe réel des fichiers contrôlés. Les projets du jeu héritent de `tsconfig.strict.json` dès leur création et le relais reprend `strict: true` dans son propre dépôt. Le pipeline bloquant doit vérifier les types des sources effectivement utilisées par le build.

### Arborescence du frontend React

Reprendre la structure de `goonk-country/src` et ajouter `src/pages/` pour l’assemblage des écrans. Le frontend suit le modèle de composants de présentation (dumb) et de conteneurs (smart).

| Dossier | Responsabilité |
| --- | --- |
| `src/components/` | Composants de présentation (dumb), dont les composants MUI du jeu. Ils reçoivent les données et les actions par props et peuvent gérer un état local d’affichage |
| `src/containers/` | Conteneurs (smart) qui portent la logique applicative de l’interface, lisent l’état via les hooks et adaptateurs, déclenchent les actions et transmettent les props aux composants |
| `src/pages/` | Pages qui définissent la disposition de l’écran et assemblent les conteneurs et composants nécessaires. La logique applicative est déléguée aux conteneurs |
| `src/hooks/` | Hooks React réutilisables, dont les abonnements typés à l’état du moteur |
| `src/i18n/` | Clés, ressources FR/EN et résolution des libellés de l’interface |
| `src/providers/` | Points de composition des contextes partagés, dont le thème MUI et les services de l’interface |
| `src/utils/` | Fonctions utilitaires pures et partagées de l’interface, par exemple la conversion d’unités CSS |

Dans `src/containers/`, le nom du composant de logique se termine par `Container`. Le dossier et le fichier reprennent ce nom, par exemple `RecruitmentContainer/RecruitmentContainer.tsx`.

Grouper les composants et les conteneurs par parcours quand leur nombre le justifie. Chaque dossier de composant porte son nom et contient le `.tsx`, la feuille CSS spécifique importée par le composant, les stories `.stories.tsx` et les tests associés. Appliquer BEM aux classes CSS créées ou renommées pendant la migration. Par exemple, `recruitment-card` est le bloc, `recruitment-card__portrait` un élément et `recruitment-card__portrait--selected` sa variante. Les variantes des stories portent des noms explicites. Storybook découvre les stories de `components` et `containers`. Les tokens, les styles transversaux et la configuration Storybook restent partagés.

Introduire les dossiers avec leurs premiers modules utiles. `src/ui` fournit actuellement l’implémentation MUI et ses adaptateurs JS. P05 répartit cette implémentation dans la structure cible en préservant les points d’entrée de production, puis vérifie la découverte des stories et le chargement du CSS dans le jeu et dans Storybook. P06 assemble les écrans dans `pages`, place leur logique applicative dans `containers`, extrait les hooks réutilisables et rattache les libellés à `i18n`. Le moteur reste propriétaire des règles et de l’état du jeu.

P05 supprime le dossier source `src/ui` une fois tous ses modules déplacés. Recenser d’abord les consommateurs, dont le build et le serveur local, le hook MUI, les audits, les prototypes, Storybook et les seuils de lint. Répartir les primitives et compositions sous `components` et le thème partagé sous `providers`. Déterminer le nouvel emplacement des points d’entrée d’adaptation lors du déplacement. Préserver les URL publiques générées sous `web/ui`. Garder la provenance des preuves natives qui enregistrent les anciennes sources et leurs empreintes, puis revalider les preuves actives concernées.

### Types utiles

- Définir les contrats à partir de `MobileBridge.cpp`, des payloads observés et des consommateurs ; distinguer un champ absent d’un champ valant zéro ou `false`.
- Distinguer les identifiants de type de héros, d’objet héros, de créature, de pile, de ville et les indices d’emplacements. Préserver les valeurs et conversions natives à l’exécution.
- Décrire les états d’écrans par unions discriminées et le cycle de transition, avec leurs payloads ; ne pas imposer une interface universelle dont tous les champs seraient obligatoires.
- Décrire les commandes `_vcmiMobileCommand`, leurs paramètres et les événements `CustomEvent`. Les codes numériques et leur ordre ne changent pas pendant le typage.
- Typer `Module`, FS, mémoire Emscripten, pointeurs, wrappers, canvas, géométrie logique et densité de pixels sans mélanger leurs unités.
- Traiter le JSON, stockage, messages réseau et événements externes comme des valeurs à vérifier. Les types s’effacent à l’exécution ; un cast ne valide aucune donnée.
- Préserver les erreurs, valeurs par défaut et mécanismes de récupération existants. Toute validation supplémentaire qui refuse des données auparavant admises exige un lot fonctionnel distinct et ses tests de compatibilité.
- Interdire `any` explicite et implicite, `as Type`, `<Type>valeur`, `as const` et l’assertion non nulle `!`. Préférer un contrat exact, un type affiné après validation, une annotation vérifiée ou `satisfies`. À P02, ajouter les règles ESLint avec analyse des types qui empêchent la propagation d’une valeur `any` fournie par une bibliothèque.

### Contrôles et preuves

Le hook actuel reconnaît notamment `web/*.mjs` et certains chemins précis de sources UI. P02 et P05 doivent adapter ses motifs aux `.mts`/`.tsx` et aux nouveaux chemins, avec des cas qui prouvent que les violations restent détectées. Renommer un fichier ne doit pas permettre de contourner MUI, les contrôles d’actions natives ou les règles CSS.

Plusieurs tests et preuves ERA fixent les chemins ou SHA-256 des sources, notamment `scripts/era-bridge/gameplay/map-town-banners-native-validation.json`. Inventorier ces liaisons avant de déplacer un fichier. Ne pas remplacer des empreintes pour faire passer les tests sans examen de la preuve : conserver la provenance historique, identifier les contrôles rendus caducs, effectuer les revalidations nécessaires et enregistrer les résultats réellement obtenus. Un contrôle visuel ne remplace pas une preuve native.

## Phases et livrables

### P01 Établir le socle qualité et la référence complète avant migration

Livrables : registre des sources actives et exclusions motivées, matrice des dépendances, référence reproductible et socle compatible avec goonk-country. Réaliser les lots P01-01 à P01-06 décrits dans [quality-gates.md](quality-gates.md) : outillage, couverture 100 %, références visuelles, règles ESLint/DOM et CI. Installer Vitest et Storybook pour caractériser le JS actuel, avant toute conversion applicative. Conserver les assertions des runners existants et mesurer la couverture réellement obtenue. Inventorier les générateurs, sorties suivies ou ignorées, consommateurs d’extensions, builds, imports, commandes Node, hooks et preuves figées. Ajouter les empreintes moteur et données publiques utilisées par les contrôles.

Exécuter les contrôles disponibles sur le checkout de départ et noter chaque échec préexistant ou prérequis manquant. Établir les captures du comportement courant ; la référence visuelle générale imposée par `AGENTS.md` au commit `7e7633ea31754d40959fa16eceb2ac69b747164f` reste applicable. Un test ancien réussi ne sert pas de référence courante par simple copie.

Sortie : chaque zone a un responsable, un risque, des dépendances et un parcours de contrôle ; G0 à G5 sont toutes validées, avec les quatre métriques de couverture à 100 % sur les périmètres actifs et les comparaisons visuelles bloquantes. Les écarts préexistants sont documentés et résolus lorsque nécessaires à ces portes. Si une porte manque, P02 reste bloquée et la prochaine tâche vise sa résolution.

Pour chaque reprise après ajout de fonctionnalités, appliquer le [contrôle de périmètre](g0-scope-registry.md#ajouts-du-19-décembre-2026). P01-09 vérifie que la sélection mesurée et le rapport par zone suivent les nouvelles sources. P01-03 et P01-05 rattachent les nouveaux états ci-dessous aux comparaisons et aux contrôles de démontage. G5 utilise le dernier déploiement Pages réussi comme référence dynamique. Le commit historique de la refonte MUI reste réservé à cette revue.

### P02 Installer l’outillage et prouver un pilote

Sous-lots conseillés : P02-01 décision et configurations ; P02-02 émission, serveur et contrôle des sources ; P02-03 pilote avec tests et construction publiée. Choisir une petite fonction pure avec des consommateurs identifiés, par exemple la géométrie de `web/native-dialog.mjs`, après vérification de ses dépendances et preuves.

Ajouter les dépendances de développement, des configurations séparées et les commandes documentées de contrôle/compilation. Adapter le pipeline d’émission et l’ordre des tâches. Le jeu reste lançable depuis le serveur de développement et le build de publication ; aucun `.mts` ou `.tsx` ne doit être demandé au navigateur. Documenter la règle de suivi Git des `.mjs` émis et vérifier leur déterminisme.

Adapter les recherches, collecteurs de tests, le hook UI et le versionnement si nécessaire, sans désactiver les anciens contrôles. Éprouver le type checker avec un exemple négatif contrôlé et retirer la faute avant commit. Prévoir un contrôle CI qui échoue sur une vraie erreur de type et qui vérifie la fraîcheur des sorties générées.

Sortie : pilote strict sans échappatoire, URL publique inchangée, tests de consommation réussis, build vérifié et pipeline Pages réussi. P02 constitue le premier jalon permettant une estimation crédible de la suite.

### P03 Typer les frontières du moteur et les échanges

Priorité depuis l’audit du 24 décembre 2026 : suivre l’[ordre des travaux approuvé](../../MIGRATION_TYPESCRIPT.md#ordre-des-travaux-après-laudit-du-24-décembre-2026), avec Zod pour vérifier les données reçues.

Créer les modèles partagés des identifiants, ressources, créatures, armées, héros, états et commandes. Documenter les événements UI/moteur et le cycle des fenêtres. Couvrir les distinctions type de héros/objet héros et nombre/index qui ont des conséquences de jeu.

Recenser les fonctions natives utilisées, leurs signatures et les données de FS sans réécrire le moteur C++. Contrôler les définitions sur des payloads publics anonymisés ou des fixtures construites. Écrire des tests de types pertinents pour les commandes incorrectes, ainsi que des tests d’exécution des adaptateurs conservés.

Sortie : les frontières critiques ont des contrats précis, les appels invalides sont détectés et les appels réels restent identiques. Une modification native éventuelle suit les instructions moteur et sa compilation propre.

### P04 Migrer fonctions pures et modèles métier

Migrer de petites grappes de dépendances : géométrie, ressources, quantités, prix, comparaisons d’armées, règles de sélection et formatage. Examiner les familles à partir du graphe plutôt que d’une liste arbitraire de noms. Les catalogues générés passent par leur générateur et un contrat de données.

Sortie par lot : mêmes entrées/sorties, mêmes arrondis, limites, ordre de tri et valeurs par défaut ; couverture des cas limites utiles ; aucune réécriture de règles de jeu sous prétexte de rendre un type plus simple.

### P05 Migrer la bibliothèque UI vers React TypeScript

Typer thème, composants React, fabriques MUI, contrats d’adaptateurs, références DOM et événements. Préserver le rôle des canvas et des contrôles natifs. Distinguer les propriétés React des mutations natives de `disabled`, `checked`, `value`, `min`, `max`.

Migrer les sources du runtime et reconstruire ses bundles ; ne pas éditer directement les bundles générés. Vérifier les hooks sur les nouveaux chemins et conserver la détection des anciens modules encore en JS.

Sortie : catalogue et compositions valides, interactions de vrais composants MUI, comparaisons FR/EN et portrait/paysage, mêmes surfaces de personnages, hook actif sur les nouveaux chemins. Le dossier `src/ui` est supprimé et aucun import actif ne le cible.

### P06 Migrer les écrans vers React TypeScript par parcours

Découper chaque écran en composants `.tsx` pilotés par des données et commandes typées. React gère ses nœuds, le moteur conserve ses propres surfaces et contrôles natifs. Vérifier le contrat d’abonnement à l’état du moteur sur le pilote UI, avec des instantanés stables et un désabonnement testable. `useSyncExternalStore` est le candidat pour ces abonnements. Les commandes de jeu restent déclenchées par les gestionnaires d’interaction.

Ordre proposé, à ajuster aux dépendances de P01 :

| Sous-lot | Parcours | Contrôles spécifiques |
| --- | --- | --- |
| P06-01 | Ville, bâtiments, recrutement, taverne, banque et machines | Stocks hebdomadaires, rangs III/IV, portraits HD, emprunt et remboursement, flottes et solde après acquittement |
| P06-02 | Héros, commandant, inventaire et échanges | Transfert de piles, lecture seule, annulation et retour d’artefact, fermeture du sac, focus après rotation, onglets et commandes |
| P06-03 | Créatures, armées, améliorations et Fortin | Quantités, coût unitaire et total, validation et annulation, onglets avec ou sans expérience, équipement, rangs, bonus en FR/EN et animations |
| P06-04 | Carte, mouvement, services et dialogues | Gestes, calendrier en paysage bas, entrepôts, mines, espionnage, formation, butin, primes, compagnon et reprise de partie |
| P06-05 | Combat, sorts et résultats | Tour, ciblage, dégâts, renforts visibles, machines de guerre, ouverture fluide et rotation, caméra verticale, retour de combat |
| P06-06 | Menu, préparation, campagnes et options WoG | Règles montées selon le catalogue du moteur, identité et focus conservés, acquittements successifs, formulaires sans double envoi, lancement et reprise |

Le [relais du 19 décembre](lots/SESSION-2026-12-19-coordination.md#parcours-à-rejouer) donne les tests de départ par parcours. En P03, relever pour chacun les commandes, les valeurs avant action et l’événement qui confirme l’état final. Une fermeture de dialogue ne garantit pas que le solde, le recrutement ou la sauvegarde ont déjà changé. Vérifier les cas d’annulation et les réponses tardives sans délai artificiel.

Chaque ligne est encore divisible. Inclure les états vide, chargé, désactivé, erreur et attente native pertinents. Une fixture UI seule ne prouve pas l’exécution correcte dans le moteur.

Sortie : parcours réel avant/après, captures comparables, commandes identiques et résultats documentés pour chaque sous-lot.

### P07 Migrer démarrage et fonctions persistantes

Traiter en lots distincts : démarrage/chargeur et politique de scripts ; service worker/cache et installation hors ligne ; FS/OPFS et sauvegardes ; réseau/multijoueur et notifications ; workers et messages intercontextes. Maintenir les chemins `new URL`, URL versionnées, CSP, MIME et en-têtes COOP/COEP nécessaires au moteur.

Utiliser des sauvegardes synthétiques ou fixtures publiques compatibles, jamais la sauvegarde personnelle du propriétaire. Vérifier le chargement d’une sauvegarde précédente, l’aller-retour sauvegarde/rechargement, la récupération après interruption, une mise à jour depuis la version précédente et le lancement hors ligne si ces parcours sont disponibles. Garder les schémas de stockage et formats natifs inchangés.

Sortie : compatibilité documentée, aucune purge destructive de stockage, pas de nouveau problème de cache ou de doublon d’instance du moteur. Les scénarios réseau sont rejoués avec des environnements de test adaptés.

Conserver en particulier le démarrage via l’entrée publique et son service worker, les choix du lobby mobile, la reprise WebKit après rotation et la restauration des options WoG. Rejouer les huit scénarios classiques sur le paquet utilisé pour la qualification.

### P08 Migrer construction, générateurs et audits actifs

Commencer par les utilitaires sans effet externe, puis empaquetage/versionnement, préparation des données, génération d’assets et scripts ERA actifs. Exécuter les scripts dangereux ou coûteux uniquement avec des entrées publiques et sorties temporaires maîtrisées. Ne pas relancer une génération graphique payante pour vérifier un simple typage.

Conserver le format des sorties JSON, binaires, archives et cartes. Pour une génération déterministe, comparer les sorties ; pour une sortie non déterministe, expliquer les différences attendues et vérifier le contrat. Les scripts historiques nécessaires aux preuves restent consultables ; une exemption signifie « préservé », pas « migré ».

Sortie : commandes de construction compatibles ou adaptateurs documentés, sorties inchangées hors métadonnées justifiées, preuves revalidées à leur niveau réel.

Séparer les ressources des mods, la vérification des entrées web et l’empaquetage natif. Caractériser les erreurs d’entrée et les empreintes des fichiers avec des fixtures temporaires. Ne pas écraser l’archive moteur lors des tests.

### P09 Migrer les tests et outils de navigateur

Les tests et baselines complets existent dès P01 avant migration ; leur portage typé accompagne ensuite les phases précédentes. P09 ferme les outils restants sans différer la création des tests nécessaires à la couverture initiale. Adapter les collecteurs Node et Playwright pour qu’ils exécutent bien les tests migrés, et vérifier les comptes de découverte afin de détecter les tests oubliés. Séparer assertions d’exécution et tests de types ; conserver les cas historiques et résultats de référence.

Respecter `work/browser-tests/AGENTS.md` et `silenceTestAudio(page)` avant navigation. Ne pas compter une capture de fixture comme un parcours natif, ni WebKit automatisé comme un test sur un vrai iPhone. Les tests dont les dépendances originales sont absentes restent signalés comme non exécutés.

Sortie : aucune disparition silencieuse de test actif, runner reproductible, typage utile des fixtures et outils ; prototypes archivés explicitement classés.

### Backend B00 à B06

Appliquer le [plan DDD ciblé](backend-assessment.md) au dépôt du service : caractérisation à 100 %, politiques métier, cas d’usage et ports, transports, stockage/supervision, typage puis intégration et publication du service. Les validations des deux dépôts sont reliées au même point d’entrée avec leurs SHA distincts. Aucune conversion frontend réussie ne valide implicitement le backend.

### P10 Fermer la migration et valider l’ensemble

Réconcilier tous les fichiers actifs et nouveaux fichiers avec le registre, vérifier les exceptions et réduire les contournements locaux. Les vérifications strictes deviennent obligatoires dans la CI ; elles ne peuvent pas être ignorées lors d’une publication. Vérifier les instructions et le suivi après les derniers déplacements de sources.

Rejouer les parcours finaux, les builds, la vérification publique et le déploiement. Maintenir les quatre métriques à 100 %, le lint bloquant, les tests de démontage, Storybook et les comparaisons visuelles après chaque lot, ainsi que les tests DDD et contrats du backend. Mesurer les temps de build, le poids du JS public et les temps de démarrage sur le même environnement que la référence. Définir les budgets en P01 ; ne pas inventer après coup un seuil pour accepter une régression.

Sortie finale : chaque source active a une source typée et un contrôle strict ou une exclusion motivée approuvée ; toutes les exceptions sont visibles ; JS émis et génération reproductibles ; couverture des risques documentée ; aucun échec nouveau non résolu ; publication Pages confirmée.

## Taille des lots et intégration

Viser un lot fonctionnel restreint, souvent deux à huit sources, avec ses consommateurs et tests ; diminuer encore pour le stockage et le bridge. Si les changements touchent trop de domaines pour être expliqués et vérifiés ensemble, diviser le lot avant d’éditer.

Un seul rédacteur de code par lot. Les assistants peuvent se relayer sans réévaluer les décisions déjà prouvées. Une revue par un autre assistant est utile sur les frontières natives et la publication, mais ne remplace aucune validation. Suivre la [coordination séquentielle des lots](coordination.md) et transmettre le diff avant de changer de rédacteur.

Avant chaque lot, vérifier la branche et le travail d’autrui. Réutiliser le checkout courant adapté. Après les contrôles : mettre à jour la fiche et le point d’entrée, committer uniquement les fichiers du lot, pousser vers `origin/main`, puis vérifier le workflow du SHA poussé. Ne pas publier un lot incomplet pour faciliter un relais. Une interruption conserve un état explicite, un diff et les prochaines actions ; elle n’autorise pas un commit de code cassé.

## Matrice de validation

| Changement | Contrôles exigés |
| --- | --- |
| Plan et pointeurs seuls | Liens locaux, cohérence des phases et inventaire, présence des quatre points d’entrée, diff, hook UI indexé ; contrôle du workflow déclenché |
| Source typée ou configuration TS | Contrôle de types du périmètre et dépendants, émission, tests ciblés et suite Node avant publication |
| Source UI | Contrôles précédents, vrai MUI et interactions, FR/EN, Chromium/WebKit, portrait/paysage/petites hauteurs, avant/après avec mêmes données |
| Commandes moteur ou état natif | Tests de contrats et parcours avec vrai moteur, même artefact WASM ; compilation native si C++ modifié |
| Sauvegarde, OPFS, cache ou workers | Ancien format, aller-retour, interruptions, mise à jour, isolation et hors ligne selon le périmètre |
| Générateur ou build | Reproduction contrôlée des sorties, vérification des imports, chemins, CSP, cache et contenu public |
| Publication | Build propre, vérification du site, SHA Git du push, workflow terminé avec conclusion `success` |

Commandes déjà présentes dans le dépôt :

```sh
npm test
npm run prepare:web
npm run build:web
npm run verify:web
node scripts/install-ui-hook.mjs
node scripts/check-ui-components.mjs --staged
graphify update .
```

Exécuter la préparation avant la construction, puis la vérification. Pour l’UI, appliquer les comparaisons de `docs/ui-components.md` et de `AGENTS.md`. Une modification moteur relève d’un autre chantier soumis à `work/vcmi-wasm/AGENTS.md` et aux scripts natifs de la racine, sans Docker.

Les commandes `npm --prefix tests/quality run <nom>` disponibles incluent `lint`, `check:dom`, `coverage`, `coverage:inventory`, `test:storybook`, `build-storybook` et `visual:storybook`. Distinguer les rapports d’inventaire du contrôle bloquant. Les commandes applicatives de typage et d’émission restent à définir en P02. Consigner ce qui a réellement été exécuté et tout prérequis manquant.

## Régressions, retour arrière et achèvement

À l’apparition d’un écart, identifier le premier lot et comparer à sa base sur les mêmes données. Ne pas enchaîner des conversions pour masquer l’écart. Corriger le lot ou préparer un retour arrière portant sur ses sources, sorties générées et configuration ensemble.

Un retour arrière public passe par un commit de revert examiné et les mêmes contrôles utiles, puis un push et la vérification Pages. Respecter les travaux intervenus depuis ; ne pas réinitialiser de force `main`, ni effacer les données du joueur pour faire repartir le jeu. Si un revert menace des modifications d’autrui ou des données, documenter la dépendance et faire coordonner l’action avant de l’exécuter.

Un lot est terminé quand ses sources et consommateurs sont pris en charge, ses contrôles pertinents ont réussi pour sa révision, ses exceptions sont expliquées et sa publication exigée est confirmée. Un type checker vert, un renommage ou un test unique ne suffit pas. Le registre conserve aussi les contrôles non exécutés et les risques restants.

## Estimation et ordre de priorité

Les estimations conversationnelles de quelques jours étaient indicatives, sans mesure du pilote. Le volume brut comprend de nombreux outils et preuves ; le typage des frontières et la revalidation peuvent dominer le coût. Réestimer après P01 et P02 à partir du débit de lots validés, de la taille des dépendances et du temps réel des parcours natifs.

Chercher d’abord le gain de fiabilité sur le bridge, les données métier et les écrans actifs. Le chantier couvre ensuite tous les outils actifs, avec une disposition finale explicite pour les archives et tiers. La contrainte de non-régression prime sur un délai ou un pourcentage affiché.

## Références techniques

Ces liens appuient les mécanismes généraux ; les choix du projet restent ceux éprouvés par P02.

- [Migration JS vers TypeScript](https://www.typescriptlang.org/docs/handbook/migrating-from-javascript.html) : adoption progressive et coexistence des sources.
- [Résolution des modules TypeScript](https://www.typescriptlang.org/docs/handbook/modules/reference.html) : extensions, ESM et émission.
- [Instructions AGENTS pour Codex](https://developers.openai.com/codex/guides/agents-md/) : lecture des instructions du dépôt.
- [Mémoire de projet Claude Code](https://code.claude.com/docs/en/memory) : `CLAUDE.md` et imports de fichiers.
- [Contexte Gemini CLI](https://geminicli.com/docs/cli/gemini-md/) et [imports](https://geminicli.com/docs/reference/memport/) : `GEMINI.md` et contenu partagé.
- [Règles de projet Cursor](https://cursor.com/docs/context/rules) : point de configuration `.cursor/rules/` ; vérifier son chargement dans la version installée.

Les pointeurs ont été préparés pour les agents disposant du dépôt ; le chargement effectif dans Claude Code, Gemini CLI et Cursor doit être confirmé dans chaque outil lors de sa première reprise. Les chats web sans accès aux fichiers utilisent la phrase commune et les fichiers fournis à jour.

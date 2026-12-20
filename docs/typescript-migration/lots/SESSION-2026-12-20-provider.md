# Qualification continue : périmètre et transport fournisseur

Base `4f9905bb6b13eb0373513a4b8813dd3b221ff004`, branche générique de contrôle non déployable. Aucune conversion applicative. Aucun appel de génération DeepSeek.

- Le run 50644094942 a validé le contrôle générique et le harness. Son job diagnostic élargi reste la mesure de référence pour les 63 modules ; ne pas relancer tant que sélection identique. Ce commit n'ajoute pas de nouveau module JS.
- G0 : 584 entrées overlay, trois tests manuels à qualifier maintenant explicitement conservés, trois contrôles sélectionnés revue terminée. Garde pure : aucun absent/invalide, aucune sélection obsolète, 63 actifs à sélectionner, 7 contrôles séparés. G0/G1 pas encore closes (preuves d'exécution et couverture manquantes).
- H05 préparation : protocole DeepSeek, transport HTTPS à origine fixe, validation usage/réponses/write-set et plan canary. 35 tests génériques synthétiques (22 antérieurs, 13 nouveaux), sans clé/inférence. Le dispatch POST est volontairement bloqué sans plafond fournisseur et autorité durable vérifiés.
- Connexion effective : job indépendant GET /models uniquement, secret injecté dans le seul processus de lecture, ni code généré exécuté ni requête de completion. Six tests synthétiques du lecteur réussis localement. Le job ne prouve pas une génération ni un plafond de facturation.
- Tarifs officiels consultés 20/12 : Flash peak 0,006/0,30/1,20 USD par million de tokens cache hit/miss/sortie, modèle deepseek-flash (1214). Réservation nominale conservative canary ~0,3147264 USD avec 1 Mi-token d'entrée et 128 sortie, au-dessus du plafond pilote proposé de 0,25. Ne pas confondre réservation, estimation et facture.
- Pnpm : ancienne passe 50641933601 annulée car remplacée (paquet déjà en échec, quality vert) ; nouvelle passe 50644025422 est lancée, sans publication. Main 50638115226 est vert, publication réussie.
- Références : https://api-docs.deepseek.com/api/list-models/ ; https://api-docs.deepseek.com/api/create-chat-completion/ ; https://api-docs.deepseek.com/quick_start/pricing/ ; https://api-docs.deepseek.com/quick_start/token_usage/.

## Détail G0
# G0 final classification candidate — 20 December 2026

Base: `4f9905bb6b13eb0373513a4b8813dd3b221ff004`, G0 artefact of run 50644094942. Compare API shows no changes in these seven source/test blobs or the source/test import evidence since `037c622fbad93f1afdfb3d80423cb7cccf174805`. Local bytes of all 14 relevant source/test paths were Git-blob SHA matched against the exact earlier tree `a7b9e3f91af3ea1d53aa95c82f9193caed4e81e7`. Graphify queried before source search.

## Explicit scope resolution

- Three absent entries and their one historically labelled, since-modified runner are designated **active_test, manual qualification candidate**. This is a conservative scope decision, not an assertion of current invocation or a successful test. All four must retain their assertions and receive documented invocation/current execution proof on a remote runner, or an explicit reviewed decision to archive them. No production behavior or fixtures changed.
- Three historically labelled selected tools are reclassified active_tool/control Vitest, due to verified direct imports in active modules and direct Vitest test imports. Already selected. No threshold or test change.
- Pure reconciliation using exact remote tree plus 3 newly added generic test paths, unchanged historical CSV and selected list: `invalidCurrent=0`, `absentRegistry=0`, `staleRegistry=0`, `staleSelection=0`, `selectedForReview=0`, `missingSelection=63`, `otherProof=7`, `supplementalSelection=3`, `coverageReportChecked=false`, `ok=false`. This is a candidate, not latest GitHub validation or full gate closure. No coverage report was injected. Manual qualifications above still pending.
- 584 overlay records in candidate JSON, only 7 additions relative to latest staged overlay; no source or GitHub writes by this agent.

## Expanded G1

63 currently identified active non-selected files: 4 application sources, 59 tools (54 root/scripts/quality, 5 browser tools). This number is a selection mismatch, **not** a count of uncovered files. The ongoing remote expanded measurement is run 50644094942, job `coverage_diagnostic` (`156271327623`). Wait for actual report. Do not select or claim covered a module based solely on a successful test case or static dependency. Original selection's per-file 100% gates remain unchanged.

Suggested ordering after report: (1) reconcile measured, fully covered modules without LLM; (2) deterministic missing branches first on pure generic lint/visual helpers and scope/packaging verification; (3) characterize CLI/config tools with isolated fixtures + explicit actual invocation/coverage, not mocks that manufacture success; (4) browser/application work separately, no automated behavior rewrite. Group by disjoint writes/test files, do not send full repo to model. No paid calls for inventory or classification.

## Résultats distants et rapprochement suivant

- Run 50645757800 réussi : G0 0 entrée absente/invalide, 0 sélection à revoir, 63 actifs à sélectionner, 7 contrôles séparés; gate toujours rouge. 41 tests Python (35 protocole/harness + 6 métadonnées) synthétiques attendus sur le job harness. Job provider_metadata vert : GET /models authentifié, deepseek-flash, contexte 1048576, sortie 393216, efforts low/high/max, aucune completion demandée. Pas de clé ni de contenu envoyé dans les preuves.
- Run 50644094942 : 9/63 actifs non sélectionnés établis à 100 % sur les quatre métriques, 53 incomplets (dont 4 mesures vides), 1 non mesuré. Les 9 modules sont ajoutés à la sélection stricte (256 -> 265), à requalifier au nouveau SHA. Aucun rétrécissement du périmètre ni réduction des seuils. Les 4 nouveaux outils JS d'import entrent également dans le registre; les 5 nouveaux tests Vitest sont explicitement classés. Diagnostic élargi à relancer, avec coverage-final et lcov pour les prochains lots ciblés.
- Validateur AST : analyse de sortie sans exécution, séparation type/runtime, refus chemins/chargeurs, validation write-set/baseline. Huit tests Node synthétiques verts sur candidat, convertis en suites Vitest isolées ici; preuve distante requise. Le contrôle n'est pas un sandbox.
- Trois petits lots génériques G1 (9 nouveaux tests) préparés pour matrix-report, changements visuels et queue-store. Ne pas sélectionner ces fichiers sans résultats.
- G2 : 4680 captures candidates et 0 écart dans 26 suites matricielles (main 50638115226), preuve rapprochée par état, dimensions et SHA. 53/58 entrées ont au moins un lien CI; toutes les 185 variantes ne sont pas prouvées. G4 : 93 diagnostics résiduels, 22 fichiers/24 couples, cliquet inchangé. Voir la fiche et les deux registres dédiés.
- Transport POST reste volontairement fermé : obtenir plafond de facturation justifié sur les requêtes refusées et budget durable entre runners, puis canary isolé. Connexion GET réussie ne valide pas une génération. Aucune dépense de génération pendant cette session.

## Qualification suivante des tests génériques

- CI 50646323377 entièrement verte (control, harness, Graphify, diagnostic). 265/265 modules sélectionnés à 100 % sur quatre métriques ; deux nouveaux modules intégralement mesurés ajoutés à la sélection (267), sans retirer aucun module ni modifier les seuils. 56 non sélectionnés à qualifier ensuite. G0 toujours faux. Voir `G1-evidence-50646323377.json`.
- Trois nouveaux tests distincts (40 cas au total) : G1-L1 et L2 règles ESLint, G1-L3a parseur CSS générique. Syntaxe et formatage validés ; quatre cas CSS passent dans un smoke isolé, preuve distante requise pour tous et couverture à remesurer. Aucun changement de source applicative. Le lot CLI verify-web-inputs a été arrêté car son contrôle exige l’archive de production avec digest exact : ne pas fabriquer de preuve ni contourner le contrôle.
- Branche budget séparée `quality/harness-budget-20261220`, SHA `fd098ecf9a92e4ff84ee8d67dc277badd8ecdc25`, run 50647360230 : 76 tests Python passés (4,397 s). Persistance locale et contrat de readiness, non garantie de plafond fournisseur ni d’autorité partagée. POST toujours interdit. Aucune génération payante.

## Qualification suivante des outils génériques

- CI 50648018054 verte, SHA e396cc7a et preuve détaillée G1. 267 sélectionnés à 100 % ; no-fixed-test-wait entièrement mesuré ajouté à la sélection (268) ; 55 autres non sélectionnés, pas d’exclusion.
- 67 cas nouveaux préqualifiés en petites suites isolées : import guard 10, queue/verifier 9, règles de visibilité 38, CSS/dépendances 10. Candidat test-only, aucun comportement applicatif modifié, aucun seuil baissé. Cinq alternatives structurelles CSS nécessitent revue avant de pouvoir établir une preuve ; pas de couverture artificielle.
- Budget partagé : branche séparée, test réel à deux runners en cours sur des données exclusivement fictives ; pas de POST DeepSeek. Pnpm 5/6 suites réussies au point de contrôle.

## Qualification globale des scripts CLI réels

- CI 50649800318 verte, 268 sélectionnés à 100 % et trois modules supplémentaires entièrement couverts. CI 50651809465 verte, deux vrais CLI mesurés à 100 % par fusion d’exécutions réelles. Candidat sélection 273 ; aucun module retiré, aucune baisse de seuil. Les quatre nouveaux outils de fusion sont inscrits au backlog G1, pas masqués.
- Le rapport d’origine est conservé. Extraction deux objets exacts, fusion child V8 liée aux hashes de sources et rapports, recomposition par replay et égalité stricte de tous les autres objets ; les compteurs négatifs hors sélection restent visibles, les sélectionnés doivent être non négatifs et satisfaire le gate par fichier. Portée G0/G1 pas encore close.
- Diagnostic isolé règles : 150 cas génériques locaux dans un seul worker sans compteurs négatifs ; chargement natif mixte ESLint/Vite reproduit 9 compteurs négatifs. Nouveau job indépendant sur Node 22, sans prétendre couvrir les règles avant résultat. Toute assertion de la suite globale reste en place.
- Pnpm : échec initial timeout WebKit, dépendances exactes identiques, probe isolé 50651164448 vert sans changer le test ; relance seulement job complet en échec (50644025422 tentative 2) en cours. Budget 50649351201 vert sur données fictives ; production non autorisée tant que stockage de confiance et borne fournisseur non établis.

## Qualification de partition indépendante des règles

- CI 50652712226 entièrement verte, 273 sélectionnés à 100 %, 54 actifs hors sélection, 4 modules de règles à 100 % isolés, cartes exactement égales au rapport mixte du même SHA. Contrat de recomposition avec SHA identiques, hashés et sources liées avant/après, conservation des deux rapports et contrôles stricts de tous les autres objets. Le job final obligatoire applique le même gate sur les 277 sélectionnés, sans seuil relâché. Le rapport amont n’est que diagnostique et contient encore les anomalies initiales.
- Pas de fusion main : qualification des consommateurs du rapport composité, pnpm et G0–G5 encore requise.

## Extension cumulative CLI

- CI 50655299023 verte, 277 modules sélectionnés vérifiés par rapport final composé, preuves indépendantes du même SHA. CLI 50655138935 vert, deux vrais CLI supplémentaires à intégrer, exception fonctions 0/0 exclusivement sur verify-coverage structurellement sans fonctions d’après AST. Corpus de 4 exacts, conservation de toutes preuves antérieures et non-cibles intactes, 15 tests d’intégration locaux en scratch, nouvelle requalification requise.
- Qualification pnpm non acquise : deuxième échec WebKit différent, A/B ciblé [50655894164](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50655894164) lancé sans modification des tests. Pas de modification main ni suppression de contrôle.


### Qualification indépendante du planificateur visuel générique
- Base exacte : `d7a1050dfcb0ceff0f6bb06c86be72777f74bdff`. Candidat test uniquement ; fixtures synthétiques, lint/Prettier local vert, 5 tests en 543 ms.
- Qualification distante isolée `quality/g1-visual-planner-20261221` à quatre seuils stricts ; pas de déploiement. Résultat à vérifier avant promotion.

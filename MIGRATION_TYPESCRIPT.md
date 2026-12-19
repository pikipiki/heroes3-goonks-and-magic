# Migration TypeScript et relais entre assistants

Ce fichier est le point d’entrée commun à lire à chaque nouvelle session et après toute reprise de contexte. Il porte l’état courant de la migration de Heroes Goonk. Les conversations et mémoires propres aux outils ne remplacent pas cet état versionné.

La cible de l’interface est **React avec TypeScript strict et MUI**. Les écrans, menus et dialogues passent progressivement à des composants `.tsx` réutilisables. Les règles de jeu, le pont natif, les workers et le rendu canvas restent derrière des contrats TypeScript. Le moteur WebAssembly demeure propriétaire de l’état du jeu et des animations. Le relais Node suit sa migration TypeScript et DDD.

Le [relais du prototype de fiche de troupe du 12 décembre](docs/typescript-migration/lots/SESSION-2026-12-12-prototype-troupes.md) documente la version locale avec onglets, expérience et radar Material UI « Les 5 forces » en portrait et paysage.

Le [relais des trois prototypes de fiche de troupe du 13 décembre](docs/typescript-migration/lots/SESSION-2026-12-13-trois-fiches-troupes.md) documente les parcours Portrait, Comparateur et Codex.

Le [relais de la fiche Material UI autonome](docs/typescript-migration/lots/SESSION-2026-12-13-fiche-mui-autonome.md) documente la démo visuelle et son lancement local.

Le [relais des onglets de la fiche créature](docs/typescript-migration/lots/SESSION-2026-12-15-onglets-fiche-creature.md) décrit le travail des 15 et 16 décembre ainsi que l’alignement du sac, la validation des déplacements d’artefacts et le suivi de GitHub Pages.

Le [relais du Fortin mobile](docs/typescript-migration/lots/SESSION-2026-12-16-fortin-mobile.md) suit l’intégration du Fortin au moteur, le rétablissement des 12 contrôles historiques et la stabilisation des scénarios navigateur qui conditionnent GitHub Pages.

Le [relais rotation iPhone et sac du héros](docs/typescript-migration/lots/SESSION-2026-12-16-rotation-sac.md) suit les correctifs iPhone, le sac, la fermeture de la salle de recrutement et la disposition du Fortin.

Le [relais de la référence fraîche du 16 décembre](docs/typescript-migration/lots/SESSION-2026-12-16-reference-fraiche.md) garde la référence en cache quand la nouvelle capture de la version déployée échoue.

Le [relais d’intégration des modifications locales du 16 décembre](docs/typescript-migration/lots/SESSION-2026-12-16-modifs-locales.md) regroupe le lobby sans masquage, la salle de recrutement, les contrôles du jeu packagé et l’arborescence React.

Le [relais des retours iPhone du 16 décembre](docs/typescript-migration/lots/SESSION-2026-12-16-bugs-iphone.md) suit les corrections de l’équipement, du sac, du commandant et de la salle de recrutement.

Le [relais du lag des batailles du 16 décembre](docs/typescript-migration/lots/SESSION-2026-12-16-lag-bataille.md) suit la compilation native du moteur sans Docker, les correctifs de fluidité en bataille et leur garde de performance.

Le [relais des retours iPhone du 17 décembre](docs/typescript-migration/lots/SESSION-2026-12-17-retours-iphone.md) suit les onglets et le bouton « i » de l’échange entre héros, la barre du héros sur la carte en paysage et l’info-bulle du radar de la guilde.

## État courant

Le [relais de la fiche des troupes sans expérience](docs/typescript-migration/lots/SESSION-2026-12-18-fiche-troupes-sans-experience.md) suit l’affichage selon l’option WoG et la vérification du Nosferatu. Les positions des lots TypeScript restent celles du tableau.

Le [relais des renforts WoG invisibles](docs/typescript-migration/lots/SESSION-2026-12-18-renforts-invisibles.md) suit le correctif d’apparition des unités invoquées. Les positions des lots TypeScript restent celles du tableau.

Le [lot des trois compétences WoG liées aux machines de guerre](docs/typescript-migration/lots/SESSION-2026-12-17-competences-machines-wog.md) suit le développement local de Balistique, Artillerie et Premiers secours, les tests natifs et les vérifications navigateur. Les positions des lots TypeScript restent celles du tableau.

Le [lot Compagnon WoG](docs/typescript-migration/lots/SESSION-2026-12-17-compagnon-wog.md) suit l’accès et la validation du parcours en partie classique.

| Champ | Valeur |
| --- | --- |
| Mise à jour | 2026-12-17. Run Pages 49955996824 : aide de bataille rétablie après rotation (taille de la racine oubliée au redimensionnement), reprise WebKit tolérée quand le jeu a enregistré l’échec du stockage, garde de fluidité ralentie ×2 sur le runner Linux. 2026-12-17. Début de bataille lissé : préchargement une image à la fois sous 4 ms, orientation affichée d’abord ; P30 Pro, pire image des 5 premières secondes 575 → 115 ms ; garde CI de l’ouverture. 2026-12-17. Calendrier de la carte dans les paysages très bas (716×223) sans chevauchement de la bordure, contrôle `map-rail-fit-e2e.mjs`. 2026-12-17. Retours iPhone : onglets MUI rouges et bouton « i » en haut à gauche de la carte dans l’échange, barre du héros pleine largeur en paysage, radar de la guilde sans info-bulle au toucher. 2026-12-17. Lag des batailles : moteur compilé en natif sur Mac avec emsdk 4.0.23 (`scripts/wasm-native/`), sans Docker ; images des créatures préchargées, atlas incrémental, rendu natif sauté en vue verticale ; garde `battle-performance-native-e2e.mjs` bloquante dans Pages. 2026-12-16. Run Pages des retours iPhone : empreintes ERA mises à jour, portraits de recrutement de 42 px au moins en 320 px, suites `commander-level` et `gameplay` déclarées. 2026-12-16. Retours iPhone : la barre de déplacement d’artefact se ferme après un échange, les noms du sac ne sont plus recouverts dans WebKit, « Arbre de spécialisation » et « Tout recruter » en rouge, y compris dans la salle de recrutement, cartes Adibou I/II sans chevauchement, « Scinder » entier en 932×430, taille d’écran réparée après un réveil en paysage. 2026-12-16. Modifications locales intégrées : lobby sans masquage `hidden`, salle de recrutement qui garde sa position à la rotation, contrôles du jeu packagé tous exécutés avant le bilan, arborescence React avec `src/pages` ; références de lint et de commentaires réduites. 2026-12-16. Test Adibou : l’artefact de départ aléatoire est rangé dans le sac pour garder une chance nulle. 2026-12-16. Échec de la nouvelle capture de la référence déployée : la comparaison garde la référence en cache au lieu d’interrompre la suite. 2026-12-10. Captures stables : anticrénelage et 32 pixels isolés tolérés par écran, `Visual-change: all` refusé, double capture « capture instable », lissage LCD coupé dans Chromium, relance unique d’un navigateur planté, catalogue de traduction servi à Vitest, `tests/quality/ci-linux.sh`. 2026-12-10. Branche `rangs-v2` : aperçu des rangs de la fiche créature et barème WoG des Goonk. Captures `hero-exchange-split` stabilisées sous Chromium : les deux dernières actions sont des clics, le survol tactile résiduel ne revient plus. Écran de démarrage capturé sans antialiasing LCD dans Chromium. Racines de l’application remises en haut avant chaque capture, contre le décalage intermittent de 28 px de `thieves-rankings` en WebKit. CI Pages : seuls les écrans qu’un diff peut atteindre sont recapturés, les autres reprennent les captures du dernier run vert ; repli sur la matrice complète si l’innocuité n’est pas prouvée, `GOONK_VISUAL_IMPACT=0` la force. File d’attente visuelle locale `tests/quality/visual-queue.mjs` : captures limitées aux écrans touchés, reprise sur disque. 2026-12-09. Références visuelles Pages = dernier déploiement vert, changements voulus déclarés par `Visual-change:`. Réplique locale de la CI `ci-local.mjs` ; reprise WebKit tolérée si stockage saturé. Référence Pages construite et réamorcée par `Visual-change: all`. CI allégée : captures du dernier run vert réutilisées, comparaisons sautées sans changement visuel. Marché sans chevauchement sur petits téléphones, épinglé dans les références Pages ; captures sans survol résiduel, délai Playwright de 15 s ; captures sans contour de focus ni ripple MUI, bruit de rendu de 8 niveaux toléré. 1 430 tests Vitest, 248 modules au seuil et 1 468 commentaires audités |
| État | Préparation de la migration en cours avec les tests |
| Périmètre réalisé | P00 à P00-03, P01-01a, mesure P01-01b et [qualification G0 complète](docs/typescript-migration/g0-scope-registry.md). **248 modules à 100 %** avec Vitest (14 `src/ui/*`, 159 `web/*` dont 27 `web/ui/*`, 69 `scripts/*`, 6 `work/browser-tests/*`). Les cinq modules du rattrapage frontend et toutes les autres sources JS frontend actives atteignent 100 %. La règle des masquages natifs est bloquante. Trois ponts navigateur sont caractérisés avec V8 CDP. La garde qualité C++ ERA v1 est livrée |
| Lot en cours | P01-03, P01-05 et P01-09. **1 768 paires de la matrice générale** ont passé sous Linux. La prochaine exécution attend **1 800 paires** avec les renseignements limités de la guilde. Les [58 écrans de l’audit](docs/typescript-migration/lots/P01-03.md#correspondance-entre-le-catalogue-et-les-contrôles-g2) sont reliés aux cas couverts et aux variantes qui restent à qualifier. La [publication de `79bc4621`](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/47547308329) reste la dernière confirmée |
| Responsable actif | Disponible pour reprise. Claude a poussé le troisième correctif des captures le 9 décembre. Le [relais capture sans focus ni ripple](docs/typescript-migration/lots/P01-09.md#relais-du-9-décembre--capture-sans-focus-ni-ripple) décrit la reproduction locale |
| Prochaine action | Suivre sur [GitHub Pages](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/workflows/pages.yml) le run du lot « captures stables » jusqu’à la publication. Proposer ensuite le lot des avertissements `act(...)` (285 à corriger, voir la [fiche](docs/typescript-migration/lots/SESSION-2026-12-10-captures-stables.md#reste-à-faire)). Les lots locaux restent hors commit |
| Base de code inventoriée | `af811174e73b743e8b777da37162331223c3673f` |
| Dernier relais | [Quatre lots WoG et ERA en partie classique](docs/typescript-migration/lots/SESSION-2026-12-18-quatre-lots-era-wog.md) |
| Avancement du code | 0 fichier applicatif converti. Mode strict et règles ESLint TypeScript vérifiés par les tests du socle |
| Porte avant migration | G0, G1 et G3 qualifiées. Le seuil des ponts navigateur passe sous Linux. G2, G4 et G5 à clôturer. Le dernier inventaire mesure **100 % des lignes, des instructions, des fonctions et des branches** sur 173 sources frontend actives, dont quatre façades. Les **248 modules qualifiés** sont à 100 % sur les quatre mesures. `8515e848` mesurait **19 096/19 096 branches**. Le correctif CI, sans les lots locaux, mesure **19 156/19 156 branches** et **1 430 tests**. G5 suit uniquement GitHub Pages |
| Backend | B00 qualifié à `ea25acd`. **101 tests** réussis sous Node 22. C8 confirme **100 %** par fichier sur les quatre mesures, dont **1 250/1 250 branches**. Le seuil passe aussi dans la [CI Linux du relais](https://github.com/pikipiki/heroes-goonk-relay/actions/runs/47697132125). Le refactoring DDD suit la clôture de toutes les portes |

Le [relais de publication des quatre lots WoG et ERA](docs/typescript-migration/lots/SESSION-2026-12-18-quatre-lots-era-wog.md#publication-groupée) suit le moteur publié et les définitions d’animation des entrepôts importés.

Le [relais des contrôles du paquet WoG](docs/typescript-migration/lots/SESSION-2026-12-18-quatre-lots-era-wog.md#publication-groupée) consigne la revalidation du test de mise en page et les contrôles des achats, des mines et des rapports d’espionnage.

Le [diagnostic des options WoG](docs/typescript-migration/lots/SESSION-2026-12-19-inventaire-local.md#diagnostic-des-options-wog) permet de reproduire les acquittements successifs sur le moteur local.

Le [relais du lot expérience et équipement des troupes](docs/typescript-migration/lots/P01-09.md#relais-du-8-décembre--expérience-et-équipement-des-troupes) consigne la compilation WebAssembly réussie, les contrôles Chromium et WebKit du paquet local et la référence visuelle retenue pour GitHub Pages.

Le statut de publication du dernier commit se lit dans GitHub Actions : un push ne prouve pas qu’un déploiement a réussi. Le relais indique ce qui a réellement été exécuté et distingue les résultats historiques des validations courantes.

Le propriétaire a suspendu les déploiements Netlify le 5 décembre 2026 pour préserver son quota. Suivre uniquement les builds et publications GitHub Pages pour les nouveaux lots.

Avant **chaque commit**, actualiser puis indexer ce fichier et la fiche liée dans « Dernier relais ». La fiche contient le delta du commit, les validations réellement exécutées, ce qui reste à faire et la prochaine action. Cette règle vaut pour tous les assistants et complète les checkpoints d’approche de la limite de tokens.

## Relais avant épuisement des tokens

Appliquer le [protocole écrit](docs/typescript-migration/handover.md) à **10 %, 5 % et 3 % du budget restant** : premier relais complet, actualisation avec gel des modifications, puis sauvegarde finale et restitution. Il doit couvrir tous les changements réalisés et tout le reste à faire. Sans compteur fiable, écrire des checkpoints préventifs fréquents et noter cette limite ; ne jamais attendre une coupure ni inventer un pourcentage. Cette règle vaut pour chaque LLM et client, y compris Antigravity.

## Lecture et reprise obligatoires

1. Lire ce fichier depuis le checkout courant, même s’il figurait déjà dans une conversation.
2. Lire `AGENTS.md`, puis les éventuels `AGENTS.md` du périmètre touché. Les règles UI, données privées et publication s’appliquent à tous les assistants.
3. Vérifier la branche, `git status --short`, `git log -5 --oneline` et les différences locales. Ne pas effacer ni embarquer les modifications d’un autre travail.
4. Lire le [plan complet](docs/typescript-migration/plan.md), puis le dernier relais et la fiche du lot à reprendre. Ne pas charger tout l’inventaire si quelques chemins suffisent.
5. Réconcilier le statut avec les fichiers et commits présents. Un résultat de test n’est valable que pour la révision et l’environnement indiqués.
6. Pour une demande de migration, annoncer le lot, les fichiers prévus et les validations ; renseigner ici le responsable et le lot en cours avant de modifier le code. Pour toute autre demande, conserver le chantier en l’état.
7. Consulter Graphify avant les recherches dans le code, selon `AGENTS.md`. Si l’outil manque sur ce poste, consigner cette limite et utiliser des recherches ciblées ; ne pas inventer un résultat du graphe.

Un seul assistant écrit sur un même lot à la fois. Un nom dans cette fiche est une réservation documentaire, pas un verrou informatique. Ne jamais reprendre le lot d’un autre assistant actif sur la seule base du temps écoulé ; établir le relais ou obtenir l’arrêt explicite de l’autre session.

Le propriétaire demande de poursuivre les lots de migration séquentiellement avec un seul assistant. Les relais entre outils reprennent le dernier lot depuis ce point d’entrée.

## Ordre des phases

| Phase | Objet | Dépendances | État |
| --- | --- | --- | --- |
| P00 | Préparer plan, inventaire et relais commun | Aucune | Préparé |
| P01 | Installer le socle qualité, atteindre 100 % et établir les baselines visuelles G0 à G5 | P00 | En cours. G0, G1 et G3 qualifiées. G2, G4 et G5 à clôturer |
| P02 | Ajouter la chaîne TypeScript et un pilote sans changer les URL publiques | P01, G0 à G5 validées | Bloqué par les portes qualité |
| P03 | Typer les contrats moteur, événements, identifiants et données externes | P02 | À faire |
| P04 | Migrer les fonctions pures et modèles métier par petites grappes | P03 | À faire |
| P05 | Migrer la bibliothèque vers React TypeScript, typer ses adaptateurs MUI et supprimer `src/ui` après déplacement | P04 | À faire |
| P06 | Migrer les écrans et leurs interactions vers React TypeScript, par groupe de parcours | P05 | À faire |
| P07 | Migrer démarrage, stockage, workers et multijoueur | P03, P06 | À faire |
| P08 | Migrer générateurs et scripts actifs de construction et d’audit | P02 ; coordination avec P04 à P07 | À faire |
| P09 | Migrer tests, outils navigateur et prototypes actifs | Outillage P02 ; au fil de P04 à P08 | À faire |
| B00 à B06 | Caractériser puis refactorer le backend Node en DDD et le typer | G0 à G5 avant refactoring | B00 en cours. B01 à B06 à faire |
| C01 à C04 | Auditer et réduire les commentaires, créer ADR et issues, fermer les exceptions | G0 à G5 avant nettoyage | Audit préparatoire P01-07 terminé. 1 468 commentaires classés, aucun retrait. Nettoyage après les portes qualité |
| P10 | Fermer la dette de typage et valider la version complète | P03 à P09, B06, C04 | À faire |

Chaque phase devient plusieurs lots, par exemple `P06-01`. Les dépendances sont des portes de validation ; le temps passé et le nombre de fichiers renommés ne prouvent pas l’achèvement d’une phase.

## Estimation de durée, modèles et effort par phase

Estimation de planification au 4 décembre 2026, à partir de P01-09. **Compter environ 125 à 280 heures de travail de l’agent** pour finir le plan, backend DDD et audit des commentaires compris. Une heure inclut la lecture du dépôt, l’analyse, les modifications, les vérifications et les corrections en session. Les files de CI et de publication, les pauses de quota et les validations humaines s’ajoutent au calendrier. À raison de 20 heures de travail effectif de l’agent par semaine, prévoir environ **7 à 15 semaines**. À 40 heures, prévoir **4 à 8 semaines**. Ces cadences sont des hypothèses.

Le socle comptait 785 tests Vitest réussis et 186 modules au seuil de 100 % lors de l’estimation (`e9e711c9`). Il restait sept modules frontend partiels, des scripts actifs à caractériser et les portes visuelles à clôturer. Le pilote P02 donnera la première mesure du débit de conversion. Pour établir la fourchette, prévoir des lots de quelques sources avec une à trois heures par lot courant, et des lots plus longs pour les interactions moteur, les sauvegardes et les parcours natifs. Les durées ci-dessous sont communes aux trois agents faute de mesure comparable sur les mêmes lots. Les colonnes donnent un modèle et un effort de départ pour le même travail. Les heures de P09 comptent l’outillage et les tests restant à porter après les changements déjà comptés dans P04 à P08.

| Phase | Heures d’agent restantes | ChatGPT avec Codex | Antigravity | Claude Code | Ce qui motive le réglage |
| --- | ---: | --- | --- | --- | --- |
| P00 | 0 h | GPT-6.2 Sol · Medium | Gemini 4 Hydrogen · Medium | Claude Sonnet 5.5 · Medium | Phase livrée. Même réglage pour un ajustement ponctuel du plan ou du registre |
| P01 | 16–36 h | GPT-6.2 Sol · High | Gemini 4 Hydrogen · High | Claude Sonnet 5.5 · High | Prouver les branches atteignables, terminer les scripts et stabiliser les comparaisons |
| P02 | 4–9 h | GPT-6.2 Astra · High | Gemini 4 Neon · High | Claude Opus 5.5 · High | Vérifier ensemble émission ESM, TypeScript strict, CI et URL publiques |
| P03 | 8–18 h | GPT-6.2 Astra · High | Gemini 4 Neon · High | Claude Opus 5.5 · High | Reconstituer les contrats natifs, identifiants, événements et données externes |
| P04 | 8–16 h | GPT-6.2 Sol · Medium | Gemini 4 Hydrogen · Medium | Claude Sonnet 5.5 · Medium | Porter les fonctions pures en petits lots avec sorties déjà caractérisées |
| P05 | 10–22 h | GPT-6.2 Astra · High | Gemini 4 Neon · High | Claude Opus 5.5 · High | Typer les adaptateurs MUI, le cycle DOM, le focus et déplacer `src/ui` |
| P06 | 24–52 h | GPT-6.2 Sol · High | Gemini 4 Hydrogen · High | Claude Sonnet 5.5 · High | Porter les écrans par parcours. Passer à Astra, Neon ou Opus en High pour combat, animations et transitions natives difficiles |
| P07 | 12–28 h | GPT-6.2 Astra · High | Gemini 4 Neon · High | Claude Opus 5.5 · High | Vérifier sauvegardes anciennes, OPFS, workers, cache et reprise multijoueur |
| P08 | 10–22 h | GPT-6.2 Sol · Medium | Gemini 4 Hydrogen · Medium | Claude Sonnet 5.5 · Medium | Porter les scripts par famille et comparer leurs sorties. Passer en High pour empreintes, formats et chaîne de publication |
| P09 | 8–18 h | GPT-6.2 Sol · Medium | Gemini 4 Hydrogen · Medium | Claude Sonnet 5.5 · Medium | Porter les outils actifs et vérifier que les runners découvrent les mêmes parcours |
| B00 à B06 | 14–32 h | GPT-6.2 Sol · High pour B00, Astra · High ensuite | Gemini 4 Hydrogen · High pour B00, Neon · High ensuite | Claude Sonnet 5.5 · High pour B00, Opus 5.5 · High ensuite | Finir la caractérisation, puis poser les frontières DDD, le typage et les preuves de reprise du service |
| C01 à C04 | 6–14 h | GPT-6.2 Sol · Medium | Gemini 4 Hydrogen · Medium | Claude Sonnet 5.5 · Medium | Auditer sous cliquet, garder les directives utiles et passer en High pour les décisions ambiguës à consigner en ADR |
| P10 | 6–14 h | GPT-6.2 Astra · High | Gemini 4 Neon · High | Claude Opus 5.5 · High | Réconcilier couverture, types, rendu, performance, builds et publication sur les deux dépôts |

**Réglage conseillé maintenant** pour le lot P01-09. Utiliser GPT-6.2 Sol en High dans Codex, Gemini 4 Hydrogen en High dans Antigravity ou Claude Sonnet 5.5 en High dans Claude Code. Prendre `Medium` pour compléter une petite série de tests dont les entrées et sorties sont déjà établies. Réserver `Extra High` dans Codex, `Extra` sur les modèles Gemini compatibles ou `xhigh` sur Claude à une difficulté isolée qui persiste après les vérifications en High. Si Gemini 4 Neon ne figure pas dans le sélecteur, utiliser Gemini 4 Hydrogen en High et réduire la taille du lot critique. Les modèles et réglages affichés dépendent du client et de l’accès du compte. [Modèles et effort dans Codex](https://learn.chatgpt.com/docs/models#pick-a-reasoning-effort), [modèles dans Antigravity](https://antigravity.google/docs/models), [modèles et effort dans Claude Code](https://code.claude.com/docs/en/model-config#adjust-effort-level).

Garder un seul agent rédacteur par lot. À la fin de P01 et du pilote P02, relever les heures de session, les temps de CI, les rejets et les lots acceptés. Recalculer les fourchettes à partir de trois lots représentatifs, dont un parcours natif, avant d’en déduire une durée d’abonnement.

## Documents de référence

- [Plan complet et critères de sortie](docs/typescript-migration/plan.md) : stratégie, lots, tests, risques, retour arrière.
- [Inventaire initial](docs/typescript-migration/inventory-baseline.csv) : tous les `.mjs` et `.jsx` suivis à la base indiquée, avec empreintes ; les catégories restent à qualifier en P01.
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
- Reprendre l’[arborescence de goonk-country](docs/typescript-migration/plan.md#arborescence-du-frontend-react) sous `src` avec `components` (présentation, dumb), `containers` (logique applicative, smart), `pages` (assemblage des écrans), `hooks`, `i18n`, `providers` et `utils`. Nommer chaque composant de logique avec le suffixe `Container`. Appliquer BEM (`block__element--modifier`) aux classes CSS créées ou renommées pendant la migration. Colocaliser le `.tsx`, le CSS spécifique, la story `.stories.tsx` et les tests dans le dossier du composant. Storybook découvre les stories dans `src/components` et `src/containers`.
- Préserver les règles de jeu, identifiants, commandes du moteur, sauvegardes, animations et apparence. Un correctif fonctionnel découvert est traité séparément et explicitement.
- Les navigateurs continuent à recevoir du JavaScript ESM. Une source TypeScript n’est pas un module directement publiable.
- Ne pas renommer globalement les `.mjs` en `.ts`. Les URL `.mjs`, leurs chemins relatifs, les workers, le cache hors ligne et les empreintes des preuves ont des consommateurs existants.
- Faire hériter les futurs projets TypeScript de `tsconfig.strict.json` et appliquer `strict: true` au relais. Interdire tout `any`, tout cast et toute assertion non nulle. Utiliser les gardes de type et `satisfies`. Interdire aussi `@ts-nocheck`, `declare module '*'` et les exclusions destinées seulement à faire passer le contrôle.
- Les 54 fichiers `.ts` de `work/vcmi-wasm/launcher/translation/` sont des catalogues XML Qt : les exclure du compilateur TypeScript et les conserver intacts.
- Générés, tiers et preuves historiques sont classés et justifiés, pas convertis mécaniquement. Un généré `.mjs` peut rester `.mjs` si sa source typée et sa reproduction sont identifiées.
- Tout lot de code terminé exige des contrôles pertinents, une fiche de relais, un commit et un push vers `origin/main`, puis la vérification de GitHub Pages, conformément à `AGENTS.md`.
- Un test non exécuté, ignoré ou bloqué reste explicitement tel quel. « Aucune régression observée dans les contrôles exécutés » ne signifie pas une garantie universelle.

## Phrase de reprise commune

À coller dans ChatGPT, Claude, Gemini, Antigravity ou Cursor si la lecture automatique n’est pas disponible :

> Dans le dépôt Heroes Goonk à jour, lis d’abord AGENTS.md et MIGRATION_TYPESCRIPT.md, puis les documents et le dernier relais qu’il indique. Résume le lot actuel, sa dernière validation et la prochaine action concrète. Si je te demande de poursuivre la migration, reprends uniquement le prochain lot autorisé, préserve le comportement, exécute ses validations et actualise le même point d’entrée avec un relais complet. Respecte les relais écrits à 10 %, 5 % et 3 % de tokens restants, ou les checkpoints préventifs si le compteur manque. Ne marque jamais un test non exécuté comme réussi.

Les agents qui ouvrent le dépôt peuvent lire ces fichiers. Dans un chat web sans accès au dépôt, fournir ces documents à jour et les sources nécessaires ; le chat ne peut pas découvrir les changements Git tout seul. Une configuration de lecture est une instruction, pas une garantie que tous les produits ou toutes les versions l’exécuteront : vérifier à la reprise que l’assistant cite le bon lot et la bonne base.

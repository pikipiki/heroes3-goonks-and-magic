# Migration TypeScript et relais entre assistants

Ce fichier est le point d’entrée commun à lire à chaque nouvelle session et après toute reprise de contexte. Il porte l’état courant de la migration de Heroes Goonk. Les conversations et mémoires propres aux outils ne remplacent pas cet état versionné.

La cible de l’interface est **React avec TypeScript strict et MUI**. Les écrans, menus et dialogues passent progressivement à des composants `.tsx` réutilisables. Les règles de jeu, le pont natif, les workers et le rendu canvas restent derrière des contrats TypeScript. Le moteur WebAssembly demeure propriétaire de l’état du jeu et des animations. Le relais Node suit sa migration TypeScript et DDD.

## Suivi commun à Codex, Claude et Antigravity

| État | Sujet | Preuve ou prochaine action |
| --- | --- | --- |
| Validé et publié | Prérequis G0 à G5 sur `aabf4236`. P02 autorisée selon le journal du 24 décembre à 00 h 08. | [Publication Pages verte](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51444512493) et [journal de progression](docs/typescript-migration/progress.log). |
| Validé et publié | Premier lot P02 à `23a07a33` : pilote TypeScript, moteur 0.4.331, parcours réparés. | [Publication Pages verte](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51485167144), vrai démarrage vérifié le 24 décembre à 3 h 13. |
| Validé et publié | Deuxième lot à `96cc7d4a` : déclarations P03, dix modules des menus et de la ville, moteur 0.4.332. | [Publication Pages verte](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51494253242), vrai démarrage vérifié. |
| Validé et publié | Troisième, quatrième et cinquième lots sur `ab8f1836` : 47 modules, moteur 0.4.333. Soit 60 modules avec les deux premiers lots. | [Publication Pages verte](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51510253590), vrai démarrage vérifié. |
| Validé et publié | Sixième lot sur `744b12c1` : 12 modules, dont l’installation du jeu et les mises à jour hors ligne. Soit 73 modules en tout. | [Publication Pages verte](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51518996793), vrai démarrage vérifié. |
| Validé et publié | Septième lot sur `a26c9083` : 30 modules, et l’attente fragile de `town-building-menu` corrigée. Soit 103 modules TypeScript en tout. | [Publication Pages verte](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51539242527), fichiers servis identiques et vrai démarrage vérifié. |
| Validé et publié | Lots 8 à 14 sur `22f27cc4` : 113 modules. Soit 216 modules TypeScript en tout. | [Publication Pages verte](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51593540677), 216 fichiers servis identiques et vrai démarrage vérifié. |
| Validé et publié | Lots 10 A, 15, 16, 17, 19 et 21 sur `21b14daa` : 45 modules du navigateur et 11 scripts de construction, et « Copier le code » réparé. Soit 272 modules TypeScript en tout. | [Publication Pages verte](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51616374210), 261 fichiers servis identiques et vrai démarrage vérifié. |
| Validé et publié | Hors migration : moteur 0.4.334 sur `e1a2e0a5`, le chargement infini avec « Plusieurs exemplaires de machines de guerre » est corrigé. | [Publication Pages verte](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51621704059). |
| Validé et publié | Lots 20 et 22 à 29 sur `106c8458` : 59 modules du navigateur (menus, dialogues, construction en ville, fiches de créatures, contrôles communs, taverne, options WoG) et 15 scripts. Soit 346 modules TypeScript en tout. `troop-deployment` reste en `.mjs` jusqu’au choix de Franky. | [Publication Pages verte](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51655822903), 320 fichiers servis identiques et vrai démarrage vérifié. |
| Validé et publié | Porte unique vers le moteur sur `dc3252de` : ordres nommés, état du jeu et textes passent par `src/browser/engine/`, et l’état du combat est vérifié avec Zod. ESLint refuse les autres accès. | [Publication Pages verte](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51664489577), 333 fichiers servis identiques et vrai démarrage vérifié. |
| Validé et publié | Menu d’accueil, attente de lancement et écran « Reprendre la partie » en React TypeScript, sur `2996a140`. Pull requests [14](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/14) et [15](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/15). | [Publication Pages verte](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51719386724), 369 fichiers servis identiques et vrai démarrage vérifié. |
| Validé et publié | Salon de départ en React TypeScript, écran complet, et `within` écrit directement dans les tests, sur `31b343cb`. Pull requests [16](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/16) à [22](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/22). | [Publication Pages verte](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51732201847), 369 fichiers servis identiques et vrai démarrage vérifié. |
| Validé, publication en cours | Moteur 0.4.336, une carte aléatoire ne se bloque plus. Guildes des mages et des voleurs en React TypeScript, et `mobile.mjs` mis en forme. Pull requests [23](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/23) à [27](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/27). | [Contrôle complet vert](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51740920313) sur `a37b1ebf`. Vérifier ensuite Pages et le contrôle C++. |
| Validé, publication en cours | Menu du jeu en React TypeScript, écran complet, et lignes vides dans 467 anciens tests. Pull requests [28](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/28) à [36](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/36). | [Contrôle complet vert](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51744152522) sur `61eaf0c2`. Vérifier ensuite Pages. |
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
2. **L’assistant actif, Claude Code ou Codex, revoit avant et après** les lots délégués, avec son abonnement (décisions de Franky, 22 et 24 décembre 2026). Il lit les consignes, puis le diff complet, et ne lance plus de relecture par l’API OpenAI payante. Les contrôles automatiques et les parcours Chromium et WebKit restent obligatoires. Pour une conversion TypeScript, suivre le dossier `delegated/` de la branche privée `claude-review/circuit-20261224` du dépôt `pikipiki/heroes-goonk-budget-ledger`. Les anciens runs servent de preuves et leurs réservations ne sont pas réutilisables.
3. **Vérifier le budget avant chaque vague.** Lire en consultation seule le registre partagé en vigueur dans `pikipiki/heroes-goonk-budget-ledger`. Vérifier les appels restants, la marge après réservations en cours et l’éligibilité du lot à la voie choisie. Quand ces contrôles et la revue préalable passent, lancer la vague dans l’enveloppe déjà autorisée, sans demander d’accord supplémentaire. Si un contrôle bloque, consigner le motif précis et poursuivre les travaux indépendants permis. Toute nouvelle dépense hors enveloppe exige une autorisation distincte. L’abonnement Claude authentifie le pilote et le registre existant borne les appels DeepSeek et Codex API.
4. **Réduire le contexte et valider à distance.** Consulter Graphify avant les lectures de code et agréger les preuves avec des appels d’outils filtrés. Exécuter les validations lourdes sur GitHub Actions et les parcours Playwright lorsque le lot touche le comportement ou le rendu. Après revue, intégrer les lots en séquence, mettre à jour `docs/typescript-migration/progress.log` et enchaîner sur le prochain lot autorisé. Les portes G0 à G5 restent préalables à la conversion.
5. **Ouvrir un serveur Hyperstack quand il accélère vraiment le travail.** Accord permanent du propriétaire, sans nouvelle demande : essais longs ou répétés, parcours en parallèle, compilation native, agents que le Mac ne peut plus porter. GitHub Actions reste la preuve de référence. Respecter les [règles du serveur](docs/typescript-migration/coordination.md#serveur-hyperstack-pour-accélérer).
6. **Écrire en parallèle, réunir un lot à la fois.** L’assistant actif et ses agents prennent les modules difficiles. DeepSeek reçoit les petits fichiers simples, avec des cas de comparaison écrits avant l’envoi. Pendant qu’une vague tourne, préparer la suivante. Réunir ensuite les lots prêts et lancer un seul contrôle complet par publication. Suivre [la répartition en parallèle](docs/typescript-migration/coordination.md#avancer-en-parallèle-sans-régression).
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
| Mise à jour | 24 décembre 2026, 2 h 45. Premier lot TypeScript [qualifié en entier](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51479981581) à `26fd9dec`, moteur 0.4.331, envoyé en publication. G0 à G5 [validées ensemble](docs/typescript-migration/lots/PORTES-validation-commune-2026-12-23.md) sur `aabf4236`. |
| Lot en cours | P02 — [chaîne TypeScript et trois modules pilotes](docs/typescript-migration/lots/P02-2026-12-24.md) réunis avec le moteur 0.4.331, en qualification sur `qualify/agents-20261222`. [Minuteries héritées](docs/typescript-migration/lots/TIMERS-2026-12-22.md) : 32 appels restants dans `web/`, dont ceux qui demandent un acquittement du moteur C++. |
| Publication plus courte | La qualification joue aussi le jeu assemblé et les parcours de `quality`. La publication reprend les contrôles déjà verts sur le même code, selon les [conditions de reprise](docs/visual-comparisons.md#résultats-repris-de-la-qualification). À confirmer sur une qualification puis une publication réelles. |
| Responsable actif | Disponible pour reprise. Un seul rédacteur à la fois, transfert écrit avant de changer d’outil |
| Prochaine action | Qualifier puis publier le moteur 0.4.331, avec la chaîne TypeScript et trois modules pilotes, en remplaçant la preuve de couverture épinglée dans `pages.yml`. Relire ensuite `quality/agent-p03-20261224` puis `quality/agent-p04-ab-20261224`, et regrouper dix à quinze modules simples par contrôle complet. Lots réunis : les deux témoins plus solides, le numéro de combat après un retour en ligne, les appuis qui suivent un bouton déplacé, la validation commune des portes, couverture des appuis et contrôle plus court, chaîne TypeScript et trois modules pilotes, preuve de la fiche de créature mise à jour, embuscade rejouée avec le vrai moteur, règle de types contrôlée aussi sur GitHub, neuf anciens parcours réparés, arrondi des fiches sous Linux, modules typés des menus et de la ville, nombre de créatures sur la fiche, journal du serveur en cas d’échec, comparaisons pour l’essai délégué, tableau de suivi commun, reprise de la version publiée, moteur 0.4.332 sans reprise de combat en ligne, récompense rejouée avec le moteur 0.4.332, test du conseil de recrutement, modules typés des héros, des créatures et des ordres de combat, décompte des modules mesurés, fusion du test du conseil corrigé, fusion de l’attente de la taverne, dessin du combat et modules autonomes typés, réponses de sauvegarde illisibles, départ après un combat avec le moteur 0.4.333, base publiée du deuxième lot, réglages de carte et notifications de tour, registre des trois modules servis, derniers appuis dans les messages d’échec, cinquième lot réuni, contrôle C++ remis au vert, publication des lots trois à cinq, sixième lot réuni, publication du sixième lot, première moitié du septième lot, septième lot réuni, publication du septième lot, préparation des modules délégués, trois modules d’interface délégués, modèle conseillé, règle du serveur de test, préparation du onzième lot, onzième lot, correctif du menu sous l'encoche, préparation du douzième lot, essai sur iPhone simulé, essai sur iPhone simulé par ses boutons, méthode de travail commune, conversion du douzième lot, préparation du treizième lot, démarrage de Safari sur iPhone simulé, la partie B du huitième lot, retours et dialogues, quatorzième en préparation, essai iPhone, quatorzième lot écrit, réunion 10 B, essai iPhone 5, réunion 8 A, séries 8 A, focus du salon, publication 8 à 14, copie du code, réunion du lot 17, sources du lot 17, cas du lot 19, réunion du lot 15, scripts de construction, lot 19, cas du lot 21, scripts de construction, lot 21, contrôle des fichiers publiés, lot 10 A réuni, lot 16 réuni, lot 22, comparaisons du lot 25, lot 25, reprise de la publication des lots 10 A à 21, cas de comparaison du lot 26, lot 24 réuni, lot 26, lot 27 préparé, lot 20 réuni, lot 27 converti, moteur 0.4.334 repris, lot 23 fiches de créatures, règles des ternaires et des valeurs en dur, architecture approuvée, lots 28 et 29, empreintes liées, les ordres nommés du moteur, la porte du moteur, la fuite pendant une visée, le contrôle du HTML en texte, les images du moteur, l’essai iPhone réussi, le contrôle de l’état du combat, la preuve des paquets, le suivi des ordres en attente, le premier découpage de mobile, le deuxième découpage de mobile, la réunion de la correction de la porte, le troisième découpage de mobile, le quatrième découpage de mobile, la réunion avec la version publiée, le cinquième découpage de mobile, le sixième découpage de mobile, la correction du contrôle de la porte, la publication des lots 20 et 22 à 29, la publication de la porte du moteur, le code visible dans les pull requests, la première pull request du découpage, les deux pull requests du découpage, la publication du découpage de mobile, règles d’écriture dans le linter, moteur 0.4.335, publication du moteur 0.4.335, règles de structure du linter, outils du linter en TypeScript, test de la règle des lignes vides, campagnes en React, contrôle des composants React, en-tête des campagnes, campagnes réunies avec le moteur 0.4.335, corrections de la liste des campagnes, liste des campagnes en TypeScript, règle des stories, reprise sur lot/campagnes-react, lignes vides outils, moteur et modules de A à D, reprise sur lot/lignes-vides-2, reprise sur lot/lignes-vides-2, lignes vides modules de E à L, reprise sur lot/lignes-vides-3, reprise sur lot/lignes-vides-3, lignes vides modules de M à Z, reprise sur lot/lignes-vides-4, reprise sur lot/lignes-vides-4, publication des pull requests 9 à 13, menu d’accueil en React, reprise sur lot/accueil-react, reprise de main sur lot/accueil-react, ordres nommés du menu d’accueil, multijoueur pendant une ouverture, écran des sauvegardes en React, reprise du menu d’accueil corrigé, tests de fermeture, règles du salon, noms du salon, reprise des tests de fermeture, composants de réglage du salon, choix du château du salon, choix de la carte du salon, réglages des joueurs et règles du salon, écran complet du salon de départ en React, réunion du salon avec les menus publiés, Storybook sans rechargement, Requêtes de test directes, parcours du salon sans listes cachées, publication du salon React, mobile.mjs mis en forme, reprise du parcours classic, publication des PR 14 et 15, moteur 0.4.336, cartes aléatoires, moteur 0.4.336 sur le salon publié, les composants communs des guildes, la guilde des mages en React, les calculs de la guilde des voleurs, la guilde des voleurs en React, guildes et moteur 0.4.336, guildes et mobile.mjs, positions des sorts dans les parcours, publication du moteur 0.4.336 et des guildes, composants du menu du jeu, écran React du menu du jeu, menu du jeu en React, menu du jeu et guildes, lignes vides des tests 1, lignes vides des tests 2, lignes vides des tests 3, lignes vides des tests 4, lignes vides des tests 5, publication du menu du jeu. Ils sont déjà intégrés dans la branche. |
| Dernier relais | [Styles et contrôles qui masquent](docs/typescript-migration/lots/G4-styles-masquants-2026-12-22.md) |
| Avancement du code | 3 modules applicatifs convertis dans le lot en qualification, aucun publié. TypeScript strict et React/MUI, ESM public conservé. Pas de port Rust ni de modification C++ dans ce chantier |
| Porte avant migration | **P02 autorisée**. G0 à G5 ont une [preuve commune](docs/typescript-migration/lots/PORTES-validation-commune-2026-12-23.md) sur `aabf4236`, relances et limites indiquées. Une régression rouvre la porte concernée. |
| Preuve de couverture | [330/330 exacts avec le démontage du rail](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50948149001). Quatre seuils à 100 %. |
| Inventaire | [Base historique](docs/typescript-migration/inventory-baseline.csv) à `af811174`, 1 500 entrées. Au bilan, 2 060 MJS/JSX suivis, dont 560 ajoutés. Qualifier les tests, outils, prototypes et générés avant de chiffrer le portage |
| Backend | B00 qualifié à `ea25acd`, 101 tests et quatre mesures à 100 % sous Node 22 ([CI du relais](https://github.com/pikipiki/heroes-goonk-relay/actions/runs/47697132125)). Vérifier à nouveau son SHA avant B01 |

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
5. **Des dossiers par domaine, sans changer les adresses publiées.** Adapter d’abord la construction : elle réécrit les imports et garde l’adresse `web/…` actuelle, dont 35 modules sont cités par des preuves du moteur. Les `.mjs` produits restent dans Git jusqu’à la fin de P05. Leur retrait demandera une ADR.

## Ordre des phases

| Phase | Objet | Dépendances | État |
| --- | --- | --- | --- |
| P00 | Préparer plan, inventaire et relais commun | Aucune | Préparé |
| P01 | Installer le socle qualité, atteindre 100 % et établir les baselines visuelles G0 à G5 | P00 | G0 à G5 validées sur `aabf4236`. À maintenir |
| P02 | Ajouter la chaîne TypeScript et un pilote sans changer les URL publiques | P01, G0 à G5 validées | Prêt à qualifier, non publié |
| P03 | Typer les contrats moteur, événements, identifiants et données externes | P02 | Onze déclarations partagées prêtes, reste à faire |
| P04 | Migrer les fonctions pures et modèles métier par petites grappes | P03 | En cours : menus, ville, héros, créatures, ordres, sorts, dessin du combat, modules autonomes, relance des téléchargements, textes, portraits, stockage, affichage, son, attentes, mise à jour hors ligne, caméra de combat, aperçus des cartes, lecture et installation des fichiers convertis, à intégrer. Attente du menu de construction corrigée ([P04-k](docs/typescript-migration/lots/P04-k-2026-12-24.md)) Conversion P04-k, à relire : langue, ressources, appuis tactiles, calendrier, héros et sauvegardes. |
| P05 | Migrer la bibliothèque vers React TypeScript, typer ses adaptateurs MUI et supprimer `src/ui` après déplacement | P04 | À faire |
| P06 | Migrer les écrans et leurs interactions vers React TypeScript, par groupe de parcours | P05 | À faire |
| P07 | Migrer démarrage, stockage, workers et multijoueur | P03, P06 | À faire |
| P08 | Migrer générateurs et scripts actifs de construction et d’audit | P02 ; coordination avec P04 à P07 | À faire |
| P09 | Migrer tests, outils navigateur et prototypes actifs | Outillage P02 ; au fil de P04 à P08 | À faire |
| B00 à B06 | Caractériser puis refactorer le backend Node en DDD et le typer | G0 à G5 avant refactoring | B00 qualifié sur la base indiquée. B01 à B06 à faire après validation des portes |
| C01 à C04 | Auditer et réduire les commentaires, créer ADR et issues, fermer les exceptions | G0 à G5 avant nettoyage | Audit préparatoire P01-07 terminé. 1 468 commentaires classés, aucun retrait. Nettoyage après les portes qualité |
| P10 | Fermer la dette de typage et valider la version complète | P03 à P09, B06, C04 | À faire |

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

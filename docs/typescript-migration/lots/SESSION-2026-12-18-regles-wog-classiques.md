# Règles WoG en partie classique

## Point du 18 décembre 2026

Codex, compteur non exposé. Base locale `main` à `d3eb3784`. Entreprendre les règles en lots indépendants avec Graphify et le Programmatic Tool Calling. Appliquer le garde-fou du Mac, sans Docker. La campagne et la migration TypeScript sont hors du périmètre.

Le premier lot raccorde les choix 118, 250 et 251 au catalogue, à la sérialisation et aux règles du moteur. Le niveau de départ concerne les héros présents et les premières offres de taverne. Les conditions de survie et de ralliement sont évaluées à partir du choix figé de la partie. Le contrôle de sérialisation garde la taille de chaque ancienne version. Les modifications sont locales et non indexées.

Les changements préexistants de `.github/workflows/pages.yml`, `MIGRATION_TYPESCRIPT.md`, des matrices et prototypes navigateur et de `tests/quality/tests/` appartiennent à d’autres travaux. Isoler la seule ligne de relais dans l’index avant un commit.

Le swap était à 4598 Mio lors de la lecture autorisée avant le build. Le build WebAssembly incrémental a démarré sous garde-fou, à deux tâches et priorité 10. Les bibliothèques Emscripten ont passé la préparation. Session 8899, résultat final à récupérer. Aucun test de jeu ni déploiement attesté pour ce lot.

Suite immédiate. Vérifier la compilation et les parcours du premier jour, des tavernes, du départ au niveau cinq, de la survie au huitième jour et de l’offre de ralliement. Vérifier les interactions avec les commandants et les artefacts de niveau avant admission de 118. Vérifier les avertissements d’élimination et les exemptions du ralliement. Exécuter les contrôles C++, Graphify, le parcours navigateur et les comparaisons applicables, puis publier le lot vérifié sur Pages.

Restent dans la demande. Extensions du commandant, vérifications supplémentaires du compagnon, catapulte et retrait de l’option 54, reste de 55, 73, 190, 193, neutres 231 et 232, combats prolongés 41, banque de prêts, améliorations des villes et logements, améliorations universelles, autel, habitation mystérieuse et guilde.

## Vérifications intermédiaires

Le lot comprend maintenant aussi 232 (effectifs initiaux des neutres), 231 (rangs d’expérience des défenseurs pour le seul combat), 41 (statistiques de créatures et composantes de prix) et 174 (évolutions dans une ville d’une autre faction). Les choix du moteur vont de 37 à 43, pour 44 entrées. Le parcours navigateur `CASES=adventure-rules` a été ajouté. Il compare le premier jour et un combat avec et sans options, et vérifie la reprise du héros au niveau 5.

Résultats au point de contrôle. Test DOM initial vert (7 tests), à rejouer après l’ajout de la dernière option. Contrôle C++ des commentaires, cycles, NOLINT et trois exécutables ASan/UBSan vert. Test autonome ASan/UBSan de sérialisation des options vert. Syntaxe Node et `git diff --check` verts. Compilation complète et parcours navigateur encore en attente. Sur la compilation initiale, les en-têtes ont évolué pendant le build. Refaire une passe incrémentale après la fin et contrôler sa sortie avant d’utiliser le binaire.

Vérifications encore sans preuve en jeu. Effet de 231 sur les gardes à une date suffisamment tardive, sept jours sans ville, paiement réel du ralliement, devis et achat d’une évolution inter-factions, seuils et cas limites du compagnon et des commandants. Les calculs de paladin et le supplément accordé lors de l’achat du commandant dans le script 118 restent à rapprocher du nouveau parcours.

Le reste de la demande hors sept choix reste à développer et valider. Aucun nouveau commit, push ni déploiement.

## Reprise après les premiers essais en jeu

La compilation et l’empaquetage fonctionnent avec Python Homebrew en tête du PATH. Le premier empaquetage prenait Python 3.9 après compilation réussie du moteur. La copie de prévisualisation est isolée dans un dossier temporaire et son serveur n’est lancé que pour le parcours. Le test DOM final passe (7 tests), ainsi que le lint. Graphify a reconstruit le graphe incrémental.

Deux essais Chromium ont trouvé un décompte de test incomplet (le moteur répartit 20 créatures entre archers et archers d’élite), puis un vrai problème avec le niveau initial. La règle des visites mensuelles créait une structure JSON pendant le traitement du premier paquet, masquant le déclencheur du niveau initial. La correction identifie la première application par l’absence du marqueur de la règle 118 avant de traiter les autres règles. Le test a été corrigé pour compter l’armée complète. Le build et les trois scénarios sont relancés dans la session 13299. Le lot reste local.

## Lot vérifié avant publication

Compilation WebAssembly incrémentale, site isolé et vérification octet par octet des 11 281 fichiers natifs réussis. Moteur testé `527652478133b07f5e1522467c8711d577348220b730bde723905b5d82d2adfe`. L’archive sélectionnée par Pages est `outputs/vcmi-wasm-goonk-0.4.318-wog-adventure-rules-engine.tar.gz`, SHA-256 `3a22dfca89b281c7b0f6cb92631eb88760376607b94f0ce6b6c5d5b2ca1248d1`.

Chromium a vérifié le témoin désactivé, les 5 000 XP au niveau 5, la sauvegarde et la reprise, la taille et le rang des groupes neutres, les PV et les tirs des combats prolongés, la survie au huitième jour, le ralliement pour 200 pièces d’or et l’évolution de Gogs en Magogs dans un château. Les tests de format, lint, sérialisation, C++ et Graphify sont verts. Les choix sont indépendants dans Options WoG. Les sept effets contrôlés sont ceux des parcours ci-dessus, avec les cas spécialisés et les autres modules énumérés dans ce relais encore à traiter.

Prochaine action. Vérifier la révision Pages qui publie cette archive. Puis traiter les compléments des machines, du compagnon et des commandants, ainsi que les autres options d’économie et de recrutement. Les positions des lots TypeScript sont conservées.

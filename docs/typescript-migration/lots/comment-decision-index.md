# Index des décisions liées aux commentaires actifs

Les entrées associent la preuve d’origine et la responsabilité actuelle. Un
changement de chemin de test ou de module avant le lot C demande une nouvelle
vérification de l’empreinte dans le fichier actif. Les commentaires restent
dans leur source jusqu’au passage du lot de nettoyage.

## [0004-integrite-du-paquet-web](../../adr/0004-integrite-du-paquet-web.md)

| Fichier et symbole | Décision auditée | Empreintes |
| --- | --- | --- |
| `scripts/build-site.mjs` · Worker OPFS commun | Le moteur et l’installation web chargent le même worker afin de partager le protocole de stockage. | `0e755069acde` |
| `scripts/build-site.mjs` · Identifiants des cartes | Normaliser la copie publique et ses références en préservant les fixtures et les sauvegardes. | `ac097a4b2598` |
| `scripts/build-site.mjs` · Petit catalogue de cartes | Grouper les petites cartes afin que le sélecteur privé puisse les parcourir avec peu de requêtes. | `a0257e26f02c`, `dcee1b8c501d` |
| `scripts/build-site.mjs` · Chargeur des données Emscripten | Injecter un téléchargement borné dans le chargeur Emscripten et signaler explicitement l’échec au démarrage. | `8d6cb55bdc96` |
| `scripts/build-site.mjs` · Révision du HTML | Donner aux pages leur propre marqueur de révision pour tolérer les ajouts de balisage de l’hébergeur. | `52c233fb47d2` |
| `scripts/build-site.mjs` · Intégrité du paquet final | Calculer les empreintes des fichiers après génération du manifeste, réécriture des URL et ajout des attributs d’intégrité. | `6d0759e84aea` |
| `scripts/verify-site.mjs` · Transport binaire synchrone | Contrôler les BOM qui peuvent remplacer l’encodage x-user-defined utilisé par le lecteur temporaire. | `465c2a9dd027` |
| `web/coi-serviceworker.js` · Propriété des ressources hors ligne | Installer moteur, UI et catalogue par révision. Les données volumineuses persistent dans OPFS. | `7e4b68421ee3`, `cc006db55533` |
| `web/coi-serviceworker.js` · Installation atomique et reprise | Réessayer les erreurs transitoires avec les mêmes paramètres de vérification. Abandonner l’installation après échec persistant. | `79558fa20833`, `18472161d295`, `99a89dda7587` |
| `web/coi-serviceworker.js` · HTML ajusté par l’hôte | Utiliser le marqueur de révision pour les pages modifiables par l’hôte. Vérifier les autres réponses par empreinte. | `4aa5d3736ecb` |
| `web/coi-serviceworker.js` · Activation entre onglets | Préserver la version lorsqu’une autre fenêtre de jeu est visible. Filtrer les pages du site et gérer l’absence de source lorsque le client n’est pas encore contrôlé. | `1518aa7c7576`, `8bd0ca776dc4`, `f5ddc5fbfd40`, `2cdf46424ab7` |
| `scripts/page.mjs` · Fenêtre native en mode tactile | Préserver le canvas moteur 800 × 600, borner la sélection avec sa bordure et dimensionner via SDL pour garder la correspondance des coordonnées. | `fcc568a2749d`, `2b5020f9512b`, `841b1c1d3726` |

## [0007-ressources-et-catalogues-du-jeu](../../adr/0007-ressources-et-catalogues-du-jeu.md)

| Fichier et symbole | Décision auditée | Empreintes |
| --- | --- | --- |
| `scripts/build-ui-review.mjs` · Revue visuelle hors publication | Versionner le générateur et les contrôles. Garder les captures locales hors Git et du paquet public. | `2c43fdf19c50`, `3d136a6b2110` |
| `scripts/audit/creature-skins.mjs` · Familles d’évolutions | Comparer les octets et les poses des ressources utilisées au sein de chaque famille d’évolution. | `9168306e6f4e` |
| `scripts/audit/ui-languages.mjs` · Périmètre linguistique | L’audit statique traite les textes d’interface. Les identifiants, styles et noms propres sont filtrés. Comparer les captures du rendu pour compléter la vérification. | `38dfc17dc7c8`, `72babf3612d1` |
| `scripts/audit/ui-languages.mjs` · Termes partagés | Relever une traduction incomplète selon les indices de langue du scanner. Accepter les termes partagés lorsqu’ils sont corrects dans les deux langues. | `4a16e67cb02a`, `2f3ec9e82755` |
| `scripts/build-adibou.mjs` · Identifiants de sauvegarde | Conserver les anciens identifiants de niveau 8 dans `compatibilityIdentifiers` après remplacement par Adibou et Adibou royal. | `e0e756e64f18` |
| `scripts/build-adibou.mjs` · Échelle des poses | Calibrer chaque forme sur sa pose debout. Appliquer ce seul facteur aux autres poses, y compris au sol. | `b5f9aeafbf2f` |
| `scripts/build-adibou.mjs` · Registres ERA de Goonk | Lire le registre complet de TUM et ajouter les entrées Adibou dans la couche Goonk. Préserver les données de TUM et les entrées des autres créatures. | `34b040b77ee9`, `20680eed8a69` |
| `scripts/build-creature-combat-profiles.mjs` · Casse des chemins de ressources | Résoudre la casse de chaque segment pour les anciennes ressources WoG selon le contrat du moteur. | `b570b5d4f355` |
| `scripts/build-goonk-attacks.mjs` · Images et cadence des frappes | Garder une silhouette complète et sa bordure douce sur chaque image. Écarter les pixels isolés des poses voisines et respecter les séquences natives. | `181838a0754d`, `f8161ef81912` |
| `scripts/build-goonk-attacks.mjs` · Références des profils d’attaque | Réutiliser les noms v3 dans les profils existants. Recomposer la séquence de la forme solaire en gardant sa durée et les images de déclenchement. | `d7033ca56ec1` |
| `scripts/build-goonk-preview-focus.mjs` · Compatibilité du zoom | Conserver zoom et origine des formes existantes. Décaler les centres courants vers cette origine et dédupliquer les images générées. | `cf08053ae3b5`, `d0da315aeb34` |
| `scripts/build-goonk-progression.mjs` · Couche du mod et recrutement natif | Écrire les ajouts dans le mod Goonk. Les classes de héros dédiées les rendent candidats à la taverne de cette faction. | `59426731f6a1`, `6572cf044908` |
| `scripts/pack-goonk-hd-portraits.mjs` · Portraits fixes du niveau 8 | Conserver les identifiants et l’ordre Adibou puis Adibou royal. Retourner indépendamment chaque cellule afin que les deux silhouettes regardent à droite sans permuter les variantes. | `d8d015e2134c`, `257cc7cd1b20` |
| `scripts/import-ui-native-texts.mjs` · Source des traductions à chaud | Générer les tables depuis les données anglaises et le catalogue français natifs, dont l’archive reste une entrée du générateur. | `0090be9dbcd7`, `a0b69fc20af6` |
| `scripts/import-ancestral-behemoth.mjs` · Import de la créature 238 | Borner l’import à la configuration source contrôlée et générer un overlay distinct du mod d’origine. | `5eeec235e464` |
| `scripts/import-ancestral-behemoth.mjs` · Entrée audio SND | Lire le nom sur 40 octets et les deux bornes DWORD, puis conserver les octets du WAV PCM. | `1dd743d474d4` |
| `scripts/import-divine-phoenix.mjs` · Validation de `252.cfg` | Refuser la génération lorsque les mécanismes de la configuration évoluent, jusqu’à adaptation et preuve du port. | `b9338ec9b480`, `72592f2bb9a0` |
| `scripts/import-tum.mjs` · Superposition des mods de ville | Installer les neuf améliorations dans une seule couche. Le mod `tow-tum` les duplique. | `bff11a19ccb1` |
| `scripts/import-tum.mjs` · Portrait et fiche de la créature 224 | Conserver la palette et l’indice transparent de la frame source. Lire les descriptions multilignes de CRTRAITS avec le parseur de lignes citées. | `2e62660823ef`, `342238c35360` |
| `scripts/import-tum.mjs` · Héritage du Dragon de sang | Reprendre les sons d’attaque et les capacités natives d’âge, de drain de vie et de peur de la créature WoG clonée. | `db0da37c9cfb` |
| `scripts/localize-goonk.mjs` · Langue par défaut du mod | Générer les données en anglais et écrire leur version française sous les identifiants de texte natifs correspondants. | `2cf2094dbcde` |
| `scripts/import-ancestral-behemoth.mjs` · Candidat 212 et index partagés | Écrire un overlay de revue et conserver les sons PCM d’origine. Composer les registres du projet, dont l’index d’identité utilisé pour les résistances et auras, sans écraser ses entrées. | `1dd743d474d4` |
| `scripts/import-ancestral-behemoth.mjs` · Candidat du dragon des abîmes 231 | Isoler la préparation de l’activation. Les entrées SND ont un nom de 40 octets et deux bornes DWORD. Conserver le PCM d’origine. | `1dd743d474d4` |
| `scripts/import-ancestral-behemoth.mjs` · Candidat du dragon Gemme 207 | Conserver le format SND et ses PCM. Laisser inactives les règles dont les obligations sont encore ouvertes. | `1dd743d474d4` |
| `scripts/import-ancestral-behemoth.mjs` · Candidat de l’hydre 245 | Préparer un overlay distinct et garder le PCM du SND avec ses bornes d’origine. | `1dd743d474d4` |
| `scripts/import-ancestral-behemoth.mjs` · Extraction SND | Lire le nom et les deux bornes de chaque entrée en respectant le format SND. Conserver les octets WAV d’origine lors de l’export. | `1dd743d474d4` |

## [0005-contrats-des-parcours-et-du-viewport](../../adr/0005-contrats-des-parcours-et-du-viewport.md)

| Fichier et symbole | Décision auditée | Empreintes |
| --- | --- | --- |
| `docs/ui-audit/component-needs.mjs` · Compositions du catalogue | Les variations réutilisent les règles du jeu existantes. La composition porte la présentation et les actions. | `e3828dd16554`, `dae744def155` |
| `tests/mobile-viewport.test.mjs` · Déplacements fractionnaires | Accumuler les petits gestes après zoom avant leur conversion en pixels natifs entiers. Chaque échantillon arrondi seul peut perdre le déplacement. | `6fe9fb3ba5b8`, `8794e75daee2` |
| `tests/mobile-viewport.test.mjs` · Décalage de surface utile iOS | Ancrer les commandes sur le haut mesuré. Le décalage résiduel du viewport peut appliquer deux fois la zone de sécurité. | `347306f76486`, `f812a675e3e7` |
| `tests/mobile-viewport.test.mjs` · Barre système, clavier et zoom | Réagir à la hauteur de la barre système et du clavier en conservant focus, position de défilement et pincement du navigateur. | `c4bde72a5132`, `b3dea2df7df6` |
| `tests/mobile-viewport.test.mjs` · Redimensionnement au verrouillage | Une notification de taille portrait peut provenir de l’écran verrouillé. Attendre la visibilité et les mesures de la fenêtre du jeu. | `f7f44469c35f` |
| `tests/mobile-viewport.test.mjs` · Ordre des signaux de rotation | Reproduire un signal Safari d’orientation suivi des dimensions valides. La vérification de reprise doit accepter une mesure qui arrive après le premier signal. | `7d88a84559ac`, `569e4ad531da` |
| `tests/mobile-viewport.test.mjs` · Mesures résiduelles après rotation | Vérifier ensemble la hauteur et le décalage de défilement obsolètes du viewport iOS. | `284c35aba140` |
| `tests/mobile-viewport.test.mjs` · Barre d’outils sans événement | La sonde de secours doit capter une hauteur stable quand iOS ajuste sa barre sans émettre d’événement. | `4fa4c5e5c950` |
| `tests/mobile-viewport.test.mjs` · Mesures cohérentes mais hors des limites physiques | Au réveil Android, rejeter une hauteur impossible même quand toutes les mesures disponibles concordent. Vérifier qu’un vrai changement de hauteur de barre est ensuite accepté. | `baf305897929` |
| `tests/game-storage.test.mjs` · Quota d’origine sur Android | Mesurer le quota de l’origine. L’espace libre du terminal ne garantit pas que Chrome autorise une nouvelle installation de cette taille. | `d098e7766093` |
| `tests/game-storage.test.mjs` · Lancement d’une installation complète | Quand aucun octet supplémentaire n’est nécessaire, autoriser le lancement même si le quota a baissé ou si le navigateur ne peut pas le mesurer. | `830185594e0a`, `3e2c8d9b267d` |
| `tests/game-storage.test.mjs` · Première installation sans estimation | En cas de quota inconnu sur mobile, arrêter une installation à froid avant un téléchargement que le stockage peut refuser. | `fb9337523a7f` |
| `tests/battle-siege.test.mjs` · Projection et horizon de dégâts | Mesurer la projection positive en Y de la porte tombée. Pour un seul tir disponible sur trois tours, compter un tour de tir et deux tours de mêlée. | `50e7f1f5e551` |
| `tests/creature-power.test.mjs` · Projection et horizon de dégâts | Mesurer la projection positive en Y de la porte tombée. Pour un seul tir disponible sur trois tours, compter un tour de tir et deux tours de mêlée. | `6a433354eb02` |
| `tests/hero-transition.test.mjs` · Reproduction Huawei | Conserver la provenance du gel reproduit par plusieurs demeures construites et une sélection comportant des identifiants de créatures dupliqués. | `2b99b00d4b2c` |
| `tests/towns-stabilization.test.mjs` · Limites des preuves | Borner l’invariant de santé aux dépendances de ville auditées. Le test des fixtures navigateur s’exécute sous Node sans navigateur. | `ecb57e2a8cc1`, `64fb95f43de4` |
| `tests/tum-browser-fixtures.test.mjs` · Limites des preuves | Borner l’invariant de santé aux dépendances de ville auditées. Le test des fixtures navigateur s’exécute sous Node sans navigateur. | `80a6592243fa` |
| `work/browser-tests/mobile-garrison-native-e2e.mjs` · Portée des preuves natives | Ouvrir la demeure par le moteur dans les deux orientations. Tester une garnison contrôlée d’une carte ordinaire avec une fixture réservée au navigateur. | `795fe88c5d43` |
| `work/browser-tests/mobile-review-spells-native-e2e.mjs` · Ciblage sur la carte native | Isoler les changements de carte dans le navigateur. Centrer sur la case visitable du héros et appliquer l’échelle native de 32 px par case, car l’aperçu arrondit les deux bords. | `00f346bd5283`, `15e4dad266ca`, `385f2614cf69`, `254c593ee8e3`, `fcb35ba2c529`, `526f4b436dac`, `84909ad16e9c` |
| `work/browser-tests/mobile-upgrade-native-e2e.mjs` · Isolation et règle native de combat | Démarrer le vrai WASM dans un profil vierge et vérifier le refus de la commande de triche en combat. | `a2dc4b07e4f7`, `e273eb69af2a` |
| `work/browser-tests/build-goonk.mjs` · Projectiles, carte de démonstration et évolution finale | Garder les projectiles volants et l’éclair séparés des images matricielles de personnages et de ville. Isoler la carte de revue des campagnes et des sauvegardes. Rétablir le dernier rang après régénération de la faction. | `cb331459a404`, `4d03840a413a`, `38c48bcf255c`, `5f188d7f17ac` |
| `work/browser-tests/material-audit.mjs` · Propriété de l’inspection | Garder les inspections dans le harnais de validation hors import public. | `484999dfd5d1` |
| `work/browser-tests/material-screen-cases.mjs` · États de la matrice | Représenter les contrats publics par des instantanés synthétiques et conserver le moteur et les sauvegardes hors mutation. | `5a0fb91d91fc` |
| `work/browser-tests/mobile-dialogs-native-e2e.mjs` · Rejeu du chargement froid | Introduire un seul échec de la requête du moteur avant de vérifier la reprise. | `4a7684825c4f` |
| `work/browser-tests/mobile-refinement-native-e2e.mjs` · Reprise après erreur initiale | Exiger la reprise après une seule erreur du chargement froid du moteur. | `4a7684825c4f` |
| `work/browser-tests/server.mjs` · Source du mod en aperçu | Monter la source de travail du mod même si l’aperçu de test vient d’une version antérieure. | `64a29d206661` |
| `work/browser-tests/silent-audio.mjs` · Silence du test et graphe audio intact | Couper la sortie par défaut sans modifier les réglages utilisateur ni la logique audio du moteur. Réserver l’écoute aux tests qui l’exigent. | `af6ef6a74dbe`, `20ac9ec224aa` |
| `work/browser-tests/static-server.mjs` · Simulation du chemin public et des en-têtes | Déplacer la commande de simulation Pages sous un sous-chemin et ses en-têtes dans la procédure de test du paquet. | `8b841a939569`, `a1890e35e4a4` |
| `work/browser-tests/wog-machine-specialists-native-e2e.mjs` · Trace des machines de guerre | Reconnaître le tir et le soin depuis les actions natives quand l’autocombat masque la troupe active et que le chariot conserve les munitions. | `00b01581888c`, `6bb9ddb708f9` |

## [0006-preuves-natives-et-donnees-era](../../adr/0006-preuves-natives-et-donnees-era.md)

| Fichier et symbole | Décision auditée | Empreintes |
| --- | --- | --- |
| `scripts/era-bridge/amethyst.mjs` · Compilation des définitions Amethyst | Refuser les doublons et les propriétés non traitées. Un adaptateur nommé consomme des clés exactes, cite ses preuves et produit une définition native. Aucun chargement de DLL ni exécution des scripts. | `1868acd239c3`, `368adfff808f`, `4875169b7762` |
| `scripts/era-bridge/banks.mjs` · Entrées et diagnostics de banques | Localiser les erreurs du JSON source, refuser les doublons et demander au consommateur les masques natifs. Le sens de zéro pour l’évolution exige une preuve explicite. | `f595b116e61e`, `dfe1ef905c31`, `e4f58e787d76` |
| `scripts/era-bridge/banks.mjs` · Récompenses avec espace de noms | Émettre une liste d’identifiants et de valeurs si une ressource porte un espace de noms. Le dictionnaire aléatoire du moteur attend des clés sans espace de noms. | `b518362b2464`, `a9dc5b771b4b` |
| `scripts/era-bridge/compatibility/inventory.mjs` · Portée des inventaires source | Inventorier aussi les CFG hors catalogue. Conserver les deux colonnes de demeures et leurs sous-types. Identifier le parseur et le comportement de premier jour sans déduire d’activation ou de validation des propriétés individuelles. | `f6739c0df512`, `0d86417fd358`, `1329f40ec7d9`, `602e1d74d203`, `bd66f1261a33` |
| `scripts/era-bridge/erm-options.mjs` · Limites du compilateur d’options et de définitions | Limiter la compilation aux déclarations d’initialisation inconditionnelles. Rejeter les événements d’exécution et instructions dépourvus de correspondance native vérifiée. | `c4cd2bf2abb4` |
| `scripts/era-bridge/erm.mjs` · Limites du compilateur d’options et de définitions | Limiter la compilation aux déclarations d’initialisation inconditionnelles. Rejeter les événements d’exécution et instructions dépourvus de correspondance native vérifiée. | `de3871da989e`, `34a2840e3e10`, `ca73a1069ceb` |
| `scripts/era-bridge/report-complete-source-scope.mjs` · Inventaires de portée et d’activation | Inclure les artefacts sans CFG et l’identifiant 157 dont la riposte est hors de la plage de nouveaux artefacts. Rapporter séparément les acteurs et options inactifs ou partiellement vérifiés. | `0bf3d54e3870`, `1b953235eed3` |
| `scripts/era-bridge/report-priority-coverage.mjs` · Inventaires de portée et d’activation | Inclure les artefacts sans CFG et l’identifiant 157 dont la riposte est hors de la plage de nouveaux artefacts. Rapporter séparément les acteurs et options inactifs ou partiellement vérifiés. | `053f9e2a154e` |
| `scripts/era-bridge/runtime-policy.mjs` · Registre des services natifs | Accepter seulement les opérations structurées connues. Limiter la régénération aux deux propriétés source. Conserver le plafond par ressource, la taxe par créature et les deux valeurs par défaut de Daily_Res. | `2d178badb891`, `e8694270454f`, `2b5dd33949e4`, `22159743f34d`, `3fd72e072fa5` |
| `tests/era-adventure-recruitment.test.mjs` · Dépendances natives et doublon source | Tester les déclarations natives sans archive facultative. Pour la famille source contenant un doublon de garde, la seconde déclaration produit la valeur vérifiée. | `e3dd9529b9f9` |
| `tests/era-bridge-objects.test.mjs` · Dépendances natives et doublon source | Tester les déclarations natives sans archive facultative. Pour la famille source contenant un doublon de garde, la seconde déclaration produit la valeur vérifiée. | `46c11985de9e` |
| `tests/era-campaign-local-arrays.test.mjs` · Sémantique et exécution ERM | Préserver le comportement ERA de non-fusion du bloc libéré et de la réserve adjacente. Compiler des fixtures temporaires depuis l’AST épinglé et exécuter le noyau natif. | `567138c34ed3` |
| `tests/era-campaign-source-execution.test.mjs` · Sémantique et exécution ERM | Préserver le comportement ERA de non-fusion du bloc libéré et de la réserve adjacente. Compiler des fixtures temporaires depuis l’AST épinglé et exécuter le noyau natif. | `21da27757ad8`, `4841bcb1e093` |
| `tests/era-compatibility-inventory.test.mjs` · Provenance de l’inventaire historique | Reproduire le libellé de version enregistré dans le rapport. Sa valeur ne provient pas de la version des sources TUM testées. | `f6265f9d303d`, `8a0d7471dc53` |
| `tests/era-crexpbon-fearless.test.mjs` · Agrégats d’expérience de troupe | Un zéro additif laisse agir une aura de peur. Le minimum indépendant la neutralise. Le double du lecteur produit des deltas numériques et des tranches booléennes disjointes. | `a1989cc2a6f9` |
| `tests/era-dwelling-flat-health.test.mjs` · Agrégats d’expérience de troupe | Un zéro additif laisse agir une aura de peur. Le minimum indépendant la neutralise. Le double du lecteur produit des deltas numériques et des tranches booléennes disjointes. | `89795bff9fed`, `f9c232939130` |
| `tests/era-dwelling-quarter-damage.test.mjs` · Quart de dégâts sur entier signé | Couvrir les bornes Win32 signées et la troncature vers zéro. Le nouvel intermédiaire en entier 64 bits accepte le produit par 25. | `5270fbade056`, `8cf85dbd8641` |
| `tests/era-source-clone-lifetime.test.mjs` · Frontières des doubles de test | Compiler le sélecteur réellement utilisé et ne doubler que les métadonnées. Le test d’accès au recrutement ajoute des déclarations d’identité et lit les valeurs réelles des gardes. | `2986b6e367f4`, `4dc66b131303` |
| `tests/era-source-recruitment-access.test.mjs` · Frontières des doubles de test | Compiler le sélecteur réellement utilisé et ne doubler que les métadonnées. Le test d’accès au recrutement ajoute des déclarations d’identité et lit les valeurs réelles des gardes. | `fe6630f5e4de` |
| `tests/era-source-vampire-clone.test.mjs` · Contrat de guérison du clone | Compiler le dispatch réel et limiter le double au refus de soin du clone et à la capacité initiale. La preuve porte sur ces contrats précis. | `c6c707328fbf`, `a666a030458f`, `d53b4382ca4e` |
| `tests/fixtures/era-gameplay/henchmen-math/test-math.cjs` · Fixtures autonomes | Conserver la commande autonome de la fixture du compagnon. Les octets WASM représentent un véritable module exportant une fonction sans argument vers `i32`. | `106f1929c493` |
| `tests/wasm-constant.test.mjs` · Fixtures autonomes | Conserver la commande autonome de la fixture du compagnon. Les octets WASM représentent un véritable module exportant une fonction sans argument vers `i32`. | `49986e33fa68` |
| `scripts/era-bridge/objects/bank-extras.mjs` · Éligibilité des sorts de banque | Intersecter les identifiants 0 à 69 admissibles avec les sorts autorisés par la carte. Couvrir un seul tirage par état de récompense. | `f74f23070f6b`, `8e70f2ff054f` |
| `scripts/era-bridge/objects/bank-extras.mjs` · Placement, apparence et génération des banques | Accepter les indices décimaux et conserver le placement natif vérifié en cas d’entrée invalide. Vérifier le DEF et préserver les masques. Traduire la densité en rareté, et la valeur en coût de budget. | `5615f0a15e3b`, `ca051bcc94db`, `9aedbe37fb1a` |
| `work/browser-tests/wog-henchmen-native-e2e.mjs` · Site empaqueté et isolation des gains | Le paquet autorise les domaines de production. Neutraliser les conversions quotidiennes étrangères à la preuve lorsque l’artefact de départ aléatoire affecterait les sept cas de croissance ou d’expérience. | `2f1cbba4b65c`, `716992187a0c`, `b7c51cb37424` |
| `work/browser-tests/wog-henchmen-native-e2e.mjs` · Dialogues différés et héritage des bonus du héros | Attendre les fenêtres de niveau qui peuvent suivre la carte. Observer séparément les effets du héros sur le paysan, puis appliquer les valeurs sources du rang 10 après l’ajout du compagnon. | `7b011bb5f94f`, `119b8352f3db`, `f8381b991a51`, `99b2504a63ac` |

## Reprise C04 après les ports TypeScript

Le contrôle AST de `07dc2371` compte 805 commentaires. Le périmètre
gelé en contient 749 et les sources actives en contiennent 56. Le
rapprochement par empreinte avec le deuxième lot `73da0c08e` trouve
38 occurrences au même chemin, six occurrences uniques déplacées,
onze empreintes absentes et une empreinte partagée. Les nombres
décrivent ce rapprochement entre deux branches de préparation.

- Les trois commentaires du contrat d’affichage de `scripts/page.mjs`
  suivent `scripts/page.mts`. Les deux commentaires sur la division
  signée suivent `tests/era-dwelling-quarter-damage.test.mts`. La
  commande autonome suit `tests/fixtures/era-gameplay/henchmen-math/test-math.cts`.
  Vérifier ces décisions et leurs nouveaux chemins avant de réduire
  la référence.
- Les onze empreintes absentes appartenaient à l’ancien
  `web/coi-serviceworker.js`. Le lot B a remplacé cette source et
  ses preuves couvrent l’installation, la mise à jour et les
  notifications. L’intégrité du paquet est décrite dans
  [l’ADR 0004](../../adr/0004-integrite-du-paquet-web.md).
- `1dd743d474d4` décrit le format SND dans six importateurs. Le
  chemin et le symbole sont requis pour relier chaque occurrence à
  son contrat. Les éventuelles liaisons à des preuves natives se
  vérifient avant toute modification des sources.

Après l’intégration des lots P08/P09, relancer `check-comments.mjs
inventory` sur leur SHA publié et comparer l’empreinte au chemin de
chaque source. Préserver les directives et obligations légales et
rejouer les témoins qui lient un commentaire à une source exacte.

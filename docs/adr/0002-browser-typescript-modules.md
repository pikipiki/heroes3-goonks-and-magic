# ADR 0002 : modules du navigateur écrits en TypeScript

Statut : accepté pour P02, 24 décembre 2026. Reprend l’essai de la branche `pilot/typescript-on-release-20261222`.

## Décision

- La source typée `src/browser/<chemin>.mts` produit `web/<chemin>.mjs`, à la même adresse et avec les mêmes exports. Le chemin suffit : aucune liste de modules n’est à tenir, deux lots parallèles ne modifient donc pas le même fichier.
- `tests/quality/browser-modules.mjs` retire les types avec le compilateur TypeScript, puis applique Prettier. Le `.mjs` émis reste suivi par Git et n’est plus modifié à la main. Le serveur local, la construction du site, le cache hors ligne et les tests continuent à le lire.
- `check:types` lance `tsc` avec `tsconfig.browser.json`, puis refuse un `.mjs` absent ou différent de sa source. Ce contrôle bloque `pages.yml` et `qualify-lot.yml`.
- ESLint lit les types dans `src/browser` et refuse qu’une valeur `any` venue d’une bibliothèque se propage. Les directives `@ts-*` et les modules génériques `declare module '*'` sont refusés.
- L’inventaire suit chaque source avec le contrôle `emitted`. Son module servi doit y figurer comme `generated_reproducible` et rester dans la sélection de couverture.

esbuild ne vérifie pas les types. Le compilateur TypeScript fait les deux travaux avec une seule version épinglée ; esbuild reste réservé aux paquets de `src/ui`.

## Décisions reprises des commentaires retirés

- `native-dialog` : la position de l’icône native est respectée, avec une zone tactile d’au moins 44 px. Les coordonnées sont des points logiques du jeu, sans lien avec la résolution de l’image.
- `army-transfer` : un transfert groupé préserve la destination, réunit les créatures identiques et laisse une créature au héros source quand tout le reste tient.
- `runtime-manifest` : le nom du moteur contient son empreinte. Les données doivent viser ce même moteur.
- `cheat-codes` : les identifiants suivent, dans le même ordre, la liste autorisée par `client/MobileBridge.cpp`.
- `game-text` : Heroes III entoure d’accolades les mots à mettre en valeur. Elles ne s’affichent pas.
- `setup-choice-icons` : les gemmes sont intégrées au module et décodées une seule fois à l’ouverture du salon. Le bouton radio de MUI reste le vrai contrôle.
- `town-action-icons` : les icônes forment une seule famille intégrée au module. Aucune n’arrive en retard à l’ouverture de la ville.
- `town-building-layout` : chaque bâtiment et son nom occupent une zone tactile séparée, avec un écart qui n’appartient à aucun voisin. La place du nom est la même dans toutes les langues, donc changer de langue ne déplace pas les bâtiments.
- `town-building-sizes` : ce sont les dimensions des images Goonk existantes.
- `town/eighth/building-art` : ce module ne contient que des illustrations. Les règles de construction et de recrutement restent dans le moteur.
- `creature-preview-source` : la forteresse publie une seule image vivante, celle de la forme choisie. `previewKey` fait autorité ; les dimensions n’identifient pas une image vivante.
- `hero-transition` : une fenêtre native peut s’afficher avant que son état n’arrive. La vue mobile reste figée jusqu’à l’état et son canvas ; une commande refusée ou sans effet ne la bloque pas. Le recrutement n’envoie que l’image de l’aperçu choisi.
- `creature-combat-traits` et `creature-power` : les statistiques reçues contiennent déjà les bonus publiés par le moteur. Ne jamais appliquer deux fois `PRIMARY_SKILL`, `STACK_HEALTH`, `CREATURE_DAMAGE` ou un rang d’expérience.
- `creature-power` : mêmes facteurs et plafonds d’attaque et de défense que `DamageCalculator` de VCMI. Trois valeurs de référence évitent de traiter une attaque absolue comme un bonus universel. La vitesse ne sert qu’à départager.
- `creature-stack-damage` : lancer un sort consomme l’action. Le meilleur sort, limité en nombre, remplace donc des attaques au lieu de s’y ajouter.
- `creature-exchange-advisor` : le conseil examine dans l’ordre la fusion avec la même créature, l’emplacement libre, puis le meilleur gain net parmi les sept piles. Avec un emplacement libre, la pile la plus faible reste montrée pour situer la nouvelle venue. Le moral, la vitesse de la pile la plus lente et la présence de tireurs comptent aussi.
- `battle-action` : le moteur fournit les libellés et la légalité des actions, y compris les sorts de créature, les soins, les piles larges et les corps. Ne pas déduire une capacité du nom d’une créature et ne pas consommer le hasard du jeu pour prévisualiser les sorts des génies.
- `battle-autocombat` : la commande 44 fixe un état explicite ; la répéter ne peut pas couper le combat automatique. L’intention du joueur survit à une indisponibilité passagère du moteur et à un état périmé.
- `spell-schools` : ordre des onglets mobiles : Tous, Air, Terre, Feu, Eau. Identifiants natifs : ANY = −1, AIR = 0, FIRE = 1, EARTH = 2, WATER = 3.
- `spell-scroll` : hors combat, le livre natif est paginé. Les pages sont réunies dans une seule liste ; la page native n’est rejointe qu’au lancement du sort.
- `battle-scene` : l’image native du combat n’est jamais tournée, aplatie ni reconstruite à partir d’icônes de créatures.
- `mobile-layout` : la zone de combat garde visibles la file d’initiative et toutes les rangées du terrain.
- `battle-siege` et `battle-siege-gate` : les fortifications restent droites. L’état natif des murs décide des brèches, les tours natives gardent l’identité de la ville. Un pont détruit ou baissé se trouve du côté des assaillants.
- `battle-guidance` : les cases accessibles viennent du moteur, qui connaît la tactique, la vitesse, les obstacles, les piles larges et les portes défendues. Le repère de la créature active reste à ses pieds.
- `battle-floor` : les repères au sol ne servent qu’à choisir un ordre. Ils sont absents pendant une animation et en combat automatique.
- `spell-targeting` : annuler d’abord le sort dans le combat natif, puis attendre l’état qui fait autorité. Ne jamais envoyer un ordre de créature ou d’équipe tant que le moteur vise encore un sort.
- `image-outline` : la silhouette teintée est gardée en mémoire par image, puis étendue de quelques pixels d’écran.
- `touch-geometry` : les mesures sont en pixels CSS. Elles ne suivent ni la résolution du canvas ni l’orientation précédente. Safari peut annoncer `detail = 0` pour un clic tactile : seule une paire d’appuis complète active un contrôle au doigt, et un clic du clavier reste valable.
- `autosave` : la sauvegarde demandée quand la page passe en arrière-plan est faite au mieux. Le cycle de dix secondes reste la référence.
- `download-fetch` : seuls les échecs passagers d’une lecture sont retentés. Un refus définitif du serveur reste visible.
- `timed-wait` : le signal d’attente est gardé dans le module, car WebKit peut perdre un signal que rien ne référence.
- `hosted-match-request` : l’hébergeur peut renvoyer une erreur de passerelle ou retenir la première demande pendant son réveil. À réserver aux lectures et aux demandes que le serveur peut recevoir deux fois sans risque.
- `scenario-preview` : les vignettes encodées du catalogue sont lues pendant l’ouverture du salon. Chaque image paresseuse se décode elle-même, pour ne pas garder des centaines d’images décodées en mémoire.
- `temporary-assets` : les fichiers lus en continu se rechargent, donc leur mémoire est plafonnée. Le reste va au moteur, aux animations de combat et au son sur iPhone. Un téléchargement d’avance ne retire jamais un fichier utilisé par le jeu, et cette place est revérifiée après la réponse.
- `temporary-assets` : seules les archives `.lod` et `.snd` sont lues par blocs. Les lectures d’une même archive se suivent, car un hébergeur sans `Range` renvoie le fichier entier, qui sert alors à tous les blocs.
- `temporary-asset-transport` : une tranche qui commence par une marque d’ordre des octets (BOM) est décodée comme du texte. Elle est relue avec un octet de plus au début.
- `asset-cache` : tout le catalogue est vérifié avant la première écriture. Les écritures en cours se terminent avant l’enregistrement des fichiers vérifiés, même après un échec.
- `castle-hd-portraits-data` et `faction-hd-portraits-data` : dans chaque planche, les créatures suivent l’ordre du recrutement, évolutions comprises. Les planches de faction ont trois colonnes. Celles du huitième niveau montrent la créature puis son évolution.
- `goonk-hd-portraits` : les planches Goonk sont chargées au démarrage. Celles des autres factions le sont à la demande.
- `loading-state` : l’écran de chargement dessiné par le moteur reste visible. Seule sa zone d’état, qui ne réagit pas au toucher, est couverte. Les commandes de secours ne s’affichent jamais au-dessus d’un chargement. `GAMEPLAY` peut précéder la première fenêtre utilisable : les commandes restent absentes jusque-là, puis une vraie fenêtre d’information ou de tour redevient utilisable.
- `recruitment-batch` : la confirmation et le résultat partagent la même liste et les mêmes actions. Un appui envoie une seule transaction native ; les états reçus servent seulement à la constater. La barre d’actions MUI appartient au panneau. Ne jamais sortir un élément React de la racine du contenu, car le rafraîchissement suivant doit pouvoir le démonter.
- `town-building-crops` : les cadrages sont calculés à l’avance à partir de la transparence des images. Le jeu n’analyse aucun pixel et ne charge aucune image de plus.
- `town-building-names` : les noms viennent des tables de Heroes III et des catalogues français d’origine. Une troisième évolution garde l’identité de son bâtiment source.
- `spell-icons` : les icônes décodées restent en mémoire entre deux ouvertures du livre.
- `scenario-title` : d’anciennes cartes ont un titre russe en Windows-1251, sans le signaler. Le moteur le transmet en Latin-1.
- `creature-portraits` : les créatures sans planche détaillée utilisent l’atlas natif. La taille affichée est gardée en mémoire, car la mesurer à chaque image force un calcul de mise en page.
- `game-mount` : la bibliothèque OPFS construit toujours ses dossiers. Seul le montage de démarrage regroupe les fichiers du jeu et réutilise les accès de la première liste.
- `lazy-assets` : VCMI lit ses fichiers de façon synchrone. Ils restent sur le disque et seuls de petits blocs exacts entrent dans un cache borné. Un octet placé en tête empêche le navigateur de décoder un bloc binaire comme du texte. Les lectures anticipées se font une par une, pour ne pas multiplier la mémoire utilisée sur iPhone. La lecture des octets est vérifiée avant de remplacer un fichier.
- `game-storage` : le nettoyage hors ligne reste dans le dossier du jeu, car un hébergement peut servir plusieurs sites. Il attend la fermeture de tous les onglets du jeu. Au retour sur une page gardée en mémoire, seul un vrai changement des fichiers la recharge.
- `mobile-render` : la vue tactile lit le canvas après son affichage, donc Safari ne doit pas l’avoir effacé. Pendant une rotation, la surface n’est remplacée qu’une fois la taille stable.
- `audio-recovery` : reprendre le contexte audio de SDL, sans en créer un second ni changer le choix du joueur. Sans la catégorie `playback`, iOS suit le bouton silencieux. La reprise est appelée dans le geste, avant toute attente.
- `locale-state` : tous les exemplaires du module, même chargés avec une autre version d’adresse, partagent une seule langue et un seul observateur. Deux observateurs qui traduisent en sens opposés bloqueraient la page au changement de langue.
- `i18n` : la première entrée du catalogue est le libellé de référence ; un synonyme ajouté ensuite ne la remplace pas. Les correspondances sont réservées dans le texte d’origine, de la plus longue à la plus courte. Un texte déjà traduit ne repasse jamais par une autre règle. Le choix de la langue est immédiat et n’attend pas le catalogue.
- `resources` : l’ordre des quantités suit le registre du moteur, pas des identifiants fixes. Une icône vient d’abord du mod propriétaire de la ressource, avec les mêmes entrées que les portraits.
- `mobile-press`, `menu-press` et `battle-controls` : un appui agit au relâchement et garde sa cible d’origine, même si une sauvegarde ou un nouvel état change la page. Le clic tardif du navigateur ne peut ni agir deux fois ni atteindre un autre bouton. D’anciens iOS envoient ce clic avec `detail = 0` ; un clic du clavier reste valable après sa touche.
- `menu-press` : le clic tardif de l’ouverture peut viser le dialogue qui vient d’apparaître. Un bouclier de 900 ms l’arrête, et le prochain appui le lève. Les champs de formulaire gardent leur comportement normal, sans laisser sortir leurs événements du menu.
- `runtime-scheduling` : les sauvegardes sont regroupées et écrites l’une après l’autre, sans bloquer le moteur. Une sauvegarde automatique n’écrit que son propre fichier. La suppression ne touche que la sauvegarde automatique solo, pour qu’un onglet ancien ne remplace pas les autres. La copie en ligne n’a lieu que si elle est configurée.
- `hero-movement` : les points de déplacement sont ceux du moteur, pas une estimation en cases. Un seul observateur suit la navigation, au lieu d’un par état reçu.
- `troop-deployment` reste en `.mjs` : le contrôle de la bibliothèque commune refuse son bouton natif, et la fabrique commune changerait l’apparence des cases. Le propriétaire doit choisir.
- `dialog-opener` : un panneau rend le focus au bouton qui l’a ouvert, seulement si ce bouton est encore dans la page.
- `boot-screen` : sans plan de téléchargement connu, la barre se cale sur une taille de secours. Elle n’annonce jamais 100 % avant l’affichage réel du menu natif. Le message de démarrage ne couvre pas les commandes une fois la partie commencée. La vue apparaît après une fenêtre native valide et deux images du navigateur, pour laisser le rendu mobile prendre le relais.
- `material-select` : le champ natif reste le pont vers les commandes. MUI possède la liste visible, ses choix, le focus et le clavier.
- `commander-tree` : consulter l’arbre reste local. Seuls les choix que le moteur déclare sélectionnables préparent une montée de niveau. La confirmation reste dans la barre d’actions du dialogue.
- `online-login` : ses écouteurs sont posés avant ceux de SDL, qui annuleraient la saisie de texte.
- `session-recovery` : la reprise n’a lieu qu’au démarrage. Revenir sur une partie en cours n’envoie jamais d’ordre de chargement. Elle passe avant la sélection par défaut du salon. La liste native a déjà lu les en-têtes : une sauvegarde illisible ou incompatible est ignorée. Une erreur de chargement peut être une fenêtre native ; seul un vrai état de partie termine la reprise.
- `lobby-map-request` : un salon rouvert n’a pas encore de carte choisie. Demander sa carte par défaut évite d’attendre un état qui ne viendrait jamais. Les règles WoG sont rétablies une par une, après chaque accusé de réception, pour qu’un état simultané n’écrase pas les précédentes.
- `lobby-choices` : les contrôles restent montés entre le choix du joueur et la réponse du moteur. Seuls la liste et le texte des options changent leur composition, jamais l’état coché ou occupé.
- `online-lobby` : ce panneau écrit lui-même le français et l’anglais. Les noms de joueurs et de scénarios ne passent pas par la traduction automatique.
- `hosted-match-create` : une création relancée garde le même tirage et le même identifiant de demande, pour ne pas créer deux parties.
- `hosted-join` : Safari peut refuser l’ouverture d’une WebSocket pendant qu’une autre demande HTTP vers le même serveur est en cours. Les lectures en arrière-plan sont donc annulées avant de demander l’accès. Après un échec, le bouton reste inactif le temps que le moteur publie sa déconnexion.
- `hosted-alerts` : l’autorisation des notifications est demandée pendant l’appui du joueur. Une lecture qui échoue laisse l’état des alertes inconnu, et le joueur peut réessayer.
- `hosted-join-field` : le navigateur livre lui-même l’appui, même si le clavier change la taille de l’écran.
- `town-recruitment` : les zones natives décident des recrutements possibles, y compris pour les rangées ajoutées par un mod. Chaque panneau est copié à part, pour que la page mobile se réorganise sans étirer l’image.
- `town-services` : les achats et les renseignements visibles suivent les règles et les réponses du moteur.
- `town-portrait` : les ancres décrivent des bâtiments entiers, posés sur une ligne commune à chaque terrasse. Une image native reste entière dans sa terrasse et dans sa zone tactile.
- `spellbook` : la fermeture du livre et la fin du ciblage peuvent arriver avant la mise à jour du mana. Le sort candidat est gardé pendant les états de combat. Un livre rouvert sans dépense de mana confirme une annulation, et le dernier sort réussi ne change pas.
- `creature-advice-dialog` : l’échange de héros et les écrans de recrutement partagent ce dialogue. Un appui à côté ne le ferme que si le geste a commencé après l’ouverture ; `closedby="any"` le fermerait avec l’appui qui l’a ouvert.
- `install` : le worker OPFS transmet le message du navigateur sans le nom de son `DOMException`. Le message sert donc aussi à reconnaître un stockage indisponible.
- `battle-vertical` : le plateau natif est projeté, avec ses règles et des images droites. La marge d’herbe du bas est réservée au compteur de la dernière pile. Seules les positions d’animation sont interpolées, jamais l’état du jeu ni les cibles. La grille dessinée est gardée tant que les cases et leur occupation ne changent pas. Un nouveau combat efface les poses.
- `hosting-bootstrap` : le premier contrôle d’isolation attend l’installation et la prise de contrôle du service worker avant de recharger. L’entrée reste à la racine du site, avec un repli MUI chargé à la demande. Le témoin compare le fichier public à l’empreinte de sa révision publiée.
- `scripts/copy-public-tree` : la construction réécrit ses fichiers pour le cache. Les liens sont donc remplacés par de vrais fichiers, pour ne jamais modifier les sources.
- `scripts/wasm-constant` : la lecture est limitée à une fonction qui renvoie une constante i32, sans variable locale. Elle donne la version de l’ABI sans démarrer le jeu.
- `scripts/asset-packs` : chaque fichier garde son chemin, mais des octets identiques ne sont publiés qu’une fois par type. Les paquets gardent l’ordre des fichiers voisins, pour le mode temporaire. Les doublons ne sont retirés qu’à l’intérieur d’un paquet.
- `scripts/script-policy` : la politique n’autorise que les chemins des fichiers publiés, sur les origines nommées dans la configuration.
- `scripts/verify-asset-transports` : chaque fichier publié est relu après l’empaquetage, avec un seul tampon de 4 Mio et seize fichiers ouverts au plus. Le navigateur ne fait aucun travail de plus. Les portraits et les cartes utilisent une adresse directe même quand l’installation lit un paquet : cette adresse est donc vérifiée à part.
- `scripts/era-bridge/resources` : certaines descriptions de CRTRAITS contiennent des guillemets ouverts et des retours à la ligne. Une créature est donc reconnue par l’ordre des lignes qui portent 21 nombres. CRANIM a deux lignes d’en-tête puis une ligne par créature : une ligne abîmée est une erreur, jamais une créature sautée.
- `scripts/era-bridge/def-frame` : le jeu réserve deux images avant les créatures numérotées. Le nom des images de TUM contient aussi le numéro ERA, donc un nom différent est refusé.
- `scripts/era-bridge/objects/bank-guard-slots` : les emplacements d’origine des gardes sont conservés même si les premiers sont vides. En combat, le jeu serre les troupes : la largeur et la position suivent donc le rang réel.
- `battle-losses` : l’estimation est une annotation du canvas, pas un contrôle. Elle ne change ni les images natives, ni le cadrage, ni les zones tactiles. Le moteur a déjà simulé chaque sort sur chaque cible permise. Un soin ordinaire rend des points de vie sans ranimer de créature : l’affichage indique donc des PV, et une résurrection le nombre réel d’unités.
- `battle-loss-layout` : l’estimation reste collée au compteur de sa pile, sans bulle détachée. Le rectangle du compteur vient du rendu natif ou de la vue verticale, jamais du sens de la créature animée. Les places voisines sont attribuées ensemble, pour qu’une première étiquette ne prenne pas la seule place de sa voisine.
- `battle-dual-view` : la caméra de suivi garde les dimensions natives, soit une case d’au moins 44 pixels CSS de large. Elle s’éloigne tout de suite quand un tir commence : une transition ne doit jamais couper le tireur ni la cible, même si la caméra bougeait encore. Sa place reste réservée sur une grande tablette en portrait. Une créature touchée se reconnaît au centre de son image, pas à ses pieds, pour distinguer deux rangées voisines.
- `rail-chrome` : une seule sortie, à côté des ressources du royaume. La commande native reste sur son écran d’origine, donc reconstruire un panneau ne laisse jamais un ancien bouton actif.
- `modal-boundary` : quand MUI déplace un panneau dans son dialogue, l’emplacement d’origine reste son parent logique. MUI seul gère le fond, le piège du focus, son retour et l’empilement des dialogues.
- `army-panel` : la liste des troupes garde la même forme quand une troupe est choisie ou séparée.
- `recruitment-hall-rows` : en portrait, la salle montre toujours deux familles complètes, quelle que soit la faction ou la barre du navigateur. Une rotation change la hauteur des lignes ; la liste revient au même endroit.
- `hero-equipment` : la silhouette est décodée pendant le démarrage, avant la première ouverture de l’équipement.
- `exchange-receipts` : une fenêtre de garnison répond à une question du serveur par son bouton OK. L’action 1 appuie dessus et envoie la réponse. L’action 93 ferme la fenêtre sans répondre, et le joueur reste bloqué.
- `army-panel` : choisir ou scinder une troupe ne change jamais la taille ni la place des cases.
- `recruitment-families` : le point de la liste reste le même quand une rotation change la hauteur des lignes. En portrait, deux familles entières restent visibles, quelles que soient la faction et la barre du navigateur. Le portrait s’adapte à la place restante.
- `ui/contracts` : les actions générales appartiennent à une barre d’actions. Les onglets, les choix, les quantités et les actions d’une ligne restent près de leur contenu. Chaque adaptateur déclare les vraies limites de son écran, et les commandes restent aux gestionnaires natifs.
- `ui/navigation` : la commande d’échange reste disponible dans le menu MUI entre deux états natifs. L’y ranger ne doit pas faire déplier la barre au rafraîchissement suivant.
- `ui/scroll-anchor` : la vue d’un formulaire reste stable quand ses disponibilités ou ses messages changent. Le focus tactile natif peut déplacer la liste après l’événement, surtout avec WebKit. Glisser ou tourner la molette annule l’ancrage, et aucun geste de défilement n’est bloqué.
- `ui/battle-controls` : les commandes gardent leurs gestionnaires natifs. Les actions secondaires utilisent le même menu « Plus » que les autres barres compactes.
- `town-building-summary` : les cartes de bâtiments partagent des libellés de fonction, jamais des extraits de description.
- `tavern-portraits` : la boîte CSS du portrait ne change pas. Seule la surface de dessin suit la densité de l’écran.
- `dialog-presentation` : les décisions restent dans le moteur. Le dialogue DOM présente les composants natifs et envoie les appuis à leurs coordonnées logiques du moment. La dernière fenêtre de récompense suit le dernier paquet d’état du script : une attente de 120 ms évite de montrer la carte entre les deux. Le texte et le défilement restent en place pendant le trajet d’une réponse. MUI possède les contrôles, et la copie de l’image native garde les canvas réellement affichés. Le défilement est rendu une fois l’en-tête et les actions MUI à leur taille finale, sinon l’ancrage du navigateur le décale.
- `creature-recruit-advice` : le conseil concerne une créature qui n’est pas encore dans l’armée du héros en visite. Une troupe déjà présente ne reçoit jamais cette comparaison.
- `creature-presentation` : l’animation, le choix de créature, le focus et la quantité restent en place pendant une mise à jour du moteur. Remplacer le panneau viderait les images pendant une trame et ferait clignoter l’écran sur mobile. La galerie des familles garde sa liste et sa sélection.
- `ui/creature-overview` : une seule composition sert à l’inspection et à l’achat. Le canvas natif et les commandes gardent leur propriétaire quand la disposition change.
- `ui/purchase-context` : une seule bande de ressources, sans action, faite avec les images déjà chargées du royaume. Un écran d’achat n’ouvre jamais une fenêtre de ressources. Seule la bande native est observée, jamais sa copie. Un titre court partage l’en-tête compact : sa largeur est mesurée avec la vraie police, sans la deviner par la langue. Une liste ouverte cache parfois toute la page aux aides à la lecture : l’écran d’achat garde alors sa mise en page. Seul un dialogue caché rend son en-tête inactif. La barre des dialogues et les en-têtes partagent le même rappel des recrues.
- `scripts/era-bridge/roster8/sulfide-source` : ce lecteur accepte seulement la configuration relue de la créature 339. Il n’active rien et ne prouve pas son comportement dans le vrai moteur.
- `scripts/era-bridge/compatibility/erm-inventory` et `erm-tokens` : ce relevé n’exécute jamais un script ERM. Une commande commence une ligne ou suit une autre commande. Un texte entre accents circonflexes peut contenir des points-virgules, des retours à la ligne et de fausses commandes. Le fichier est lu octet par octet, car les paquets mélangent plusieurs encodages : sinon deux blocs différents pourraient avoir la même empreinte. Une preuve porte sur le code exact, jamais sur un nom de fonction, et deux couvertures partielles ne font pas une couverture complète.

## Hors de ce lot

Les workers, Node et React demandent leurs propres configurations, à créer avec leur premier module. `tsconfig.browser.json` ne contient que les API du DOM. Les scripts de construction ont `tsconfig.scripts.json`, avec les API de Node 22 : une source `src/scripts/X.mts` écrit `scripts/X.mjs`, et les commandes existantes ne changent pas.

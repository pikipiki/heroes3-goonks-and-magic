# Quatre lots WoG et ERA en partie classique

Base locale et publique `1d5f512a`. Run Pages `50376371114` réussi. Codex intervient sur ce lot de gameplay. Les phases TypeScript et les modifications locales déjà présentes dans le workflow Pages, l’audit UI et les anciennes fiches restent distinctes. Les scripts ERA/WoG fournis dans `work/era-gameplay-reference` servent de référence.

- Espionnage WoG, dont formation, infiltration, renseignements, sabotage et autres actions du script 20.
- Marché du temps, Académie de combat et École de magie, scripts 69, 62 et 50.
- Combats karmiques, tir perforant et visites à distance de Sorcellerie I, scripts 40, 19 et 55.
- ERA Scripts, chasse aux primes 725, IA entraînée 731, IA en équipe 734, mines limitées 755, butin des monstres 768 et 769, capture des machines 737.

Enregistrer les options indépendantes et leurs effets au niveau de la partie. Rejouer les comportements du moteur, les options et les écrans en français et anglais sur Chromium et WebKit. Exécuter Ninja en natif sans Docker, sous garde mémoire avec deux tâches maximum, puis publier tous les commits en un push groupé sur Pages. Aucun nouveau déploiement.

Premier travail sur le catalogue versionné et le parcours de montée de niveau du héros pour l’option ERA 731. Le script fixe une chance de 0, 25, 50, 75 ou 100 % selon la difficulté et six issues pondérées selon la classe d’origine.

## Premier point de contrôle

L’option 731 est branchée à la montée de niveau serveur et le contrôle C++ autonome a passé les six tirages et les seuils de difficulté. Les unités Emscripten `CGameHandler.cpp` et `NewTurnProcessor.cpp` compilent avec le premier raccordement des IA. L’option 734 transfère les ressources en fin de tour à la prochaine IA active de la même équipe, en parcourant les couleurs dans l’ordre d’origine.

La capture 737 suit le transfert d’artefacts d’une victoire ordinaire après application des pertes. Le panneau des machines donne accès à la destruction via un dialogue de confirmation natif. L’option 755 initialise une réserve lors de l’apparition d’une mine, décompte les jours de production et rend la mine épuisée neutre et bloquée. Les réserves passent par le paquet d’état serveur et les libellés de survol sont dans les catalogues natifs. Ces derniers changements de moteur et d’UI restent à compiler et à éprouver, notamment la perte, le remplacement et la reprise de partie des machines et les interactions des mines avec le mithril et les Semaines des monstres. Le calendrier s’appuie sur le dernier versement de la mine avant fermeture.

Le compteur de contexte restant n’est pas exposé. Les autres modifications du checkout restent hors lot. Prochaine action, valider la compilation ciblée et les options, puis porter le butin de 768 et 769 via le chemin des récompenses de combat. Les trois lots WoG et la chasse aux primes restent à faire. Aucun commit ni déploiement.

## État après le raccordement des récompenses et du Marché

Les unités moteur modifiées pour les IA, les mines, les machines et les récompenses neutres ont compilé en natif sous garde mémoire. Les options 768 et 769 sont raccordées à la fuite, la victoire et, pour les artefacts, au ralliement. Les plans de tests en partie et le retour de la demande d’accord pour fouiller restent à vérifier ou à compléter. Les mines épuisées gardent leur apparence et leur identifiant sur la carte, avec état bloqué et libellé propre. Le déclencheur du transfert de ressources 734 est la fin du tour du donneur.

Le Marché du temps utilise le tarif du script exécuté de 2 000 pièces d’or et 500 points de déplacement. Une confirmation accompagne l’oubli. La perte d’une maîtrise suit le paquet natif de retrait d’une compétence. Le placement ajoute un remplacement de 10 % sur les objets éligibles, sous réserve des cases accessibles. La compilation ciblée du Marché a été lancée après les derniers branchements. Les nouvelles règles de cette session sont limitées aux parties hors campagne.

Prochaine action, terminer le parcours du Marché et raccorder l’Académie et l’École. Les scripts de combat, les visites à distance, l’espionnage et la chasse aux primes restent ouverts. Aucun commit ni déploiement.

## État du 19 décembre

Le Marché, l’Académie et l’École compilent dans les unités serveur ciblées. Les objets d’origine sont identifiés par la correspondance de cartes WoG (Académie 63/32, École 63/62). L’état contient les offres quotidiennes, les achats de chaque héros et les règles de copie des parchemins. Les dispositions natives de dialogue sont à valider dans le jeu. Le remplacement de lieux garde la dernière occurrence de la famille dans le cas des écoles et de l’Académie, et vérifie l’occupation de l’empreinte sur la carte.

La visite à distance de Sorcellerie I passe par un paquet authentifié et un dialogue de confirmation. Le client et le serveur partagent le contrôle de portée stricte, la visibilité, le niveau Expert et la protection des cases gardées. Les unités du lien client ont compilé. Une adaptation du sous-type de composant a été appliquée au serveur et la recompilation ciblée est en cours. Le parcours de l’IA et les variantes du script restent à comparer. Les combats karmiques conservent le compteur par héros, installent une graine de combat réutilisée lors d’une reprise du résultat automatique et rejoignent la phase qui suit Tactique. Les renforts neutres suivent le marqueur natif des troupes sans slot d’armée pour conserver le calcul d’XP sans affecter l’armée d’aventure. Le tir perforant utilise des bonus de partie, le calcul de défense du moteur et un hit secondaire. Le résultat de compilation ciblée se trouve dans `/tmp/goonk-four-piercing-objects-2.log`. Les contrôles natifs et navigateur à partir du moteur lié restent à exécuter.

Prochaine action, terminer le port de l’espionnage et de la chasse aux primes, puis stabiliser la compilation, les tests et les cas d’interaction entre options. Aucun commit ni déploiement.

## Espionnage, chasse aux primes et attente de compilation

Les ordres d’espionnage sont accessibles depuis Reconnaissance en interface classique et dans l’onglet Compétences sur mobile. L’état serveur conserve l’entraînement, le trajet, le rang et les opérations du jour. Le menu suit les branches effectivement appelées par le script fourni pour les rangs de Reconnaissance. Les opérations couvrent le renseignement, y compris les ressources selon la discrétion du rapport, les bâtiments et les sorts de guilde, le vol de ressources et de parchemins, le sabotage et les actions en garnison ou dans les logements. Chaque opération repasse par les contrôles de propriétaire, de jour, de rang et de cible. Le contre-espionnage utilise la place unique et le bonus de détection du script.

La chasse aux primes ajoute la réactivation de couleurs libres via un état répliqué et l’interface IA native. Le code suit le délai, le tirage, les conditions d’emplacement, le budget d’armée, l’expérience, les primes, les annonces et le recrutement après victoire. Une prise de ville libère la patrouille et transforme les bandes en faction. Les bandes disparaissent quand les factions ordinaires sont départagées. Les points à vérifier comprennent l’autorisation des commandes IA dynamiques et la reprise de partie après l’ouverture d’une nouvelle couleur.

La demande de confirmation pour le butin neutre peut être réactivée via la minicarte native. Le clic avec Ctrl sur une machine équipée et la commande mobile partagent la confirmation de destruction. L’IA de Sorcellerie I tente une visite admissible par héros au début de son tour. Son déclencheur d’origine dépend du ciblage de l’IA sur la carte.

La compilation WebAssembly après ces changements reste à faire. Le swap mesuré pendant l’intégration est monté à 8 043 Mio, au-dessus du seuil de lancement de 7 Gio, malgré 53 Gio de disque disponibles. Aucun nouveau contrôle lourd n’a été lancé depuis cette mesure. La porte des commentaires C++ passe et la comparaison des catalogues a confirmé 54 entrées et leurs paramètres avant le dernier ajout de la chaîne de trajet. Le test autonome des nouvelles formules passe avec le compilateur local. Le bac à sable a refusé la priorité du petit test local, donc lancer sa version ASan/UBSan sous garde avec la compilation. Prochaine action, attendre que le swap soit inférieur à 7 Gio, réessayer les unités modifiées sous garde, puis lier et tester. Aucun commit ni déploiement.

## Reprise de la compilation

Sur consigne du propriétaire, le lancement se décide à la pression mémoire normale du Mac. Le garde-mémoire conserve son arrêt à 9 Gio de swap, le plafond de 4 Gio pour la commande et la limite de deux tâches. La compilation incrémentale complète a démarré à 00 h 20 avec une durée bornée avant 00 h 47, de façon à réserver dix minutes d’inactivité avant les tests de nuit de 1 h.

Toutes les unités ciblées ont passé la compilation Emscripten après correction des déclarations et inclusions. Le contrôle final de l’exécutable est en cours. Les preuves navigateur sont préparées avec un petit scénario de partie classique de test. Il couvre la présence du bouton Espionnage, les statistiques du tir perforant, l’ouverture d’une visite à distance et l’oubli d’une compétence au Marché en français et anglais. Les tests de parcours doivent encore être exécutés avec le moteur nouvellement lié. La publication groupée reste en attente.

## Contrôles locaux

Le moteur complet et les deux liens incrémentaux suivants ont réussi avec Ninja sans Docker. La porte C++ passe avec 9 exécutables autonomes sous ASan et UBSan. Le contrôle des commentaires conserve 1 474 commentaires existants sans ajout. Clang-format passe sur les nouvelles sources et les en-têtes ERA concernés. Les trois suites DOM ciblées passent avec 22 tests. Le changement de langue rafraîchit maintenant les ordres d’espionnage dans la fiche déjà ouverte. Le bouton de destruction conserve son propre focus quand la fiche des machines est rafraîchie.

La première prévisualisation avait omis l’origine locale dans la configuration prévue du site. Une fois cette origine renseignée, le jeu démarré a signalé un Marché du temps connu des fichiers mais absent de la liste de chargement du mod. Le registre de décorations et la correspondance des cartes WoG sont maintenant branchés. Le parcours navigateur est en cours de reprise avec cette correction. Aucune publication.

## Point d’arrêt avant les tests de nuit

La seconde prévisualisation chargée a confirmé le tir perforant et l’ouverture de l’espionnage sur Chromium en anglais. Le geste suivant ouvrait une fenêtre native sans la confirmation attendue de Sorcellerie. Le test utilisait le milieu d’une case supposée, alors que le bord de la vue peut déjà être au milieu de la première case. La coordonnée de test est corrigée et doit être rejouée avec le Marché, puis sous WebKit en français. L’analyse C++ complète a été interrompue par sa limite de durée. Ses résultats partiels sont dans `/tmp/goonk-four-cppcheck-findings.log`.

Les commandes lourdes se sont arrêtées avant 00 h 47 pour préserver les dix minutes d’inactivité demandées avant les tests de nuit. Les quatre lots restent ouverts. La prochaine action est de reprendre le parcours navigateur sous garde après ce créneau, traiter le résultat de Sorcellerie et valider les parcours restants avant l’archivage du moteur, le commit et la publication groupée.

## Préparation des vérifications après le créneau de nuit

Le scénario navigateur confirme désormais la visite de la Pierre de connaissance et compare l’expérience du héros ainsi que ses points de déplacement. Après l’oubli au Marché, il vérifie un achat de caractéristique et le débit d’or à l’Académie en anglais et à l’École en français. Les deux cartes de test se génèrent à partir des modèles du mod. Le rejeu complet de ces parcours reste à faire.

Les quatre alertes de copie de Cppcheck dans les nouveaux en-têtes ont été traitées. Le serveur compare désormais aussi le rang et l’emplacement du parchemin sélectionné lors d’un achat, après avoir recalculé les offres au moment du paiement. Les vérifications limitées de syntaxe JavaScript, Prettier, clang-format, des paramètres des libellés bilingues et des commentaires C++ passent. Le moteur existant est antérieur à ces changements. Recompiler et rejouer avec `VCMI_WASM_JOBS=2` et le garde-mémoire en lançant `bash /tmp/goonk-four-replay-after-night.sh` après la fenêtre réservée. Aucune publication.

## Chasse aux primes avant la reprise native

La lecture du client a révélé que le drapeau de fin silencieuse arrêtait la partie de tous les joueurs quand une bande se dispersait. La disparition envoie maintenant la défaite ordinaire de la seule couleur bandit. Le script d’origine confirme le choix de la première couleur libre, le renouvellement des 127 jours lors d’une apparition, la révélation de la bande aux autres joueurs à leur tour et les tirages de sorts de combat calculés selon la Connaissance et la Sagesse. Ces règles sont maintenant raccordées. La réutilisation d’une couleur qui avait participé à la partie puis été éliminée reste à traiter.

Le test autonome des nouvelles formules de sorts est passé sous ASan et UBSan avec la priorité 10 vérifiée. Le scénario navigateur anglais démarre avec une graine de jeu fixe et vérifie l’annonce d’une prime, son montant, puis le passage au jour suivant après le tour de la nouvelle IA. Les deux cartes se génèrent et le contrôle de syntaxe passe. L’exécution de ce scénario, la destruction de l’ultime bande et sa reprise depuis une sauvegarde restent à vérifier avec le nouveau moteur.

## Réactivation et sauvegarde des bandes

Le choix reprend désormais en priorité une couleur inactive, y compris celle d’une faction éliminée sans ville ni héros. Le passage à la bande crée une équipe indépendante, réinitialise son brouillard et retire l’ancienne affectation de joueur dans le lobby. Le client remplace le contrôleur d’aventure uniquement à l’activation et reprend la même IA après chargement. Le scénario navigateur enregistre puis recharge une partie après l’annonce et vérifie que la couleur bandit reste contrôlée par l’IA, que la partie avance et que l’annonce ne se répète pas. La compilation et le parcours restent à exécuter. Le cas d’une couleur qui avait un joueur dans la partie initiale nécessite un témoin natif distinct.

À 01 h 07, la pression mémoire était normale et un calcul Python du projet Neutral, PID 89963, utilisait plusieurs cœurs depuis 01 h 05. Aucun travail lourd n’a été relancé ici. Le prochain contrôle de disponibilité doit repartir de l’état vivant du processus et des calculs de nuit, puis relancer le moteur avec les limites déjà convenues.

## Fidélité des missions d’espionnage

Le script WoG retente le tirage complet, risque compris, quand le bâtiment choisi pour un sabotage ne se trouve pas dans la ville. Le moteur suit maintenant ce comportement et interrompt les tentatives dès un échec ou une découverte. Le témoin autonome couvre une découverte après un premier bâtiment absent et le cas de vingt et une tentatives sans bâtiment. Il passe sous ASan et UBSan avec la priorité 10 vérifiée. Le rapport ajoute l’expérience des héros présents et leurs portraits, et les ordres d’infiltration affichent le nombre d’opérations réussies. Un espion revient prêt à repartir quand sa cible est passée sous le contrôle de son propre camp. Le retrait d’un contre-espion demande une confirmation et vérifie que l’affectation visée existe encore.

Les 28 libellés natifs d’espionnage ont les mêmes clés et paramètres dans les deux langues. Clang-format et les portes de commentaires et de diff passent sur le périmètre revu. À 01 h 11, le PID 89963 tournait toujours. La compilation complète, les parcours natifs et la publication restent en attente.

## Visites à distance lorsque l’IA choisit une cible

Nullkiller et Nullkiller2 sollicitent la Sorcellerie experte sur le site effectivement sélectionné avant d’exécuter son trajet. Le serveur revalide l’option en partie classique, le propriétaire, le tour, la portée, la visibilité, les gardes et l’état de visite. Il confirme l’action avec un joueur humain et exécute directement la demande d’une IA. Le trajet normal reprend si la visite n’est pas constatée. L’ancien balayage des objets en début de tour a été retiré. Le type 142 des entrepôts du script d’origine n’a pas d’équivalent enregistré dans les données locales de ce port. La compilation et le parcours IA restent à faire.

À 01 h 14, la pression mémoire était normale et le PID 89963 utilisait toujours plusieurs cœurs. Les portes légères passent. Le moteur et Graphify seront mis à jour après le calcul prioritaire.

## Entrepôts et visites à distance

Le moteur reconnaît les huit animations que le script associe aux entrepôts, à condition que l’objet soit un site natif distribuant des récompenses. Cela couvre l’entrepôt de mithril déjà fourni par le mod et les entrepôts enregistrés avec un de ces modèles, sans créer de site ni changer leur placement. Les gardes propres au site bloquent la visite à distance au même titre qu’un garde sur la carte. La correspondance du type H3M brut 142 pour les entrepôts dépourvus de définition native reste ouverte.

Le test autonome des identifiants passe sous ASan et UBSan avec la priorité 10 vérifiée. Le scénario navigateur charge le modèle d’entrepôt fourni par le mod et vérifie le gain de six mithrils sans dépense de déplacement. Les deux cartes se génèrent. L’entrepôt a maintenant ses quatre chaînes françaises, en regard des quatre chaînes anglaises existantes. L’exécution avec le moteur recompilé reste à faire. À 01 h 18, le calcul prioritaire PID 89963 tournait toujours.

## Production et épuisement des mines

Le script 755 d’origine parcourt le type 53. Le traitement natif exclut donc le type distinct des mines abandonnées. Le revenu est calculé dans le paquet natif du nouveau jour avant le décrément des réserves, ce qui doit accorder exactement le dernier jour de production. Le scénario WebKit français comprend une mine de gemmes possédée et une mine abandonnée témoin. Il lit le stock du fichier de sauvegarde, vérifie le gain de chaque jour, recharge une sauvegarde à mi-parcours et vérifie l’arrêt des gains après l’épuisement. Les deux cartes de test se génèrent et passent les contrôles de syntaxe et de format. L’exécution navigateur reste à faire.

À 01 h 21, le PID 89963 avait disparu, mais une autre phase de calcul Neutral, PID 16687, utilisait plusieurs cœurs depuis 01 h 20. La pression mémoire restait normale et le disque disposait de 52 Gio. La reprise lourde reste en attente de la fin de ce calcul prioritaire. Aucun commit ni déploiement.

## Butin des monstres neutres

L’option 768 calcule maintenant l’or sur le tirage réalisé avant de forcer la ressource propre à une créature. Le moteur s’appuie sur la correspondance source des identifiants de créatures et affiche le coût réel de collecte dans la confirmation, y compris si le héros a moins de 500 points. Le test autonome couvre l’or des dendroïdes et des dragons pour plusieurs tirages. Il passe sous ASan et UBSan avec la priorité 10 vérifiée. Le scénario Chromium fait fuir une troupe de paysans et vérifie que la collecte réduit exactement les points annoncés et attribue de l’or. Le parcours en jeu reste à exécuter.

L’option 769 considère les artefacts permis par la carte. Les assemblages restent absents des cartes qui utilisent la liste par défaut, mais un assemblage explicitement autorisé et utilisable par un héros peut être attribué. L’annonce nomme la créature et l’artefact. Les huit chaînes concernées ont des paramètres cohérents en français et en anglais. À 01 h 26, le PID 16687 utilisait toujours plusieurs cœurs. La compilation et le déploiement restent en attente.

## Capture des machines survivantes

La capture de l’option 737 cherche explicitement un emplacement d’équipement libre pour la machine. Le transfert ordinaire des autres artefacts garde son chemin habituel. Le témoin WebKit prévoit un combat contre un héros portant un dispensaire et un chariot, avec un chariot déjà équipé chez le vainqueur. Après la victoire, il vérifie les deux machines présentes, demande la destruction du dispensaire depuis la fiche du héros et vérifie que le chariot reste disponible. La carte et l’identité des artefacts ont été contrôlées dans le scénario généré. Prettier, la syntaxe des scripts, les commentaires C++ et le diff passent. La partie doit encore être jouée avec le moteur recompilé.

À 01 h 30, le PID 16687 tournait toujours. La compilation et la publication restent en attente de la fin des calculs prioritaires.

## Combats karmiques et témoin de victoire

Le niveau aléatoire sélectionne la créature améliorée à tous les paliers sauf celui des compteurs 60 à 69. Le script applique la conversion booléenne à la différence entre le palier et 6, et une valeur négative reste vraie. Le port réutilise le générateur du jeu pour choisir la faction et la case de chaque renfort. Le compteur est remis à 1 après toute défaite normale du héros attaquant quand l’option est active, et conservé en cas de fuite ou de reddition. [Historique ERA 3.4.3 pour la conversion VR:B](https://www.scribd.com/document/939756033/Era-III-Changelog)

Le test autonome des paliers, de la graine des renforts et des barèmes passe sous ASan et UBSan avec la priorité 10 vérifiée. Le scénario Chromium anglais contient une garde distincte de celle du butin des neutres. La garde ne peut pas fuir. Le scénario vérifie le nombre de renforts et leur taille, la victoire, l’expérience acquise et la présence du compteur dans la sauvegarde. Les cartes générées, la syntaxe des scripts, Prettier et le contrôle des commentaires C++ passent. Le parcours de combat attend le moteur recompilé.

À 01 h 38, le PID Neutral 16687 n’était plus visible, mais le recalcul prioritaire `rescore_contacts_mps.py` tournait sous le PID 39167. Recontrôler ce calcul avant de lancer `/tmp/goonk-four-replay-after-night.sh` et la mise à jour Graphify sous garde. Aucun commit ni publication.

## Import des entrepôts H3M pour Sorcellerie

Le format WoG reconnaît désormais les huit variantes d’entrepôt du type 142. Les sous-types 0 à 6 utilisent les barèmes hebdomadaires des entrepôts de HotA. Le sous-type 7 utilise la même récompense de six mithrils que le site natif déjà fourni dans le projet lorsque le sous-mod de mithril est chargé. Sinon, l’entrepôt verse 3 000 pièces d’or selon la conversion du script d’origine. Les entrepôts importés passent par le constructeur de sites à récompenses et peuvent ainsi être visités à pied ou à distance dans les mêmes conditions. Les visuels proviennent de l’archive ERA fournie pour le port. Le retrait des stocks et la remise à disposition hebdomadaire passent par le moteur de récompenses existant. Les sites ne sont ajoutés que là où ils sont placés sur la carte. [Identifiants WoG](https://github.com/ERA-Projects/era-project-eng/blob/a7e29ec3258c34e0750dd2654514a0845c085f91/Mods/WoG/lang/wog_RMG_CustomizeObjectProperties.json) [Barèmes de HotA](https://github.com/vcmi-mods/horn-of-the-abyss/blob/96dfc6e6bca5b185ff15101b1f631f13c322148f/mods/mapObjects/content/config/hotaMapObjects/warehouse.json)

Le contrôle statique couvre les huit identités H3M, les récompenses, les versions anglaises et françaises et les 51 images comparées octet pour octet à l’archive. Le parcours de Sorcellerie inclut un entrepôt de bois et vérifie le gain de dix unités sans déplacement. Il reste à exécuter ce parcours et à vérifier le chargement effectif d’un témoin H3M. Le script de validation copie maintenant ces données dans le site de tests isolé. Prettier, la syntaxe des scripts, le diff et les commentaires C++ passent.

À 01 h 43, le PID 39167 tournait toujours. La compilation, la mise à jour Graphify et le déploiement restent en attente.

## Carte témoin H3M et ciblage de l’aventure

Le parcours natif anglais lance une carte H3M WoG dans le lobby classique. La carte de test conserve le terrain et les objets de la carte locale d’origine. Elle déclare deux nouvelles entrées natives 142, bois et mithril, et ajoute Sorcellerie experte à l’héroïne. Son scénario vérifie la confirmation de visite, les gains de dix bois et de six mithrils, et le solde de déplacement après chaque visite. Un contrôle des octets a vérifié la version, le titre, le nombre de modèles, les deux types et sous-types, les coordonnées et les indices des nouvelles instances.

Les clics des scénarios classiques centrent désormais le viseur sur la case cible via la minicarte. Le test attend la position attendue puis clique au centre de la vue native. Cela évite de déduire le centre d’une case à partir de la seule origine en cases, qui peut désigner une case partiellement visible. Prettier, la syntaxe des modules, le contrôle des commentaires C++ et le diff passent.

À 01 h 48, le calcul prioritaire PID 39167 tournait toujours avec une pression mémoire normale. Les parcours avec le moteur recompilé et la publication restent à faire après ce calcul.

## Vérification en partie des IA 731 et 734

Le scénario Chromium associe une IA bleue et une IA beige. Les deux héros sont isolés des villes et commencent avec les mêmes réserves. Les classements de la guilde des voleurs permettent de comparer l’or, le bois et le minerai, puis les ressources rares avant et après le premier passage des ressources. Une pierre de savoir est accessible au héros bleu. La difficulté maximale garantit le bonus de l’option 731 à sa première montée de niveau. Le scénario vérifie le gain de deux points primaires au total chez ce héros et l’absence de changement chez son allié.

Le transfert respecte le plafond natif de chaque ressource. Le donneur conserve l’excédent quand le destinataire ne peut pas le recevoir. Le test autonome des classes et des probabilités par difficulté passe sous ASan et UBSan avec la priorité 10 vérifiée. Le contrôle de la carte confirme les deux IA alliées, les trois tavernes du joueur et la pierre de savoir. La syntaxe des modules, Prettier, le diff et le contrôle des commentaires C++ passent. Le parcours et la compilation du raccordement actualisé restent à exécuter.

À 01 h 52, le PID 39167 tournait toujours. La compilation lourde et le déploiement restent en attente.

## Tir perforant en combat

Le calcul des dégâts secondaires applique l’arrondi du script d’origine à la pénalité de défense avant de la convertir en pourcentage. La maîtrise de Bénédiction, Malédiction et Bouclier du Vent est enregistrée avec l’effet de combat lorsque le Tir perforant est actif. Le tir peut ainsi distinguer le niveau réel du sort de la valeur du bonus, y compris si l’entraînement des sorts modifie cette valeur. Les sauvegardes dépourvues de cette information utilisent le barème canonique de l’effet natif.

Le scénario WebKit français place les arbalétriers sur la case 137, une cible sur la case 100 et le second groupe sur la case 83. Il vérifie qu’un tir manuel réduit exactement les PV du groupe arrière avant de terminer le combat et de contrôler la capture du dispensaire. Les deux cartes se génèrent. Les tests autonomes du calcul passent sous ASan et UBSan avec la priorité 10 vérifiée, dont le cas où l’écart impair de défense change l’arrondi. Clang-format, Prettier, la syntaxe des modules et les contrôles du diff et des commentaires passent. Le parcours et la compilation de l’effet temporisé restent à exécuter.

À 01 h 57, le PID 39167 continuait son recalcul. Aucun commit ni publication.

## Parcours d’espionnage sur plusieurs jours

Le sabotage est disponible dès Reconnaissance avancée, le rang indiqué dans la documentation du script 20. Le menu ERM fourni avait retiré cette entrée. Le port l’expose pour couvrir le sabotage demandé. Le contre-espionnage et les missions contre les troupes restent au rang Expert.

Le scénario Chromium entraîne l’espion après une montée de niveau réelle. Il place puis retire un contre-espion, attend les trois jours d’infiltration, lit le rapport de la ville, vole de l’or et vérifie que le bâtiment saboté disparaît du rapport suivant. Le compteur, la date de départ et les deux opérations réussies sont vérifiés dans la sauvegarde. La carte et ses quatre objets ont été contrôlés après génération. La syntaxe des modules, Prettier, le diff et les commentaires C++ passent. Le parcours attend la recompilation native.

À 02 h 01, le recalcul prioritaire PID 39167 tournait toujours. Aucun commit ni publication.

## Artefacts portés par les neutres

L’annonce d’un artefact généré par l’option 769 et sa remise au héros utilisent un dialogue pour un joueur humain, comme le script d’origine. Un combat perdu retire l’artefact généré des récompenses du groupe survivant. Cela suit l’effacement systématique de la marque par le script après un combat et préserve le chemin des récompenses placées par l’auteur de la carte.

Le scénario Chromium restreint le tirage à la Hache de centaure et aux Bottes de vitesse, que le script exclut. Les seize groupes de piquiers sont espacés pour permettre des rencontres séparées. Le parcours vérifie l’annonce, la remise de la hache quand le héros laisse le groupe fuir et l’inventaire après le gain. Les coordonnées traversables, les groupes et la liste d’artefacts ont été contrôlés dans la carte générée. Le test autonome des quatre catégories et de la probabilité d’attribution passe sous ASan et UBSan avec la priorité 10 vérifiée. Le parcours en jeu attend le moteur recompilé.

Le lanceur accepte maintenant `GOONK_CASES` pour rejouer uniquement les scénarios indiqués pendant le diagnostic. Son exécution par défaut couvre toujours tous les scénarios. À 02 h 05, le PID 39167 tournait encore. Aucun commit ni publication.

## Tarif du Marché et copie d’un parchemin à l’École

Les témoins du Marché du temps mesurent désormais les 500 points de déplacement débités au moment de la confirmation, en plus des 2 000 pièces d’or. Les tarifs de caractéristiques de l’Académie et de l’École conservent le barème sur toute la plage avant la limite des entiers. Le calcul du supplément pour une nouvelle compétence utilise également un intermédiaire de 64 bits.

Le parcours Chromium de l’École part d’un héros sans grimoire et avec Sagesse experte. Il ramasse un parchemin de Hâte, paie 1 050 pièces d’or pour la copie et le grimoire, puis vérifie la présence de Hâte dans le grimoire et la disparition du parchemin. Une seconde école refuse une nouvelle dépense le même jour. Le menu redevient disponible le lendemain. La carte et ses identifiants natifs sont contrôlés, et les tests autonomes des tarifs passent sous ASan et UBSan avec la priorité 10 vérifiée. Le parcours en jeu attend le moteur recompilé.

À 02 h 10, le PID 39167 tournait toujours. La compilation et le déploiement restent en attente.

## Choix de la prime après la victoire

L’option 725 reconnaît la défaite du héros hors-la-loi même s’il fuit ou se rend. Le script d’origine vérifie le propriétaire du héros sorti de la carte. Si le vainqueur choisit de l’engager, le port reprend le héros dans la réserve native, y compris si sa fuite l’avait inscrit dans une offre de taverne. Le recrutement natif retire cette offre en même temps que le héros quitte la réserve.

Le scénario Chromium sauvegarde une partie à l’annonce de la première prime. Il lit la position et le montant de la prime depuis cette sauvegarde. Il vérifie d’abord le versement après la victoire, puis recharge le même état pour vérifier l’autre choix. L’engagement doit ajouter le hors-la-loi à l’armée du joueur avec zéro point de déplacement disponible et sans verser la prime. La carte place tous les emplacements de bandes possibles sur l’île accessible au héros. Le contrôle de la carte, Prettier, la syntaxe des modules, le diff et les commentaires C++ passent. Le parcours et la recompilation incrémentale restent à exécuter.

À 02 h 13, le recalcul prioritaire PID 39167 tournait toujours. Aucun commit ni publication.

## Contrôle du paquet avant publication

Le contrôle GitHub Pages du jeu packagé lance les huit scénarios en partie classique avec le même serveur local que ses autres vérifications. Le fichier YAML passe la lecture par Psych et le diff passe `git diff --check`. Le hunk WoG seul passe `git apply --cached --check` sur l’index actuel. Le hunk des formulaires de campagne appartient à un autre lot et reste hors du futur commit.

La liste locale `/tmp/goonk-four-owned-files` contient les 166 chemins du lot avant ajout de l’archive moteur. Le candidat des empreintes de sources a été calculé à partir de `HEAD` et de la copie de travail. Il reste à l’actualiser après correction des tests natifs, à préparer l’archive du moteur vérifié et à contrôler le paquet complet.

À 02 h 19, le recalcul prioritaire PID 39167 était actif depuis 45 min 49 s. La pression mémoire était verte. Aucun moteur ni navigateur n’a été lancé pendant ce contrôle. La prochaine action reste la compilation incrémentale protégée puis l’exécution des huit scénarios en jeu.

Le lanceur de reprise donne désormais à la construction du site isolé le chemin absolu du moteur compilé dans le checkout courant. Le dossier isolé contient une copie précédente du moteur et le chemin par défaut pouvait servir cette copie. Avant d’ouvrir Playwright, le lanceur compare désormais l’empreinte du moteur fraîchement compilé, les octets du fichier publié localement et le manifeste réellement servi en HTTP. Ce contrôle passe sur le paquet précédent, et `bash -n` valide le lanceur mis à jour.

À 02 h 20, le PID 39167 avait quitté. Le calcul Neutral PID 84141 tournait à 711 % CPU et la pression mémoire était verte. La reprise lourde attend la fin de ce calcul.

## Libellés des options en français et anglais

Les deux langues expliquent désormais les mêmes ordres d’espionnage. Le texte du tir perforant emploie le nom affiché dans la fiche de la créature modifiée. Le test DOM contrôle les 14 titres des options, leurs indices et la valeur Carte dans les deux langues, ainsi que l’aide du tir et de l’espionnage. Les 10 tests du fichier passent avec un seul worker, à priorité basse et sous le garde-fou. Les 63 nouvelles entrées des deux catalogues ont les mêmes clés et les mêmes variables dans le même ordre. Le diff passe. La vérification visuelle et le test en jeu restent à faire.

## Lecture des anciennes options WoG

Le test de sérialisation contrôle désormais la version 964 avec 92 choix et continue de vérifier la version 963 avec 78 choix. Les quatorze options ajoutées prennent la valeur Carte lors de la lecture de l’ancien format, sans décaler le champ suivant. Le test couvre aussi les catalogues partiels et le rejet d’une entrée inconnue au-delà de la capacité déclarée. Les trois tests de `tests/era-wog-options-native.test.mjs` passent à priorité basse sous le garde-fou, dont le contrôle de sérialisation avec UBSan.

À 02 h 25, le calcul Neutral PID 84141 et son encodeur PID 85785 étaient encore actifs. La compilation incrémentale reste en attente.

L’attente automatisée entre deux tours reconnaît maintenant le changement de fenêtre native même lorsque deux annonces ont le même texte. Cela permet d’acquitter des annonces successives sans attendre un texte différent. Prettier, la syntaxe Node et le diff passent. À 02 h 30, le calcul Neutral et son encodeur étaient toujours actifs. La compilation et le parcours restent en attente.

## Lint des scénarios classiques

Le générateur des cartes synthétiques utilise un fichier Python séparé et le test bilingue du menu a son propre fichier Vitest. Les sept cartes produites contiennent exactement les mêmes entrées qu’avec l’ancien appel Python intégré. Les bindings des scénarios de prime, d’entrepôts et de grimoire portent des noms explicites. Le lint ciblé des scénarios et des tests du menu est passé à priorité basse sous le garde-fou, ainsi que les dix tests DOM répartis sur deux fichiers. À 02 h 32, l’encodeur avait quitté et le processus Neutral principal continuait.

## Vérification préalable du futur commit

Les contrôles de relais, imports UI, commentaires C++, ESLint et format passent pour le périmètre actuel dans l’index Git isolé. L’index partagé est resté vide. Le premier contrôle a repéré le dépassement de longueur du fichier de tests de la fiche du héros. Les deux nouveaux scénarios, ordres d’espionnage et destruction d’une machine, ont été déplacés dans leur propre fichier et le fichier historique retrouve son contenu de `HEAD`. Les dix tests de la fiche du héros passent à priorité basse sous le garde-fou. À 02 h 35, Neutral PID 84141 était encore actif. Le contrôle final sera rejoué avec l’archive du moteur vérifié.

## Inventaire de compatibilité et liaisons historiques

L’inventaire ERA a été régénéré depuis les sources TUM fournies. Le seul fichier généré modifié contient sept empreintes mises à jour, sur quatre manifestes de cartes ou de Mithril et trois sources du catalogue d’options. Le registre de transitions décrit les versions courantes des fichiers touchés en conservant les liaisons historiques. Les 75 contrôles Node légers qui utilisent le vérificateur de liaisons passent à priorité basse sous le garde-fou, dont les neuf tests de l’inventaire. Les deux anciens rapports du Compagnon qui ne sont pas chargés par ces tests ont six écarts de sources déjà présents dans le commit `1d5f512a`. Leurs fichiers et leurs preuves restent inchangés. L’archive incluse dans cette série est toujours celle publiée précédemment.

À 02 h 37, le PID 84141 tournait depuis 17 min. Le nouveau moteur, les essais en jeu et la publication restent à valider.

La simulation Ninja `-n -j2` détecte 233 étapes incrémentales à exécuter, dont 224 objets C++ et le lien final WebAssembly. Elle a terminé sans lancer de compilateur. À 02 h 39, le calcul Neutral PID 84141 avait démarré un nouvel encodeur PID 4712 à 1 174 % CPU. Le moteur attend toujours la fin de cette charge.

Le lint global `npm --prefix tests/quality run lint` et la porte `node scripts/check-cpp-quality.mjs --run-standalone` passent dans le checkout courant, à priorité basse sous le garde-fou. Les neuf exécutables autonomes passent sous ASan et UBSan, sans annotation NOLINT ni cycle d’inclusion. Le contrôle des entrées web passe avec l’archive précédente, et `compatibility/build.mjs --check` reproduit le nouvel inventaire. Ces contrôles s’ajoutent aux vérifications locales sans démarrer le moteur ni un navigateur.

## Couverture des règles exécutables et reprise Ninja

La mesure de couverture LLVM a repéré des assertions purement constantes. Les témoins alimentent maintenant les fonctions avec des valeurs lues à l’exécution et couvrent des branches supplémentaires des primes, de l’espionnage et du tir perforant. La mesure passe sans abaisser les seuils. Les nouvelles règles testées atteignent entre 89,68 % et 100 % de couverture de lignes. Les neuf exécutables autonomes sont repassés sous ASan et UBSan après le premier ajustement. Le contrôle Clang-format passe sur les fichiers ERA inclus dans la porte CI. Clang-tidy a aussi relevé des conversions et des interfaces trop larges. Les coordonnées, la sécurité de ville et les maîtrises de sorts sont regroupées dans leurs types de règles. La dernière correction Clang-tidy reste à rejouer.

À 02 h 50, les processus Neutral PID 84141 et 84137 avaient quitté. La pression mémoire était verte et 54 Gio de disque restaient libres. La session `14270` a démarré le lanceur protégé à priorité 10 et `VCMI_WASM_JOBS=2`. Les premières unités C++ compilent. Le site isolé et les huit scénarios sont la suite de ce même lanceur. Aucun commit ni publication.

La session `14270` a terminé la compilation et le lien, puis échoué en préparant le paquet, car le `python3` du `PATH` était en version 3.9. Le lanceur place désormais le Python Homebrew 3.14 en tête et vérifie la version ainsi que la priorité. La reprise `28538` a réutilisé tous les objets compilés. À 02 h 56, le paquet isolé et le moteur servi en HTTP portaient la même empreinte `c856182dc5e699dceedfc6dfdb5646631cbfd9a0f39d650411e42d992c6d78bf`. Neutral `test_wood.py` PID 16237 avait repris pendant cette fenêtre. Playwright n’a pas démarré.

Clang-tidy passe désormais pour les cinq nouveaux tests de règles. Les dernières corrections factorisent la distribution des ressources sans modifier les tirages, utilisent des accès bornés et maintiennent les seuils de couverture. Les neuf tests ASan/UBSan et la couverture sont passés après la modification des règles, avant le dernier découpage du test d’IA. Il reste à compiler ces derniers changements du moteur. La simulation Ninja 02 h 58 annonce huit étapes, dont trois objets C++. Neutral était toujours actif. La prochaine action est le même lanceur protégé avec `VCMI_WASM_JOBS=2`, cette fois avec les scénarios navigateur.

À 02 h 59, Cppcheck, les neuf tests ASan/UBSan, la couverture LLVM et le contrôle Clang-format ont tous repassé avec le dernier découpage du test d’IA. Ces résultats portent sur les tests autonomes. La recompilation des trois objets et les scénarios en partie restent à exécuter.

Le témoin local `/tmp/goonk-four-neutral-equivalence.cpp` compare les distributions du butin 768 avant et après le découpage. Les 141 840 cas couvrent les identifiants source de créatures jusqu’à 196, six spécialités de héros, dix coûts d’armée, fuite ou victoire, Mithril actif ou inactif et plusieurs tirages. Les récompenses et la séquence des plages de tirage sont identiques dans tous les cas sous ASan et UBSan. À 03 h 02, le calcul prioritaire PID 16237 était encore actif.

À 03 h 05, `origin/main` et le dernier run Pages réussi [50376371114](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50376371114) pointent toujours sur `1d5f512a`. Le [manifeste public du moteur](https://pikipiki.github.io/heroes3-goonks-and-magic/engine-build.json) annonce l’empreinte `4858c50edc5b55bdd6cf1554c1fac3235f2df878484b491029e939e5514a5ca2`. C’est le témoin avant l’envoi groupé. La porte C++ publique précédente a abouti sur `f2a25303`. Aucun envoi ni changement distant pendant ces lectures.

## Reprise du 19 décembre en jeu

À 08 h 26, la pression mémoire était verte et les calculs prioritaires avaient quitté. La dernière compilation incrémentale et le packaging ont réussi. Des fichiers avaient disparu du dossier temporaire du site, qui est maintenant resynchronisé avant la construction. Le lanceur conserve Node 24 pour le site et le navigateur et Python 3.14 pour Emscripten. Le navigateur a vérifié les visites sans déplacement (pierre et deux entrepôts), le Marché du temps avec son débit, l’achat à l’Académie et le butin après la fuite des paysans. Le scénario désactive le Commandant pour éviter une montée de niveau incidente et contrôle la réponse serveur des achats. L’annulation utilise le bouton réellement visible dans le panneau mobile.

Un groupe errant peut appartenir à `UNFLAGGABLE` au lieu de `NEUTRAL`. Le combat karmique reconnaît maintenant les deux via l’absence d’un propriétaire joueur. Le moteur ayant l’empreinte `03107aab392adac3f284a01c747c51e4b9c19a1cf47e6a939cecab1d94092b91` montre bien trois renforts dans le combat testé. Le test restait sur la phase d’animation avec six groupes présents. La correction en cours réutilise l’apparition instantanée des renforts à l’ouverture, comme les artefacts déjà portés. Le lanceur protégé session `37286` recompile puis rejoue ce scénario. La lecture facultative de la fiche d’un objet retiré ne remplit plus la console d’erreurs. Aucun déploiement.

À 08 h 40, la correction d’apparition immédiate compile et permet de terminer le combat karmique, de vérifier sa formation et son expérience, puis de retrouver son compteur dans la sauvegarde. Le scénario anglais atteint aussi l’annonce de prime au jour 10 et la reprise de cette partie. Le contrôle final de console échoue encore sur deux avertissements de chemin d’une IA et un ordre rejeté pour le joueur hors-la-loi TAN pendant une montée de niveau. Le prochain diagnostic porte sur l’enchaînement de la montée de niveau du hors-la-loi et son premier tour. Le site local et le moteur compilé concordent sur `6016ff325bf50e7bdcaa2a432b4248e76e8a4140a37459d4fbd36250243d69a9`. Aucun envoi vers GitHub.

Le hors-la-loi nouvellement créé reçoit l’expérience avant que son client ait confirmé l’installation de son interface. La requête de montée de niveau attend ce signal et bloquait à son tour le paquet `AdvInterfaceReady`. Le filtre des requêtes laisse passer ce signal de disponibilité. Le visiteur serveur vérifie toujours que la connexion contrôle le joueur avant de l’accepter. `git diff --check` passe. La vérification native doit confirmer le déblocage de cette première montée de niveau, puis isoler les messages de navigation de l’IA ordinaire. À 08 h 42, les processus Neutral 8581 et 12288 étaient actifs et la pression mémoire était jaune. Aucun nouveau moteur ni navigateur n’a été lancé.

## Rejeu groupé du matin

Le moteur `faeb374bd65d00d586c36dea5ff9696feac2474d4d60d04e48766e219636bd47` a compilé et son manifeste local correspond aux octets servis. Le scénario anglais passe la montée de niveau du hors-la-loi et l’annonce/reprise au jour 10. Les anciens messages de chaîne de navigation ont été reproduits dans une partie où le moteur a confirmé la désactivation explicite des quatorze options, puis conservés comme avertissements dans le test. La copie de parchemin, le butin d’artefact et les deux choix de prime depuis la même sauvegarde passent. Le lanceur déroule et rapporte tous les scénarios même si l’un échoue. Chaque échec conserve un code de sortie non nul.

Le tir perforant français passe sa mesure des dégâts sur la deuxième cible. Son autocombat prend plus de 30 secondes sous WebKit sur la carte de capture et sera rejoué avec le délai explicite de 120 s. L’import H3M a chargé la carte source et ses événements initiaux. Le témoin les acquitte avant de vérifier les entrepôts, et le cas IA ouvre la taverne via le menu Plus puis ferme les deux panneaux avec leurs commandes natives. L’espionnage a passé l’entraînement, le contre-espionnage, l’infiltration et l’ouverture du rapport. Celui-ci listait les bâtiments correctement, avec des erreurs d’icônes de l’hôtel de ville. Le nouveau rapport conserve les noms traduits des bâtiments dans le texte. Le scénario lit toutes les pages du rapport avant de vérifier le vol et le sabotage.

À 08 h 55, la pression mémoire verte a permis de démarrer la session protégée `52870` à un seul travail de compilation. Elle recompile l’espionnage puis rejoue les entrepôts, les IA alliées et l’espionnage. Le lint ciblé des scénarios passe après extraction des contrôles du Marché et de l’Académie dans leur propre fichier. Aucun commit ni publication.

Le moteur local `c7bfc89ec53d8fc14abe5cc0aa65acfb06fffcfa7fcc781de67331d109b4b061` passe les scénarios IA alliées, espionnage et la partie anglaise complète. L’archive `0.4.323-wog-four-lots-engine` a été produite à partir de cette compilation native et son contenu vérifié. Le script de préparation sélectionne cette archive et les contrôles d’empreintes et d’inventaire ERA passent. Le témoin H3M place la tuile visitable des entrepôts sous le point d’ancrage, avec le masque de la carte source. Le rejeu protégé `52465` vérifie ce changement et poursuit avec la variante française. Prochaine action, lire ces résultats, vérifier le lot isolé par le pré-commit puis publier en un seul envoi lorsque tous les contrôles passent.

À 09 h 08, les deux entrepôts importés sont bien reconnus et visitables à distance. Le bois crédite 10 unités. L’entrepôt de mithril a encore crédité les 3 000 pièces d’or du barème de repli dans le paquet testé. Le correctif remplace la récompense entière dans le sous-mod Mithril et utilise l’identifiant canonique du sous-mod d’objets. En français, le tir perforant et la victoire sont passés. La notification d’élimination du joueur Ocre est arrivée après le retour à la carte et a bloqué l’ouverture de la fiche du héros. Le test acquitte désormais cette notification avant de vérifier la tente capturée et les mines. L’empreinte du moteur ne change pas pour ces deux corrections de données et de test.

La pression mémoire est passée au jaune. Le lanceur a bloqué le rejeu avant le packaging malgré 52 Gio libres. Aucun processus tiers modifié, aucun commit et aucune publication. Reprendre avec `GOONK_CASES=warehouses,fr` et le lanceur protégé `/tmp/goonk-four-repack-and-browser.sh` lorsque la pression est verte. Enchaîner la validation du lot isolé, Graphify puis l’envoi groupé et la vérification publique si les deux scénarios passent.

À 09 h 09, le pré-commit isolé sur les 178 chemins du lot passe les contrôles de relais, de composants UI, de commentaires C++, de lint et de format. Les empreintes de l’archive et l’inventaire ERA passent aussi. Une vérification supplémentaire des empreintes historiques passe pour 55 fiches. Les quatre anciennes fiches du Compagnon signalent déjà les mêmes empreintes périmées sur `HEAD` et leurs fichiers de preuve ont été conservés. La pression mémoire reste jaune et les deux processus Neutral sont actifs. Aucun test navigateur ni réindexation Graphify lourde lancés pendant cette fenêtre.

À 09 h 14, contrôle statique du contrat bilingue. Les 92 entrées de l’interface correspondent à la taille du catalogue moteur. Les 14 options ajoutées occupent les indices 78 à 91 et ont chacune un libellé et une description en français et en anglais. Les 63 nouvelles entrées du catalogue natif ont les mêmes clés et paramètres dans les deux langues. Le manifeste et les octets du paquet testé à 08 h 56 confirment qu’il contenait bien l’ancien patch de récompense au mithril et l’ancienne casse du nom de la dépendance. Le nouveau correctif nécessite toujours un nouveau paquet et un essai H3M. Pression toujours jaune au contrôle de 09 h 14.

À 09 h 43, la pression mémoire était verte et 46 Gio restaient libres. Le garde-fou a terminé la relance `37934` avant Ninja, avec le code 137. Son journal indique 2 Mio pour le lanceur et 10 699 Mio de swap pour le Mac, au-dessus du seuil configuré de 9 Gio. Le moteur précédemment compilé et l’archive vérifiée sont intacts. La simulation Ninja ne prévoit qu’une actualisation de la version et la liaison du moteur. La relance unique avec un travail reste à faire quand la pression et le swap permettent au garde-fou de laisser passer la commande. Aucun processus tiers modifié.

À 10 h 08, la pression mémoire était verte, le swap à 7 942 Mio et l’espace libre à 50 Gio. La relance protégée à une tâche `57489` a réussi sous Ninja. L’empreinte WebAssembly reste `c7bfc89ec53d8fc14abe5cc0aa65acfb06fffcfa7fcc781de67331d109b4b061` et correspond au paquet servi. Les octets de `mithrilFix.json` et du manifeste du sous-mod dans le nouveau paquet correspondent aux sources corrigées. Les scénarios français et H3M s’exécutent, sans publication.

Le rejeu `57489` valide l’import H3M et les deux récompenses, dont les six mithrils. En français, le tir et la victoire passent. Une montée de niveau s’est intercalée avant l’annonce d’élimination. Le test réutilise la fermeture des choix de niveau et attend maintenant l’annonce avant d’ouvrir la fiche des machines. Aucun changement de moteur ni publication.

À 10 h 13, le scénario français WebKit `80742` sort avec succès sur le moteur recompilé. Il vérifie le tir perforant, la capture de la tente, sa destruction volontaire avec conservation du chariot et l’épuisement de la mine avec reprise intermédiaire. Les deux scénarios précédemment bloqués passent désormais. Les contrôles du pré-commit isolé passent après l’ajustement des dialogues. Prochaine action, mettre à jour Graphify et vérifier les régressions et le périmètre avant l’envoi groupé.

La session protégée `88661` enchaîne la mise à jour incrémentale Graphify, la construction UI puis la suite Node avec une seule exécution de test à la fois. Les avertissements d’extraction Graphify ne remplacent pas le résultat de Ninja. La publication groupée reste à lancer après lecture du résultat de cette session et validation du périmètre visuel.

La session `88661` se termine avec succès. Graphify a réindexé les sources et la construction du runtime MUI passe. La suite Node en séquentiel donne 993 succès, 40 tests ignorés par leur configuration et aucun échec. Le dernier déploiement Pages de référence est le run `50376371114` sur `1d5f512a`. La comparaison locale `93524` cible le lobby, les compétences du héros et la catapulte sur les mêmes données et dimensions.

La comparaison `93524` est terminée. Les 72 paires du lobby, de la fiche Compétences et de la catapulte sont identiques selon le comparateur du projet, en français et anglais sur Chromium et WebKit. Les quatre suites DOM ciblées passent (14 tests), dont le clic secondaire de la minicarte et le bouton de destruction de machine en français. La couverture globale de la CI tourne dans la session `13427`.

À 10 h 24, le vérificateur de site a contrôlé le moteur et les 11 343 fichiers natifs du paquet, soit 729 185 242 octets de transport. Les 179 chemins du lot sont indexés. Les autres modifications du dépôt, dont celles du workflow sur les dialogues de campagne, restent hors index. Aucun écart sur les paires ciblées ne demande de déclarer une suite visuelle. Le prochain contrôle est le résultat de la couverture globale `13427`, dont le processus Vitest et son worker sont actifs à 10 h 25.

À 10 h 26, le test du clic secondaire a été placé dans `mobile-map-gesture-owner.dom.test.mjs` pour respecter la taille autorisée des fichiers. Les deux suites de gestes rejouées passent (16 tests), ainsi que le véritable pré-commit sur l’index du dépôt. Le reste des sources et du paquet est identique. Le vérificateur de publication est préparé pour comparer le manifeste et les octets WebAssembly publics à l’empreinte du moteur testé.

La couverture `13427` exécute les 1 537 tests dans 332 fichiers avec succès. Une branche de restauration du focus restait à zéro dans la fiche du héros. Le test force désormais un nouveau rendu en changeant la langue et vérifie que le focus est restauré sur le bouton de destruction ou de réserve correspondant. Le relevé ciblé confirme un passage dans les deux branches de la ligne 304. Les métriques de l’application ne sont pas modifiées. La suite intégrale relancée à deux workers est la session `80928`. Le garde DOM/CSS passe sur le checkout.

## Publication groupée

Le rejeu `80928` valide les 1 536 tests et la couverture à 100 % sur les quatre mesures pour 256 fichiers. Le contrôle DOM/CSS passe et le crochet post-commit a reconstruit le graphe. Le commit local puis distant `3e8f0cf4` contient les 179 chemins du lot. L’empreinte extraite du moteur dans le commit est `c7bfc89ec53d8fc14abe5cc0aa65acfb06fffcfa7fcc781de67331d109b4b061`.

Un seul push a envoyé les quatre lots sur `origin/main`. Le [run Pages 50471238184](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50471238184) a démarré. La session `19305` suit ce run, puis vérifie le manifeste et les octets du moteur public après succès. Sorties dans `/tmp/goonk-four-pages-50471238184.log` et `/tmp/goonk-four-pages-public-engine.log`.

L’inventaire après le premier push a repéré huit définitions JSON d’animation restées hors du commit. Le paquet testé localement les contenait. Le correctif les ajoute telles quelles. La vérification statique confirme que chaque définition est celle du modèle configuré et que les 51 images qu’elles référencent sont suivies dans Git. Le moteur et les récompenses sont identiques au paquet vérifié. Le run en cours concerne encore le commit initial.

La tâche qualité du premier run s’est arrêtée sur le délai de 20 secondes dans `mobile-random-map.dom.test.mjs`, pendant la vérification d’acquittement d’une option. Un lobby limité à six choix montait auparavant les 92 contrôles WoG puis en masquait 86. Le formulaire crée les options annoncées par le moteur, ajoute celles qui deviennent disponibles et retire celles qui cessent de l’être. Les champs conservés gardent leur identité. Les trois suites ciblées totalisent 12 tests réussis, avec conservation du premier champ lors des changements de catalogue. L’inventaire et les empreintes des sources ont été actualisés. Le seuil du test reste à 20 secondes.

Le correctif du lobby et les autres commits vérifiés sont sur `origin/main` depuis `34029c45`. Le nouveau paquet contient les huit définitions d’animation. Le test réel confirme 92 réglages acquittés en un chargement, et la suite locale confirme 1 536 réussites et quatre mesures à 100 % pour 256 fichiers. Le [run Pages 50472914339](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50472914339) bloque avant sa couverture sur une dérogation ESLint devenue inutile. Le correctif réduit de deux à une les dérogations de masquage natif de `web/wog-options.mjs`, puisque les contrôles non pris en charge ne sont plus montés.

Le commit `6ad471ee` a validé le lint sur GitHub et la suite qualité du [run 50473348941](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50473348941) a réussi. Le paquet s’est ensuite arrêté sur la preuve historique des bannières de ville, liée à l’ancienne empreinte du test de disposition WoG. Les deux tests des bannières repassent avec la transition explicite entre l’ancienne source et la version du test rejouée aux six dimensions. Le correctif conserve la preuve d’origine et n’ajoute aucun changement au jeu. La suite Node complète est rejouée en session `23990`.

La session `23990` valide les 993 tests Node exécutés, avec 40 tests ignorés par leur configuration et aucun échec. La vérification de l’archive et le contrôle de l’inventaire ERA passent. Le lot correctif peut être envoyé sans reconstruire le moteur.

Le commit `cf8b4fa5` déclenche le [run 50474981736](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50474981736). Pendant ce run, le rejeu local des huit scénarios sur le paquet final a confirmé six parcours. Deux scénarios ont révélé des hypothèses de test fragiles. L’achat à l’École de magie vérifie désormais le prix affiché et son débit exact, avec un gain d’une caractéristique. Les formules des prix de base restent vérifiées par les tests C++. L’espionnage attend les pages de sorts après la page de ressources et accepte la fermeture de la fiche après la dernière page du rapport. Les deux parcours ont repassé ensemble dans la session `90170`, sans modification du moteur ni du paquet. Le run en cours concerne le commit qui précède ces ajustements de test.

Le rejeu `35775` confirme sept des huit scénarios dans le même paquet. Dans le parcours français, le débit de formation, le tir, la capture et la destruction d’une machine, et l’épuisement de la mine passent. La console révèle une consigne invalide d’échange de la dernière créature par un autre joueur IA. La carte de test conserve désormais la ville bleue sans taverne ni héros supplémentaire. Le héros Ocre avec ses machines, la mine et les règles de combat restent identiques. La session `88078` passe en français avec la réserve et la reprise intermédiaire, sans erreur de console du jeu. Les deux commits locaux de stabilisation ne changent pas le paquet ni le moteur.

Les cinq autres suites du [run 50474981736](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50474981736) ont réussi. L’essai français du paquet a fini les actions de jeu et bloqué sur une erreur WebKit `Load failed`. Avec les en-têtes Pages, la session `58012` a reproduit une erreur réseau sur `asset-manifest.json` à l’ouverture directe du jeu. Le test démarre désormais par l’entrée publique et attend la navigation du service worker vers le jeu avant de lancer les actions. La console conserve les emplacements et les échecs de requête dans ses preuves. Le héros bleu reste présent pour les artefacts de départ, mais isolé de la ville afin d’éviter des échanges d’IA sans rapport avec la mine. La session `99509` passe en français avec les en-têtes Pages et une reprise de partie sur ce parcours. Les huit scénarios sont en cours avec le même point d’entrée dans la session `76307` avant un nouveau push.

La session `76307` valide les huit scénarios. Le [run Pages 50480296619](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50480296619) dépasse ensuite le délai de 30 secondes entre la confirmation du lobby et l’arrivée sur la carte française sous WebKit. Le test traite cette transition comme une étape de démarrage et journalise les navigations, les arrêts du navigateur et les erreurs d’accès à son état. Les délais des actions en partie sont conservés. Le moteur et les données du jeu sont identiques. Le rejeu `64125` démarre et valide les opérations de jeu et les 19 jours de production de la mine, mais la console signale que le son d’un bouton manque de canaux. Le scénario valide maintenant le lobby par un clic réel lors du départ et de la reprise afin d’activer l’audio du navigateur. La session `17915` rejoue ce parcours. Le prochain contrôle est le rejeu sous Linux dans le workflow Pages, suivi de la vérification des octets déployés.

La session `17915` révèle que le bouton de démarrage était désactivé sur le scénario de test affiché sous le nom de la carte interne Goonk. La carte de test porte un nom propre et la sélection passe par le lobby lors du départ et de la reprise. La session `76916` valide les parcours anglais sur Chromium, français sur WebKit et l’import de la carte des entrepôts avec les en-têtes Pages. Le scénario français passe la reprise et vérifie 15 jours de production de la mine avant son épuisement. Le lint, le format et les vérifications de syntaxe des scripts modifiés passent.

La session `63562` confirme les cinq autres parcours locaux. Les cinq autres suites du [run Pages 50484332222](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50484332222) passent. L’étape du jeu packagé atteint son plafond de 35 minutes après six succès WoG. Les résultats du scénario WebKit français et du combat de chasse aux primes manquent dans ce journal. Le parcours de déploiement des troupes avait aussi dépassé son délai avant l’arrivée au menu WebKit. Il attend désormais la navigation vers le jeu puis le démarrage du moteur, et signale une erreur de démarrage explicite. Le test WoG complet occupe une étape autonome et vérifie le même paquet depuis la même origine, y compris si un autre contrôle du paquet échoue. La syntaxe YAML et Bash passe. La session `69959` confirme le déploiement et l’annulation des troupes sous WebKit en anglais sur le paquet local. La prochaine action est de relancer Pages puis de vérifier les octets publics.

Le [run Pages 50489507328](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50489507328) termine les contrôles généraux du paquet. L’étape dédiée finit dans son délai et confirme six parcours dont le français sous WebKit. Deux lectures d’état sous Chromium arrivent avant la mise à jour annoncée par le dialogue. Le test de l’École de magie attend le débit de 1 050 pièces d’or. Le test de chasse aux primes attend le versement exact pour le premier choix et un héros de plus pour le second, puis vérifie son déplacement et le solde. Les assertions portent toujours sur les mêmes valeurs. La session `34634` confirme les deux parcours avec les en-têtes Pages. Le moteur et les assets publiables gardent la même empreinte. La prochaine action est le rejeu sous Linux puis le contrôle du moteur public.

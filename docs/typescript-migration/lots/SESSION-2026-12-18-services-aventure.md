# Services d’aventure WoG — 18 décembre 2026

Lot de jeu classique, sans changement des positions de la migration TypeScript.

- Base poussée `44f8fa2c`. Portage en cours des options 14 (autel) et 15 (habitation), avec transaction d’armée pour les deux services. Débuts de règles natifs, non compilés ni publiés.
- L’option 21 (guilde) reste à intégrer et à vérifier en partie. Les compétences secondaires suivent la liste de jeu classique à la demande du propriétaire.
- Pages `50226707417` en attente des commandants améliorés `50222788441`. Dernier site vérifié sur Pages `50219459339`, moteur `69414977b9ac2b998354cbdb98722e14a5f41b34e052380967b5e830ebdcd5fa`.
- Prochaine action. Raccorder les objets WoG existants, vérifier la compilation locale avec le garde mémoire et exercer les visites en partie avec les options actives puis inactives.

## Reprise après le premier essai de compilation

- L’autel et l’habitation utilisent les objets `zobj014` et `zobj001`. Le catalogue et les dialogues ont des libellés français et anglais. Une première compilation a signalé l’accès au type de faction abstrait. Correction appliquée, recompilation incrémentale en cours.
- Le test de scénario navigateur est écrit, à exécuter contre le prochain moteur. Il vérifie le changement de faction avec 29 créatures et l’achat de sept groupes. Les variantes d’IA, la deuxième visite et le compteur de mana demandent encore une vérification.
- Le code de recrutement et de déplacement de la guilde est en brouillon. Il reste à le brancher à la visite et à la reprise de tour, puis à vérifier déplacement, combat et débit sur une vraie carte.
- Pages `50222788441` réussie. Empreinte du moteur public constatée `88de8b0328ef404ddc27e3e5d76e00f8e2cc9d75ade27ea62d8d07a88c84b163`. Le run `50226707417` des artefacts a démarré.

## Correctif du contrôle de publication du commandant

Le run Pages `50226707417` a échoué pendant le contrôle de couverture intégrale de `web/mobile.mjs`. Deux branches de l’embauche de commandant n’avaient aucun témoin DOM dans l’intégralité de la suite. Le test ajouté vérifie la présence de l’action uniquement quand le moteur l’autorise, en anglais et en français, et son appel à la commande 123. Les cinq tests ciblés passent et le rapport ciblé confirme des compteurs positifs pour les deux branches de langue ainsi que pour la commande. Le seuil global est vérifié à nouveau par Pages.

Le prochain lot contient encore les services d’aventure. L’habitation et l’autel ont fonctionné dans Chromium sur le jeu packagé. La guilde affiche ses six offres, débite l’achat, puis la troupe a engagé au jour 3 le héros placé sur une case voisine. L’essai se poursuit avec une case de marche supplémentaire et le retour au tour normal après le combat. Les sources du lot restent locales à ce stade.

## Résultats du moteur d’aventure

- Moteur WebAssembly natif compilé sans Docker, sous garde mémoire avec deux tâches. SHA-256 `cf522ddfcb4aec644e79b3c50008adf6ba05539512584c904d5c3c0a18019493`. Le site packagé a passé la vérification des 11 281 fichiers natifs.
- Chromium a vérifié l’habitation inactive puis active, l’armée de sept groupes et le débit de 7 140 pièces d’or. À l’autel, une dépense de mana permet le choix de la nécropole et 29 créatures deviennent 29 squelettes.
- En partie locale à deux humains, six offres de mercenaires, 18 chevaucheurs de loups achetés au jour 1 pour 100 pièces d’or, aucune bataille pendant les jours 1 à 3, puis attaque du héros Orrin au jour 4 et retour à son tour après le combat. Le rapport du moteur n’a enregistré aucune erreur.
- Archive `outputs/vcmi-wasm-goonk-0.4.318-wog-adventure-services-engine.tar.gz`, SHA-256 `5cf8f2b60b9d1c919196895eb6d2cf9fcf3a287638ab4ac3c40fa79161cf4167`. Les trois références de l’archive et les empreintes des sources ont été actualisées.
- Commit de couverture `7045a041` poussé. Run `50229840744` lancé. Annulation demandée pour l’ancien run `50226707417` dont le contrôle qualité avait déjà échoué. Les contrôles locaux du lot d’aventure tournent.
- Limites à vérifier séparément. Poursuite d’une couleur entière et remplacement de la cible après perte, renouvellement hebdomadaire, reprise d’une poursuite sauvegardée, cas d’IA de l’autel et de l’habitation. Les services utilisent les objets présents sur la carte.

## Accès sur les cartes livrées et suite des contrôles

- Les cartes `003-Goonks-WoG.vmap` et `004-Goonks-WoG-Online.vmap` ne contenaient aucun des trois bâtiments. Un placement conditionnel au premier jour a été ajouté dans `EraAdventureServicePlacement.h` et raccordé à `NewTurnProcessor.cpp`. Il conserve les bâtiments déjà placés et cherche un terrain libre près de la première ville de chaque joueur. Cette dernière modification reste à compiler et à exercer dans Chromium avec une carte privée sans bâtiment.
- Avant ce raccordement, les contrôles ont donné 993 tests Node réussis et 40 ignorés, trois tests C++ autonomes ASan/UBSan, commentaires conformes, 943 tests DOM réussis sur 220 fichiers et couverture de 100 % de `mobile.mjs` et `wog-options.mjs`. La dernière version du moteur packagé avant le placement est `cf522ddfcb4aec644e79b3c50008adf6ba05539512584c904d5c3c0a18019493`.
- Prochaine action. Recompiler le placement sous garde, régénérer l’archive et ses trois références, rejouer les quatre scénarios et actualiser les empreintes des sources. Le correctif de couverture `7045a041` est poussé et son run Pages `50229840744` tourne. L’ancien run en échec a été annulé sur demande de l’utilisateur.

## Vérification du placement automatique

- Le moteur candidat contenant le placement a pour SHA-256 `3da60ef0aaf6e3bea083804c36b4b5e90e64debb45b2503c33bb23230f106edd`. SHA-256 de son archive `be37d2bc25f6b7bcad94d7f2f325887d7145519a7350f7a3c6855d258e8538bb`.
- Les trois essais d’objets préplacés ont passé le moteur final lors des reprises. Le quatrième, sur carte sans autel, voyait le bâtiment en jeu mais cliquait sur sa case voisine bloquée. La trace locale a identifié l’entrée exacte `(16, 14, 0)` sur la carte privée. Les deux traces temporaires ont été retirées des sources et n’ont jamais été indexées. Nouvelle compilation native et exécution des quatre cas en cours avec le clic d’entrée corrigé.
- Les libellés périmés des deux objets ont été remplacés en anglais et en français. Le job qualité de Pages `50229840744` a réussi. Le reste de ce run est encore en cours.

## Candidat de publication

- Les quatre scénarios Chromium passent avec le moteur définitif `3f9f912cfcbb265adcc18889d44c00f35fec9a4d8c66ed7b7534b374e0ee535b` et le manifeste de 11 281 fichiers. Achat de sept groupes pour 7 140 or, transformation de 29 créatures en squelettes, poursuite d’Orrin par les quatre Rois minotaures embauchés pour 92 or au jour 1 et combattus au jour 4, puis visite d’un autel généré au jour 1 sur une carte sans autel préplacé. Aucun événement d’erreur navigateur.
- Le dialogue transporte l’identité de la créature et son effectif. La vérification de la compagnie compare ces données aux unités présentes en bataille. Les libellés de portraits restent explicites dans la sélection de la cible.
- L’archive définitive porte le SHA-256 `bd94aaae6caa1cdfbae17a6033b5ee935c9fa3670a083ae8e08d53ecc26ff6fe`. Lint, vérification de l’archive et diff conformes. Les tests Node et C++ sont relancés sur ce candidat pour confirmer la base précédente. La couverture DOM des modules modifiés est acquise sur la dernière version de leur code Web.

Les derniers contrôles locaux réussissent sur le candidat. 993 tests Node réussis et 40 ignorés, trois contrôles autonomes C++ sous ASan/UBSan, commentaires C++ conformes, lint des fichiers du lot et vérification de l’archive. Les 943 tests DOM et leur couverture complète sur les deux modules Web modifiés restent valides, le code Web de ces modules étant identique. Prochaine action après le commit. Pousser vers `origin/main`, vérifier les jobs Pages et comparer l’empreinte publique du moteur au candidat testé.

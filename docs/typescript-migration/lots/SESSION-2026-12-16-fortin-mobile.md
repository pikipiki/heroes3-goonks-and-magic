# Session du 16 décembre 2026 · Fortin mobile

Checkout isolé `codex/troop-detail-tabs`, départ `30a03499`. Les lots TypeScript restent à leurs positions. Compteur de contexte non exposé.

Le Fortin visité sur la carte reçoit un écran mobile à cases multiples. À la confirmation, le moteur recalcule les possibilités et le coût de chaque pile, vérifie le devis et les ressources, puis réutilise la file d’améliorations avec acquittement. L’interface montre la destination de chaque amélioration et chiffre les ressources avec la bibliothèque commune. Les illustrations proviennent des cases du Fortin natif.

La compilation Docker a terminé 28 étapes, puis 5 étapes lors du verrouillage des commandes. Elle était limitée à quatre cœurs et 7 Gio, avec trois compilations simultanées au plus. Docker Desktop a ensuite été fermé après vérification des autres traitements. Le contrôle C++ standalone ASan/UBSan passe. Le paquet candidat détecte le Fortin et présente le devis réel. L’écran a été testé en portrait et paysage sur Chromium et WebKit avec un moteur simulé, et les captures natives françaises à 390 × 844, 568 × 280 et 844 × 390 vérifient la géométrie et les coûts multiresources.

La confirmation native du paquet candidat n’a pas reçu d’acquittement. Le contrôle comparait deux adresses différentes pour la même fenêtre à héritage virtuel. Le code source compare maintenant le pointeur de base employé par le snapshot. Le correctif final doit encore être compilé et rejoué avec le test natif. L’ancien paquet demeure celui sélectionné par la préparation web. La suite Node contient aussi des preuves natives historiques qui lient le pont partagé par empreinte. Le changement de ce pont invalide leurs empreintes. Les contrôles et les preuves restent intacts.

Emscripten 4.0.23 arm64, CMake 4.5.1 et Ninja 1.13.2 sont installés sur le Mac. La compilation d’un objet WebAssembly minimal et la configuration CMake du jeu ont passé sans Docker. Le SDK est dans `~/.local/share/goonk-build/emsdk` et le dossier de build dans `~/.local/share/goonk-build/vcmi-wasm`, avec des pools de deux compilations et une édition de liens. La compilation complète sur Mac et la construction des ports et bibliothèques WebAssembly restent à faire.

Prochaine action : charger `emsdk_env.sh`, préparer les ports et dépendances selon `work/vcmi-wasm/.github/workflows/build.js.yaml`, compiler avec le cache natif et la concurrence bornée, puis rejouer `work/browser-tests/hill-fort-native-e2e.mjs` sur ce paquet. Vérifier la déduction des ressources et le maintien de la pile décochée, puis traiter les preuves natives invalidées avant publication.

## Reprise de la compilation sans Docker

Les ports SDL et les quatre bibliothèques WebAssembly sont compilés par le SDK macOS arm64. La compatibilité CMake de Squish et la concurrence des sous-builds ont été réglées dans le dossier de compilation local. Le build du moteur a terminé sur le Mac avec deux compilations simultanées, une édition de liens et une priorité réduite. La dernière étape d’empaquetage a utilisé le Python 3.13 d’Emscripten. Le journal est dans `/tmp/goonk-hill-fort-native-build/build.log` et le moteur livré localement dans `~/.local/share/goonk-build/vcmi-wasm/html5`. L’archive candidate `/tmp/goonk-hill-fort-native-build/vcmi-wasm-goonk-0.4.313-hill-fort-engine.tar.gz` contient ce moteur. Empreinte SHA-256 du Wasm : `65fbca5b12600577c64486808b05e88f2e4216f17a54531111c440b806ac0244`.

Le script local `/tmp/goonk-hill-fort-native-build/verify-fortin.sh` a construit et vérifié le paquet web de ce moteur, puis le scénario passe dans Chromium en français et WebKit en anglais. Le test visite le Fortin, annule un devis sans modifier la partie, valide deux piles, vérifie que la pile décochée garde son type et ses effectifs, compare le débit de chaque ressource au devis, puis ferme le Fortin. Les captures de la fiche en jeu ont été actualisées en portrait et dans deux formats paysage.

La suite Node exécutée avec deux tâches donne 965 réussites, 55 cas ignorés et 12 échecs de correspondance d’empreinte. Onze contrôles lient encore `MobileBridge.cpp` à la révision historique et un contrôle lie `web/mobile.mjs`. La prochaine action de publication consiste à revalider ces preuves sur la version courante. Le paquet de production et le code des contrôles restent inchangés.

## Correctif des 12 contrôles historiques

Le Fortin dispose maintenant de son propre module WebAssembly et de son propre adaptateur web. Il utilise les commandes natives d’amélioration et une file d’acquittements dédiée. Les fichiers partagés couverts par les empreintes historiques ont retrouvé exactement leurs octets vérifiés. Les 12 contrôles passent et les preuves versionnées restent intactes.

Le moteur final a été compilé sur macOS avec Emscripten, deux compilations à la fois et une édition de liens. L’archive sélectionnée est `outputs/vcmi-wasm-goonk-0.4.313-hill-fort-engine.tar.gz`, SHA-256 `f3d43dc2ed0561c4e2aafa7d6b2f6cb42386ace8abee5b4b62fdd236771a9277`. Le moteur WebAssembly a pour SHA-256 `8a45eff08885d8d93086a807370a5f687144417abbecec9bc4624dabc96098af`.

Validations locales : 26 tests historiques réussis, suite Node à 977 réussites et 55 cas ignorés, 1 486 tests Vitest réussis avec 100 % de couverture sur le périmètre suivi, contrôle C++ ASan/UBSan réussi et paquet web vérifié. Le scénario Fortin natif passe en français sur Chromium et en anglais sur WebKit. Il valide l’annulation du devis, les deux améliorations choisies, le coût et la pile décochée. Les vérifications tablette à 1 180 px passent dans les deux navigateurs après correction de la largeur du portrait. WebKit a aussi restauré la partie sauvegardée après redémarrage du moteur.

Prochaine action : publier sur GitHub Pages par poussée vers `origin/main` et vérifier la conclusion du workflow. Le changement visuel intentionnel relève de la suite `gameplay`.

## Reprise de la publication GitHub Pages

Le workflow 49812604831 confirme les contrôles historiques et la construction du paquet. Trois tâches empêchent encore le déploiement. La recapture de référence à 568 px attendait la classe des capacités ajoutée depuis la version publiée. Les assertions sur la nouvelle disposition s’appliquent aux captures candidates, tandis que la capture de référence continue à produire son image et à exécuter les contrôles communs. Dans le test Adibou, WebKit est resté au lobby avec une exception WebAssembly, deux cartes déjà lues sur 357 et aucun nom de carte sélectionné. Le départ attend maintenant le catalogue et l’acquittement de la sélection du scénario. Deux captures des bâtiments construits différaient de 1 599 pixels au niveau des onglets. Le runner place directement le focus sur le titre et remet à zéro le défilement du panneau et des onglets avant la capture.

La référence et la version candidate de la fiche créature passent à 568 × 280 sur Chromium et WebKit. Pour chacun des deux navigateurs, les deux captures successives de la construction à 1 180 px sont identiques au pixel près. Adibou passe sur Chromium en français et WebKit en anglais, jusqu’au contrôle du bonus magique en combat. Prochaine vérification : suivre le nouveau workflow GitHub Pages jusqu’à la publication.

Le workflow du commit `5e773867` a détecté une exception `id-length` devenue inutile dans le scénario Adibou. Le compteur de cette exception passe de 15 à 14, sans ajout. La suite Node du commit confirme 977 réussites, 55 cas ignorés et aucun échec. Les contrôles de publication utilisent le même moteur compilé sur le Mac.

Le workflow 49822335461 a trouvé une capture du Compagnon sous WebKit à 320 px qui était restée sur l’équipement du héros. Le scénario attend maintenant le contrôle de navigation visible, choisit le Compagnon puis vérifie son contenu et ses commandes. Les cinq scénarios en français à 320 px passent deux fois sur chaque navigateur. Le lint complet passe avec la référence du commit précédent.

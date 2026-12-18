# Catapulte de terrain WoG

## Point du 18 décembre 2026

Codex, compteur non exposé. Base locale `main` à `7c12c018`, commit poussé sur `origin/main`. Le lot précédent de sept règles a passé les essais natifs. GitHub Pages exécute le run `50194647209`. Le détail du moteur, du paquet et des scénarios figure dans [le relais du premier lot](SESSION-2026-12-18-regles-wog-classiques.md).

Le second lot raccorde la catapulte de l’option 54 en bataille de terrain. Le choix explicite de la catapulte en option 55 conserve sa variante existante si les deux options sont actives. L’option 54 donne une seule catapulte à un héros qui connaît Balistique, 2/4/8 tirs, les PV du barème de la source et Boule de feu après un tir réussi si la cible principale peut recevoir le sort. Une distinction de provenance évite le coup critique de l’option 55. La suppression des machines, la catapulte de siège et les autres variantes restent à traiter selon leur périmètre.

Changements locaux non indexés dans `EraFieldCatapult.h`, `BattleInfo.cpp`, `BattleActionProcessor.cpp` et dans les deux fichiers de tests WoG des machines. Les modifications préexistantes de la CI et des matrices d’autres opérateurs restent à préserver.

Un premier build gardé a trouvé un constructeur de cible explicite. La cible passe maintenant par `emplace_back`. La reprise incrémentale reste sous le garde-fou, session 62736. Le nouveau parcours Chromium doit vérifier l’acteur, les PV, les huit tirs à Expert et le tir réel, puis la manifestation de Boule de feu. Aucune preuve de réussite, archive et publication pour ce second lot à ce point.

Le support des compétences du commandant a aussi été rapproché de l’option 253. Le moteur actuel propose déjà chacune des six compétences de base jusqu’au rang maximal et toutes les capacités spéciales dont les prérequis sont atteints. Confirmer en partie et documenter la différence éventuelle avec les prérequis de la source avant de créer une option.

Suite immédiate. Finir et vérifier le build de la catapulte, exécuter son scénario natif et la régression de la variante 55. Contrôler le résultat du run Pages du premier lot. Les autres compléments des machines, du compagnon et des commandants, la banque de prêts, les améliorations des villes et logements, l’autel, l’habitation mystérieuse et la guilde restent à porter et vérifier.

## Validation du moteur et correction de la CI

Le premier run a échoué au contrôle qualité. Le test d’empaquetage préparait l’ancien nom d’archive, et plusieurs tests ERA vérifiaient directement les empreintes des fichiers partagés sans utiliser le registre des transitions. La correction conserve les attestations et résultats historiques. Elle vérifie les empreintes avant/après des sources et régénère l’inventaire courant, sans changer l’admission ni le périmètre des preuves. Les quatre tests d’empaquetage et les sept tests DOM passent. Les contrôles ERA initialement bloqués ont été rejoués avec succès.

Le moteur catapulte compile en WebAssembly et le site isolé valide les 11 281 fichiers natifs. Chromium a contrôlé une catapulte, 2 000 PV pour le héros du scénario, 5 à 200 dégâts, huit tirs à Expert et un tir qui consomme une munition. La vérification ne mesure pas séparément les dégâts de zone de Boule de feu. Le cas du compagnon à 10 points de Connaissance donne quatre lancers quand le réglage accorde un lancer par tranche de trois. Le compagnon et la troupe régulière ont chacun un lancer avec le réglage désactivé.

Le moteur candidat a pour SHA-256 `d6684790799534412a2d179e11c1a06a232ec408296ac2ee10da07a471b4215e`. L’archive `outputs/vcmi-wasm-goonk-0.4.318-wog-fireball-catapult-engine.tar.gz` a pour SHA-256 `75cdad7f442f846d5ea51e3dad24da4813199a01dc6e0978a099c872138c17b2`.

Le retrait individuel des machines, le reste de 55, 73, 190, 193, les extensions du commandant et les autres services d’économie restent dans la demande. La publication du moteur candidat exige le nouveau run Pages.

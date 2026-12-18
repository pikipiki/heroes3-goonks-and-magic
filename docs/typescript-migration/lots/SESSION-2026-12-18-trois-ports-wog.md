# Semaines WoG, spécialisations et Advanced Classes

Port classique hors campagne, à partir de `a46b70ba`. Le lot précédent des compétences secondaires est publié par le run Pages `50247969287`. Les positions de la migration TypeScript sont conservées.

## Point de départ

- Semaines des monstres, option WoG 20 du script 58. Rotation, sélection des créatures, effets de production des mines, statistiques des troupes et croissance intégrés dans le brouillon. Ajout du réglage par partie et d'un scénario navigateur avec mines et sauvegarde. Compilation native incrémentale en cours sous garde mémoire. Les contrôles de jeu et Pages restent à faire.
- Spécialisations renforcées, option WoG 39. Le script d'origine et les points d'intégration des effets de bataille ont été repérés. Implémentation à faire.
- Advanced Classes. Les scripts de calcul des points et de classe sont déjà couverts par des preuves ciblées antérieures. L'intégration des promotions et des maîtrises au-delà d'Expert pendant les parties classiques reste à faire.

Prochaine action. Vérifier la compilation des Semaines WoG, confronter le calendrier et les effets aux hooks du script, puis exécuter le scénario navigateur avec le moteur généré. Conserver les changements locaux des autres sessions hors de l'index.

## Validation du moteur des Semaines WoG

La compilation WebAssembly incrémentale en natif est passée. Archive `eb7a424db2064613ecd0b71f7716f8746e1709d8162e824484a08c58a09f6cc6`, Wasm `da02c37da5fe303a04052863bfb070fcd173b9aeb552d37be5cff804977313c4`. Le site de test a vérifié 11 281 fichiers.

Playwright vérifie les sept types de mines dans une partie classique. Dans le tirage testé, l’or quotidien passe de 1 500 à 2 500 la troisième semaine, conserve son effet après chargement et revient à 1 500 la semaine suivante. La quatrième semaine augmente les PV de l’Archange de 250 à 333 et ses dégâts de 50 à 66. Le recrutement de la semaine ajoute deux Archanges, contre un dans le témoin. Les autres ressources et les statistiques du témoin gardent leur valeur. Rapports `/tmp/goonk-monster-weeks-compile-3.log` et `/tmp/goonk-monster-weeks-browser-3.log`.

L’annonce hebdomadaire est intégrée. Le rappel sur le bouton de fin de tour, la prévision par Mysticisme et les placements d’objets des options séparées restent à porter. À poursuivre ensuite avec les spécialisations puis les promotions et maîtrises d’Advanced Classes. Le calcul des familles de points et les premiers adaptateurs de spécialisation sont en brouillon dans des fichiers séparés.

Les vérifications locales du lot Semaines WoG passent. Graphify a actualisé son index. Le lint, le contrôle des commentaires C++, les trois tests autonomes ASan/UBSan et la vérification des entrées Web passent. La suite Node finale compte 993 réussites et 40 sauts. La mise à jour des empreintes conserve les preuves historiques et rétablit les tests après l’ajout de la documentation. Prochaine action après le commit et le push, suivre GitHub Pages et poursuivre les spécialisations.

## Spécialisations et progression de classe

Le commit `86d4a9bb` contient le lot Semaines WoG. Le workflow Pages `50265061172` est en cours de qualification. Son moteur public reste à vérifier.

Le candidat des spécialisations WoG 39 comporte les sorts d’ouverture, le mana temporaire, les capacités du commandant, le vol pour les troupes de niveau 1, les sorts automatiques en combat et un complément de description dans la fiche. Compilation incrémentale en cours, journal `/tmp/goonk-hero-specializations-compile.log`. Le nouveau scénario Playwright contrôle d’abord Orrin, Serena et Halon face à Thorgrim. Contrôler ensuite les effets restants, les sorties de combat et le témoin.

Advanced Classes. Le calcul pur des points par compétence, l’ordre des promotions, les seuils 35/58 et les dix barèmes numériques de `Skill_Value_Database` sont transcrits. Contrôle C++ de compilation et assertions sur un cas hybride, les seuils, les dépendances et la valeur d’Archérie Maître 65 % et Grand maître 75 %. Pas encore de validation en partie ni de réglage exposé. Raccorder le calcul aux niveaux du héros et porter les effets des maîtrises avant publication du lot.

## Détails de reprise pour Advanced Classes

La version candidate 961 réserve le choix de profil, actuellement absent du menu. Les fichiers de travail `EraAdvancedClassesProgression.h`, `EraAdvancedClassesHero.h` et `EraAdvancedClassesRuntime.h` sont hors du premier commit et ne sont pas compilés pour le candidat spécialisations. Points d’intégration repérés via Graphify. `GameRandomizer::rollSecondarySkills` doit ajouter les compétences promouvables aux propositions de niveau. `CGameHandler::levelUpHero` doit constater le choix puis appliquer le nouveau rang sans modifier les rangs natifs 0–3. `GameStatePackVisitor` doit valider et appliquer le paquet du profil avant de recalculer les bonus des héros concernés. Les widgets de niveau doivent lire les rangs 4/5 tout en réutilisant les icônes Expert. Le réglage de profil reste à publier après validation des effets et des sauvegardes. Les seuils de points et l’ordre des classes hybrides ont des assertions C++ autonomes. Les règles plus larges du pack, notamment les maîtrises de commandeur, ensembles d’artefacts, sorcellerie critique, Noblesse et machines du profil, exigent encore leurs adaptations.

La compilation du candidat spécialisations a abouti après la synchronisation du compteur de sorts automatiques par le paquet d’activation de troupe. Le moteur a été reconstruit après ajout du contrôle de fin de combat. Le test Playwright de ce moteur est lancé, journal `/tmp/goonk-hero-specializations-browser.log`. Le script de raccordement du brouillon Advanced Classes est conservé dans `/tmp/goonk-wire-advanced-classes.py`, les textes dans `/tmp/goonk-advanced-classes-text.py` et le scénario navigateur préparé dans `/tmp/goonk-wog-advanced-class-progression-cases.mjs`. Attendre la validation du moteur spécialisations avant de partager les changements du profil.

Les spécialisations passent leur premier scénario Playwright. Orrin ouvre le combat avec Précision, à 88 mana face à Thorgrim au lieu de 100. Serena donne le vol aux piquiers et les archers restent au sol. Halon compense les douze points retirés par Thorgrim et commence à 100 mana. Le témoin conserve son mana et les troupes au sol. Archive `2f652377d8adf431d41662714dc77f6444c41f679a8e703c424f3fc28460fefa`, Wasm `7cd6e072f65ba96e1e981f3b43cb0efad34d3b3a3de065e8e61d14701759c552`.

Le même Wasm passe les deux vérifications supplémentaires. Le commandant de Sylvia vole avec l’option active. Les elfes d’Ivor passent de 3 à 7 dégâts minimum et de 16 à 17 PV sur la fiche de bataille, par rapport au témoin avec le profil de base du projet. Le rapport navigateur correspond à l’empreinte de l’archive avant la recompilation indépendante dans le dossier partagé. Préserver les modifications du chantier des renforts invisibles dans `BattleInterface.cpp` et dans son scénario navigateur.

Les contrôles des spécialisations passent. Graphify et l’inventaire ERA ont été actualisés. Le lint, le contrôle des commentaires C++, les trois tests autonomes ASan/UBSan et la vérification des entrées Web ont réussi. La suite Node compte 993 réussites et 40 sauts. Rapport `/tmp/goonk-hero-specializations-quality.log`. Prochaine action, publier le lot vérifié puis valider le profil de progression Advanced Classes en jeu sur une base cohérente avec l’archive.

## Candidat de progression Advanced Classes

Les spécialisations WoG sont dans `b5de3cc3`, Pages `50268599602`. Le correctif parallèle des renforts a été enregistré ensuite dans `0578d4bf`. Le candidat Advanced Classes est compilé avec la base locale qui contient ces deux lots. La vérification de syntaxe des sept unités modifiées passe. Les propositions de niveau, la fiche du héros et l’état sauvegardé sont raccordés aux promotions. Le nouveau parcours Playwright prend des compétences Expert, gagne des niveaux en combat, choisit les maîtrises et recharge une sauvegarde. Validation en cours dans `/tmp/goonk-advanced-classes-compile.log` et `/tmp/goonk-advanced-classes-browser.log`.

Le candidat Advanced Classes a compilé en natif et son site de test a vérifié 11 281 fichiers. Archive `d92671bd144890ce3c002ccf6e5cd95de1460340ba896ce7b95fa3a546d65591`, Wasm `28171f3788979d914713e52ef35026bf2122d3e2329778c960c5da31a29e236a`.

Le parcours Playwright passe. Orrin monte du niveau 1 au niveau 5, reçoit les annonces Maître guerrier puis Grand maître guerrier, obtient Archérie Maître à 65 %, Armurerie Grand maître à 25 % de réduction et Balistique Maître à 150 % de PV supplémentaires pour les machines. Les rangs et les descriptions reviennent à l’identique après rechargement. Le témoin atteint le même niveau sans nouvelle maîtrise. Les seuils de points, classes hybrides et dépendances des maîtrises sont aussi couverts dans `EraAdvancedClassesProgressionStandalone.cpp`. Le lot couvre la progression des classes et les effets principaux de 25 compétences. Diplomatie, Noblesse et Sagesse gardent leurs effets habituels. Les autres systèmes du pack complet restent des lots distincts.

Les parcours des Semaines WoG et des spécialisations repassent sur le même Wasm que les promotions, empreinte `28171f3788979d914713e52ef35026bf2122d3e2329778c960c5da31a29e236a`. Rapports `/tmp/goonk-advanced-classes-monster-weeks.log`, `/tmp/goonk-advanced-classes-specializations.log` et `/tmp/goonk-advanced-classes-browser-3.log`. Le moteur comporte le correctif des renforts de `0578d4bf`. L’exécution Pages des spécialisations seules a été remplacée par celle de ce correctif, qui reprend les mêmes spécialisations.

## Vérification finale avant publication

Les Semaines WoG sont publiées et vérifiées. Le run Pages `50265061172` compte six contrôles et une publication réussis. L’empreinte publique du manifeste et du Wasm correspond à `da02c37da5fe303a04052863bfb070fcd173b9aeb552d37be5cff804977313c4`.

Le candidat final met à jour Graphify et l’inventaire ERA. La vérification des entrées Web, le lint et le contrôle des commentaires passent. Quatre tests C++ autonomes passent sous ASan et UBSan. La suite Node réussit 993 tests, avec 40 sauts. Playwright vérifie les trois options et le rendu des trois renforts de `0578d4bf` sur l’archive finale. Les rapports complémentaires sont `/tmp/goonk-advanced-classes-quality.log` et `/tmp/goonk-advanced-classes-reinforcements.log`. Prochaine action, publier le commit des promotions puis vérifier le dernier run Pages et le Wasm public.

## Suivi Pages

Le lot final est poussé dans `61e5655b`. Il correspond au run Pages `50270921386`. L’exécution intermédiaire `50269092109` a été annulée après la mise en file de ce commit, qui contient `0578d4bf` et les mêmes renforts vérifiés. Le suivi est actif dans `/tmp/goonk-advanced-classes-pages-watch.log`. Le script `/tmp/goonk-wog-three-verify-public.sh` compare l’empreinte publique et vérifie les trois libellés français après un run réussi.

WebKit local confirme aussi les promotions et le rechargement sur le Wasm final. Rapport `/tmp/goonk-advanced-classes-webkit.log`. Les vérifications GitHub Pages continuent.

Les Semaines WoG et les spécialisations passent aussi sous WebKit sur ce même Wasm. Rapports `/tmp/goonk-monster-weeks-webkit.log` et `/tmp/goonk-hero-specializations-webkit.log`. Aucun build local lourd ne reste actif.

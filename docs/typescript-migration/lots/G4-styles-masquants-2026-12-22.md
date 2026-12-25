# G4, styles qui masquent, 22 décembre 2026


## Types dans leur propre fichier (25 décembre)

- **Règle :** `goonk/typesInOwnFile` refuse un type déclaré dans un module de `src`. Un type lu depuis une valeur avec `typeof` peut rester avec elle.
- **Appliquée :** 43 modules récents de `src/browser` ont leur fichier `.types.mts`. `src/utils` et `src/i18n` suivent la règle en entier.
- **Preuve :** les fichiers `.mjs` produits pour le navigateur sont identiques, octet pour octet.
- **Reste :** les anciens modules sont comptés dans `tests/quality/readability-baseline.json`.

## Règles de lisibilité (25 décembre)

- **Ajouté :** sept contrôles dans `tests/quality/readability.mts` : étapes nommées, retours simples, objets renvoyés sans calcul, conditions nommées, conditions explicites, recherche directe dans un `Set`, fonctions peu imbriquées.
- **Corrigé :** tous les écrans React de `src/components`, `src/containers`, `src/hooks`, `src/utils` et `src/pages`.
- **Reste :** les cas des anciens fichiers sont comptés dans `tests/quality/readability-baseline.json`. Ce nombre ne peut que baisser.
- **Validations :** Vitest sur le Mac, 3 577 réussis et 2 échecs connus propres au Mac.
- **Prochaine action :** contrôle complet sur GitHub, puis publication.

## Delta

- 73 règles CSS retirées ou réduites : elles visaient des éléments qui n’existent plus ou l’attribut `hidden`, que l’interface n’écrit plus.
- Contrôles jamais visibles supprimés à la source : bouton « Vue », ancien bouton « Vue entière », doublon « Magie » du panneau de combat, date compacte et nom de ville du calendrier, titre de l’armée du héros, « Retour » de la fenêtre des armées.
- L’annulation d’un sort est testée depuis le bouton visible « Annuler le sort ».
- L’ancien menu déroulant des héros n’était plus affiché par le jeu. Son code, ses styles, ses tests et le parcours `map-rail-layout` sont supprimés.
- Correction de deux défauts trouvés par la [qualification 51044767993](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51044767993) avant publication. L’arbre du commandant garde le fond rouge de sa croix. L’écran Construction ne superpose plus deux bandeaux de ressources après une réouverture en paysage ; un test couvre ce cas.

## Validations locales

Vitest DOM : 983 réussis. L’inventaire G0 enregistre le parcours supprimé. Chromium en français, image par image contre `1dd214a7` : 464 captures de la matrice et 704 captures des suites complémentaires, aucune différence. Ces comparaisons précèdent le retrait du menu des héros, qui n’était pas affiché.

La qualification 51044767993 a échoué sur trois suites : `commander-level` et `construction`, corrigées ici, et `battle-inspection`, arrêtée par le [gel de WebKit](G5-gel-webkit-2026-12-22.md).

## Reste à faire

Requalifier l’ensemble sur GitHub, avec le témoin `source127`, puis publier. Démonter le titre, l’aide et les outils de scène que les styles cachent encore selon la vue. Le canvas, la navigation, les ressources et le calendrier restent montés, car d’autres contrôles lisent leur état. Trouver la cause du gel de WebKit. P02 reste bloquée.

## Reprise du 22 décembre, 14 h

La qualification 51055897021 a échoué sur deux points. Le test du calendrier attendait encore la date courte retirée : il vérifie maintenant la date affichée. Le parcours natif `source127` n’a pas atteint le message de récompense après l’embuscade. Il passait sur `e7886af4` et repart avec cette révision pour distinguer un aléa d’une régression.

La règle d’orchestration du propriétaire figure désormais dans le point d’entrée. Les parcours `compact-battle-controls`, `quick-gestures` et `mobile-navigation-rotation` sont les premiers lots délégués : un fichier chacun, sans source applicative, revue avant et après.

## Reprise du 22 décembre, 15 h

La [qualification 51065409560](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51065409560) a relevé cinq points sur `7f5dae82`.

- Lint : deux exceptions devenues inutiles restaient dans la référence. Elles sont retirées.
- Couverture de `web/mobile.mjs` : l’annulation d’un sort depuis l’action « Magie » du menu « Plus » n’était plus testée. Un test l’exerce.
- Couverture de `compare-army-upgrade-quotes.mjs` : sa mesure native ne vaut que pour un fichier inchangé. Le panneau des armées replie désormais toujours ses actions, comme dans le jeu, et l’option `foldActions` disparaît. Le script retrouve son contenu mesuré.
- `source127` : l’embuscade et la récompense passent cette fois. L’échec vient de la comparaison finale, qui portait aussi sur le numéro d’une chaîne dans la table de la sauvegarde (645 puis 650). Ce numéro dépend des chaînes déjà enregistrées. Le test compare le nombre de dates et leur jour. L’arrêt avant la récompense vu dans la qualification 51055897021 n’est pas expliqué et reste à surveiller.
- `battle-camera` : la capture de la version en ligne a échoué, avant toute comparaison avec ce lot. La suite est à rejouer.

La première vague déléguée s’est arrêtée pendant les revues préalables, sans génération DeepSeek. Les trois parcours prévus sont repris à la main : `compact-battle-controls`, `quick-gestures` et `mobile-navigation-rotation` passent dans Chromium et WebKit sur ce poste. Leurs lignes modifiées utilisent des requêtes accessibles et la référence de lint baisse. Le troisième ne monte plus le choix des châteaux dans le menu : `hosted-castles-proof-compare` couvre déjà cet écran avec le vrai parcours. Trois doublons sont apparus pendant ce travail : le choix du château, la fenêtre des armées et le forgeron affichent une croix et un bouton « Retour ». Ils contredisent la règle de navigation et demandent un lot visuel distinct.

## Menu de choix de cible au toucher, 22 décembre, 16 h

Le parcours `spell-eligibility` a révélé un défaut présent en ligne. Au toucher, le bouton « Choisir la cible » ouvre le menu au relâchement, puis le navigateur envoie son propre clic à l’élément arrivé sous le doigt. Ce clic fermait le menu, ou choisissait une autre cible en paysage. Le menu n’accepte plus un clic de pointeur sans appui commencé dans le menu. Le clavier et les technologies d’assistance gardent leur accès.

Le nouveau test est inscrit à l’inventaire G0. Le parcours réparé passe trois fois dans Chromium et WebKit, en portrait et en paysage. Les 54 tests ciblés des composants, le lint et le contrôle des commentaires passent. La correction touche `src/ui` : elle demande sa propre qualification avant publication.

La vague déléguée 2 répare `army-upgrades-ui` : contrat approuvé par Codex, réécriture par DeepSeek, relecture ici. Une erreur de nom accessible a été corrigée à la main. Le parcours passe trois fois dans Chromium et WebKit, en français et en anglais. L’import dynamique lancé depuis la page rendait l’ancien test instable : il échouait cinq fois sur six. Le parcours `material-select` échoue par son montage de test, qui ouvre une fenêtre native au lieu de la fenêtre MUI du jeu. Il convient au lot suivant.

La [première qualification du menu](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51080465195) a été refusée : l’empreinte de `src/ui/runtime.mjs` liée aux témoins natifs n’était pas actualisée. Elle l’est dans cette révision. La capture en ligne de `battle-camera` a aussi échoué avant toute comparaison, comme lors d’une qualification précédente ; la suite est à rejouer.

## Captures de référence instables, 22 décembre, 16 h

Deux comparaisons échouaient par moments sur la capture de la version en ligne. `hosted-library` importait un module depuis la page : la promesse pouvait être perdue et Playwright signalait un contexte détruit. Une correction fixant la langue avant le chargement a été essayée, puis retirée (voir la fin de cette fiche). `battle-camera` lisait l’état du combat avant que le jeu l’ait appliqué : la capture attend le bouton de caméra. La bibliothèque passe 80 comparaisons sans différence sur ce poste.

La qualification 51081837272 a aussi échoué sur `mithril-prices`, dans WebKit, pendant la capture de la version en ligne. Le script cherchait le bouton « Mithril » avant l’affichage des actions, puis attendait un menu « Plus » absent de cet écran. Il attend maintenant l’un des deux. La publication de G4 et du menu passe désormais par une seule qualification.

La vague déléguée 3 porte sur `material-select`. Codex a approuvé le contrat et DeepSeek a répondu en une fois. Le contrôle a refusé la réponse avant tout essai, car deux textes dépassaient la limite de 3 000 caractères par modification. Le contenu a été relu et appliqué à la main. Une assertion de rotation, issue d’une phrase ambiguë du contrat, a été corrigée. Le parcours passe trois fois dans Chromium et WebKit, en français et en anglais. La consigne annonçait cette limite pour l’ancien texte, mais pas pour le nouveau . La limite est désormais de 8 000 caractères par texte, définie une seule fois pour la consigne et le contrôle, et un plan qui ne l’annonce pas est refusé avant tout appel payant. La réponse refusée passe ce contrôle quand on la rejoue. Les anciens parcours encore en échec demandent d’abord un diagnostic : aucun n’est délégable en l’état.

La qualification 51084902087 a échoué de la même façon sur `commander-level`, dans WebKit. La cause est commune. La boucle de `material-screen-matrix-e2e.mjs` attend 120 ms fixes, puis saute sans erreur le clic d’ouverture si le bouton n’est pas encore affiché. L’écran attendu ne s’ouvre alors jamais. La boucle attend maintenant la présence du bouton pour les scénarios complémentaires. Quatre scripts d’ouverture reçoivent la même attente. Dix-neuf écrans passent sans constat dans Chromium et WebKit, en 320, 360 et 844 px. La pause de 120 ms demeure et reste à supprimer.

## Diagnostic de `recruitment-view`, 22 décembre

L’échec est reproductible et révèle deux défauts de mise en page, à traiter dans le lot visuel séparé :

- en portrait de 640 px de haut ou moins, un nom sur deux lignes agrandit l’en-tête et décale l’animation de 9 px, car la hauteur réservée au titre est annulée dans `web/recruitment-view.css` ;
- en paysage 716 × 279, la ligne « Total » descend 8 px sous le haut des boutons et se trouve coupée.

Le parcours attend aussi des colonnes de même largeur pour l’animation et la description en paysage : 215 px contre 140 px mesurés. Il reste à établir si cette largeur est voulue.

## Comparateur `hosted-library`, 22 décembre, 16 h 15

La qualification 51086673483 a refusé la couverture de `compare-hosted-library.mjs`. Ce module est mesuré à part, dans les navigateurs, et sa preuve n’est reprise que si le fichier est inchangé. Il revient donc à l’octet près à la version mesurée `75c99246`. Son échec intermittent « contexte détruit » peut réapparaître sur la capture de la version en ligne ; dans ce cas, rejouer la tâche. Lot à part : fixer la langue par `addInitScript` avant le chargement, puis refaire la mesure native selon la branche `quality/g1-three-comparator-replay-20261221`. La correction essayée passait 80 comparaisons sans différence.

En attendant cette mesure, `compare-hosted-library.sh` rejoue la comparaison, trois essais au plus, seulement si la capture a échoué avec l’erreur « Execution context was destroyed ». Une différence d’images ou toute autre erreur arrête la tâche au premier essai. Pages et la qualification utilisent ce script.

## Témoin `source127`, 22 décembre, 17 h

La qualification 51090838671 s’est arrêtée sur « Native rogue visit did not settle », comme le run 51055897021. L’état final montre 20 500 pièces d’or contre 20 000 avant la visite : le jeu a donné la récompense, mais le test ne l’a pas vue. La boucle envoyait une confirmation toutes les 70 ms tant que l’ancien dialogue restait lisible ; un envoi tardif fermait alors le dialogue de récompense. `wog-rogue-ambush-cases.mjs` confirme maintenant une fois, puis attend un autre dialogue ou un autre mode. Trois essais natifs complets passent sur ce poste, avec le moteur publié `c7bfc89e`. L’échec n’a pas été reproduit localement avec l’ancien script.

## Publication préparée, 22 décembre, 17 h

Pages lit le rapport de couverture du run 51090838671, révision `1e158619` : 332 modules, seuils et inventaire vérifiés sur ce poste. Les sources du jeu sont identiques entre cette révision et le commit publié. Les fichiers liés au témoin `source127` n’ont pas changé, sa preuve reste donc valable. Le run est entièrement vert au deuxième passage : `source127`, `hosted-library` et `adventure-loading`, bloquée à l’installation du navigateur, ont été rejouées. La vue de combat après rotation se qualifie à part dans le run 51100470494.

## Vue de combat après rotation, 22 décembre, 17 h 15

`combat-view-regression` et `battle-director` décrivent l’ancien couple « vue entière, vue rapprochée ». En portrait, la vue classique est aujourd’hui double et le bouton passe à la vue verticale. En paysage, il alterne vue entière et zoom. Leur mesure a révélé un défaut du jeu dans Chromium et WebKit : après un zoom en paysage, la rotation en portrait gardait la caméra rapprochée et la vue double ne revenait plus. `web/mobile.mjs` ignore maintenant le zoom en portrait et le retrouve au retour en paysage. Le test `mobile-battle-rotation.dom.test.mjs` échoue sans la correction. Cette correction vit sur `quality/battle-rotation-20261222` et sera qualifiée après la publication de G4. Les deux parcours restent à réécrire.

Diagnostic pour la réécriture de `battle-director` : la première pression sur le bouton de vue est à retirer. Toucher l’aperçu choisit maintenant une destination ou une cible, comme le fixe `mobile-battle-overview.dom.test.mjs`. L’exploration manuelle passe par un glissement dans la vue détaillée, et l’aperçu ne dessine plus de cadre pointillé. Les étapes suivantes du parcours ne sont pas encore relevées. Dans `combat-view-regression`, la retraite est passée dans « Autres actions » ; le relevé complet reste à faire avant tout contrat délégué.

## Titre, aide et outils de scène, 22 décembre, 18 h

`web/scene-controls.mjs` possède le titre, le bouton « Vue mobile » du héros, les outils de carte et l’aide. Chacun quitte la page quand le mode, l’orientation ou la vue classique ne l’utilise pas. Les règles `display:none` correspondantes sont retirées de 26 feuilles. Les textes d’aide du combat, du château et du recrutement, jamais affichés, sont supprimés.

- Visibilité relevée avant et après sur 22 modes, avec et sans ressources, vues classiques comprises, en quatre dimensions : identique.
- Captures Chromium en français, téléphone, tablette et ordinateur : 466 écrans. Seuls diffèrent `commander`, où la matrice choisit une autre compétence sur la version courante, et `hall-locked` à 320 px, qui varie déjà sans ce lot. À script égal, les six captures de téléphone de `commander` sont identiques.
- Tests DOM verts, 102 tests de liaison verts. Cinq tests Node échouent sur ce Mac et restent à confirmer sur GitHub.

Restent masqués par CSS : la barre du haut, la navigation, les ressources, le calendrier et le canvas `#mobile-scene` selon le mode, ainsi que l’état de chargement et les règles liées au témoin natif de `purchase-context.css`. Qualification à faire sur `qualify/g4-scene-controls-20261222`, après la vue de combat dont cette branche dépend.

## Échecs de la publication 51104927568, 22 décembre, 18 h 45

- « Verify quality » : `check:dom` comparait les sélecteurs entiers. Une liste raccourcie était donc comptée comme un masquage ajouté. La comparaison porte maintenant sur chaque cible, et toute nouvelle cible reste refusée.
- « Verify gameplay » : capture WebKit figée sur `phone-568-en`, gel déjà connu.
- « hosted-library » : contexte du navigateur perdu trois fois de suite pendant `openSavedGames`. Le script ne charge plus de module dans l’évaluation. L’ancien et le nouveau script sont comparés sur GitHub dans `quality/native-hosted-library-20261222`.

## Publication de la version qualifiée avec la vue de combat, 22 décembre, 18 h

La publication 51104927568 a échoué sur deux contrôles.

- « Verify quality » : `check:dom` compare des sélecteurs entiers. Il a compté dix règles CSS raccourcies comme des masquages ajoutés. Chaque cible de ces règles existait déjà dans `d77f862b` ; le contrôle corrigé, sur `quality/g4-release-20261222`, les accepte et refuse toujours une cible nouvelle. Le contrôle publié ici reste inchangé, avec `efa790e4` pour base.
- « Verify gameplay » : une capture WebKit figée, gel déjà connu.

Le run 51100470494 est entièrement vert sur `f0bfbd1a`, qui contient G4, le menu et la vue de combat après rotation. Pages lit maintenant son rapport de couverture. Le titre, l’aide et les outils de scène suivent dans `quality/g4-release-20261222`.

## Lot suivant envoyé en qualification, 22 décembre, 18 h 25

`qualify/g4-release-20261222` : titre, aide et outils de scène démontés, contrôle `check:dom` corrigé, reprise unique du gel WebKit, comparateur `hosted-library`. Sa mesure native vient du run 51111831319, vert sur `429567e1`. L’ancien et le nouveau comparateur y passent sans reprise, chacun dix séries de 80 captures : la cause des contextes perdus n’est pas prouvée. Les comparaisons tournent par huit pour laisser des machines à la publication.

## Mesure native de `dom-visibility.mjs`, 22 décembre

La qualification 51121567143 s’arrête à la réconciliation : Vitest compte zéro appel à `splitTopLevel` alors que son corps s’exécute 1 008 fois. Les qualifications précédentes portaient déjà la même anomalie sur ce module, masquée par la reprise de sa mesure acceptée tant que la source ne changeait pas. Un contrat Node sans Vitest mesure la source exacte : 45/45 lignes, 60/60 instructions, 16/16 fonctions, 36/36 branches en local. La mesure GitHub part de la branche `quality/native-dom-visibility-20261222`.

Mesure GitHub verte : [run 51124891885](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51124891885), quatre mesures à 100 %, rattachée dans `native-measures.json`. La qualification du lot repart sur cette base.

Version de `playwright-core` : changement séparé sur `quality/webkit-version-20261222`, voir la [fiche du gel WebKit](G5-gel-webkit-2026-12-22.md).

## Bâtisseur non ouvert sous WebKit, 22 décembre

Le [diagnostic 51132891682](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51132891682) garde l’attente réelle de 15 secondes. Trois ouvertures échouent sur 1 800, au premier passage : une avec l’ancien WebKit, deux avec le récent. La page n’a reçu aucun événement et l’outil n’a signalé aucun appui répété. L’appui n’a donc pas été tenté.

La matrice sautait en silence un bouton absent ou encore invisible, puis attendait la fenêtre correspondante. Elle attend maintenant chaque bouton de son scénario. Un recensement sur tous les écrans de téléphone ne trouve aucun saut légitime. L’outil d’appui répété, inutile, est retiré. La vérification sous Linux reste à faire.

La même matrice complète a révélé que le retrait de « Retour » laissait « Fiche » caché dans « Plus » dans l’armée du héros. « Fiche » prend la place libérée, avec zéro anomalie en Chromium et WebKit, en français et en anglais.

## Recrutement : les deux défauts corrigés, 22 décembre, 18 h

Branche `quality/recruitment-layout-20261222`, à qualifier après le lot G4.

- Portrait de 640 px ou moins : le titre garde une hauteur fixe de 64 px. Un nom sur deux lignes ne déplace plus l’animation. Les captures avec un nom court sont identiques.
- Paysage de 300 px de haut ou moins : la ligne « Total » passe sous le curseur et reste entière au-dessus des boutons. Avant, elle était coupée à 568 × 320 et 716 × 279, donc aussi dans la version en ligne. Ce changement visuel est voulu.

Vérifié en français sur 12 captures Chromium et WebKit : 8 identiques, 4 modifiées, aucune anomalie. En anglais, 12 captures sans anomalie.

`recruitment-view-e2e.mjs` reste en échec sur deux attentes : des colonnes de même largeur, contraires aux largeurs écrites dans la feuille de style, et le repère des recrues sur tablette 1024 × 768, absent à l’écran. La seconde reste à diagnostiquer.

Le registre des sources liées aux preuves natives connaît maintenant la feuille du recrutement ; ses contrôles passent.

## Un seul bouton de fermeture, 22 décembre

Branche `quality/single-close-20261222`, au-dessus du recrutement. « Retour » disparaît à la source quand il faisait la même chose que la croix : choix du château et de la carte en partie hébergée, armée du héros, forge. Dans le détail d’un bâtiment, « Retour » reste, car il ramène à la liste.

Captures `hero-army` et `blacksmith` : 48 écrans, deux navigateurs et deux langues, aucune anomalie. Les deux sélecteurs hébergés sont couverts par les tests DOM, sans capture dédiée. La barre d’armée garde « Scinder » et « Plus ». Le filtre `data-hero-army-back` de `web/ui/screen.mjs` ne sert plus ; ce fichier est lié à une preuve native et son nettoyage attend une nouvelle preuve.

À adapter avec les anciens parcours : `mobile-services-native-e2e.mjs` et `general-review-native-e2e.mjs`, absents de la CI, cherchent encore « Retour » dans le pied de la forge.

« Bâtisseur » recouvrait « Plus » en paysage et « Retour » à 320 px en portrait. Le bouton vit maintenant dans la scène de la ville, au-dessus de la barre d’actions en portrait et en bas à gauche en paysage ; sa fenêtre ouverte reste au même niveau. 24 captures fermées et 24 ouvertes, deux navigateurs et deux langues, aucune anomalie. La matrice ne capturait que la fenêtre ouverte, ce qui cachait le défaut.

Le [relevé des preuves G0 à G5](G0-G5-preuves-2026-12-22.md) dit ce qui reste valable et ce qui est à refaire sur la révision commune.

## Relecture des lots délégués, 22 décembre

Franky remplace la relecture par l’API OpenAI par celle de Claude, qui écrit les consignes. Le regard extérieur disparaît ; les contrôles automatiques de lignes et les essais dans les deux navigateurs ne changent pas. La vague 51133500154, déjà partie, termine avec l’ancien circuit. La voie de génération du dépôt privé exige encore un accord OpenAI et doit être adaptée avant la vague suivante.

## Test des vues de combat réécrit, 22 décembre

`combat-view-regression-e2e.mjs` suit l’écran actuel et passe trois fois de suite en Chromium et WebKit. Il cherche les commandes par rôle, sans attente fixe, et numérote les 18 commandes envoyées. Une commande ajoutée exprès le fait échouer. Le contrôle des pixels ne porte plus que sur le paysage, car la vue entière est tournée en portrait. `battle-director-e2e.mjs` est réécrit de la même façon par Claude, après un essai DeepSeek arrêté à sa limite sans code (run privé 51133500154). Il passe trois fois de suite, et une commande ajoutée exprès le fait échouer. En portrait, 2 px séparent les deux vues : le test accepte cet écart, à décider avec Franky.

## Lot WebKit et écrans corrigés envoyé en qualification, 22 décembre

`qualify/webkit-and-screens-20261222` contient le lot de scène, la version récente de WebKit et les écrans corrigés. La qualification lit maintenant les lignes `Visual-change:` comme Pages. Trois suites sont déclarées : `gameplay` (recrutement, forgeron, « Bâtisseur », armée du héros), `troop-management` et `troop-equipment` (barre de l’armée). Leurs rapports d’écarts seront relus écran par écran avant publication. Toute autre suite qui change bloque.

La première qualification (51139436023) s’est arrêtée au lint : la référence gardait des exceptions que les deux tests réécrits n’utilisent plus. Elles sont retirées. Le message « suppressions left » fait échouer le lint et ne doit pas être ignoré.

## Publication du lot de scène, 22 décembre, 20 h 15

Le run [51125601738](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51125601738) est entièrement vert sur `f2fb946a` : 32 contrôles, 333 modules mesurés. Pages lit maintenant son rapport de couverture. Aucun changement visuel n’est déclaré.

## « Fiche » et bouton principal, 22 décembre, 20 h 45

La qualification 51140190005 échoue sur la gestion des troupes à 568 × 280 : « Fiche » recouvrait « Gérer la troupe » en paysage. Quand un autre bouton est visible dans la barre, « Fiche » passe maintenant dans la troisième colonne. Contrôle sur serveur Linux : 192 captures des suites `troop-management`, `troop-equipment`, `henchman` et armée du héros, en français et en anglais, sans défaut. `battle-director-e2e.mjs` lisait trois textes une seule fois et échouait sous WebKit Linux. Il attend maintenant le texte exact et passe cinq fois de suite dans les deux moteurs.

La correction est dans le commit qui suit la réunion avec `main`. Une nouvelle qualification repart de cette base.

Trois attentes fixes et leurs lectures directes disparaissent aussi de la référence ESLint.

Le guide commun de conversion TypeScript est ajouté au point d’entrée. Il vient du lot B, 16 modules convertis sur une branche non publiée et encore à relire.

Le guide précise maintenant l’installation, les dossiers de travail et la règle sur `NaN`, après relecture indépendante du lot B.

## Publication des écrans corrigés, 22 décembre, 21 h 50

La qualification 51152594347 est verte sur `5638d716` : 32 contrôles, dont la gestion des troupes et les écrans de combat sur tablette avec la version récente de WebKit. Les preuves de couverture de `pages.yml` pointent vers cette exécution. Les commits suivants ne changent que la documentation. Reste à vérifier la publication, puis à réunir les branches des agents.

La première publication (51166641664) a dépassé le délai de 10 minutes sur les compagnons. Pages réutilisait les captures faites avec l’ancien WebKit, jugeait tout différent et recapturait chaque écran deux fois. La référence est maintenant recapturée quand la version de Playwright change. Les délais maximaux des comparaisons augmentent, car ce cas demande deux captures au lieu d’une.

## Rejeu de G2 préparé, 22 décembre

Les cinq témoins restés sur leurs branches rejoignent `g2-replay.yml`. Un contrôle liste les variantes prouvées, périmées ou sans preuve. Détail dans la [fiche de rejeu](G2-rejeu-2026-12-22.md). G2 reste ouverte.

Quatre témoins ajustés pour des captures stables ou pour le nouvel emplacement du « Bâtisseur ». Un défaut des flèches de la liste des héros reste à corriger.

Les neuf témoins de G2 ajoutés ou ajustés sont verts sur GitHub. Le déclenchement propre à la branche est retiré.

Les flèches de la liste des héros ne dépendent plus de l’affichage précédent. Le contrôle de G2 refuse un rejeu comparé à lui-même.

Le témoin du « Bâtisseur » écarte le pointeur avant ses captures.

Le rejeu de G2 reprend une installation de navigateurs bloquée.

Le déclenchement propre à la branche de G2 est de nouveau retiré.

Intégration des lots des agents commencée sur `quality/agents-20261222`, avec G2 en premier.

## Anciens parcours remis en état, 22 décembre

Le parcours du recrutement suit l’écran actuel et passe trois fois de suite dans les deux navigateurs. Il a révélé un vrai défaut : le motif d’un achat impossible passait sous les boutons en paysage bas. Détail dans la [fiche des anciens parcours](PARCOURS-anciens-2026-12-22.md).

Le parcours des options de partie suit l’écran actuel. Il a révélé un second défaut, corrigé : « Moyenne » dépassait sa tuile à 320 px de large.

Le parcours des écrans de téléphone suit la carte, la ville et le combat actuels. Il ne révèle pas de défaut.

Le parcours du combat contextuel suit l’écran actuel sur le vrai moteur. L’interface anglaise y affichait « Tir » et « Attaque » en français : les deux libellés sont traduits.

Le parcours des services de la ville tourne sur le vrai moteur. Il a révélé un défaut, corrigé : la barre des ressources couvrait le nombre de créatures disponibles en paysage.

Le parcours de revue générale vérifie sur le vrai moteur que les boutons de la ville, de la forge et du résultat de combat restent entiers dans trois formats.

Six anciens parcours remis en état sont réunis, avec quatre défauts d’écran corrigés : motif d’achat impossible, réglage « Moyenne » à 320 px, barre des ressources de la salle de recrutement et libellés « Shot » et « Attack » en anglais.

L’inventaire de cette réunion avait gardé des marques de conflit. Il est refait à partir des deux branches et contrôlé.

Le contrôle de G2 distingue les suites déclarées à relire et les comparaisons sur un contenu identique.

Le témoin de la page d’accueil hébergée relit de nouveau la publication en ligne.

Une relecture récente ne dispense pas de relire un changement d’écran publié plus tôt.

Six `setTimeout` du code servi sont remplacés par leur vrai signal sur `quality/agent-timers-20261222`. Détail et appels laissés dans la [fiche dédiée](TIMERS-2026-12-22.md). La suite Vitest complète passe, et le test Node du téléchargement du moteur commande maintenant sa limite.

## Tests DOM écrits comme un joueur, 22 décembre

Quarante-cinq tests DOM relus cherchent maintenant les commandes par rôle et agissent par clic, clavier ou toucher. Les événements que le navigateur émet seul sont comptés par le lint et ne peuvent que baisser. Deux de ces tests sont alignés sur le lot du cycle de vie, avec ou sans sa fusion. Ils attrapent les 463 défauts volontaires que les anciens attrapaient. Le détail est dans la [fiche de cette dette](DETTE-tests-dom-2026-12-22.md).

## Parcours navigateur réécrits, 22 décembre

Trente-trois parcours hors combat passent par les commandes visibles et un pont de moteur simulé commun. Le détail, les contre-épreuves et la dette restante sont dans la [fiche du lot](DETTE-parcours-2026-12-22.md). Le 23 décembre, les six anciens parcours rouges sont réécrits et sept défauts d’écran corrigés, dont un héros affiché deux fois et une erreur React à chaque achat, ces deux derniers maintenant corrigés à la source pour toutes les listes et tous les boutons créés par le jeu ; les modules modifiés gardent une couverture de 100 %. Les huit derniers parcours rouges sont ensuite traités et trois défauts d’écran corrigés : largeur des commandes de la ville, animations réduites, liste ouverte d’un sélecteur désactivé. Un quatrième touchait le site publié : quatre cartes en double, retéléchargées à chaque lancement.

La publication 51169647291 a cinq contrôles verts sur six. L’essai de la taverne cherchait le bouton « Plus », alors que « Fiche » s’affiche maintenant seule. L’essai de transfert appuyait sur « Tout vers » avant que le panneau affiche la fin du déplacement, et l’appui était ignoré. Les deux essais suivent l’écran affiché. Reste : suivre la nouvelle publication, puis qualifier les lots réunis.

## Qualification raccourcie, 22 décembre

`gameplay` et les autres suites longues se partagent entre machines, avec la preuve que chaque écran est comparé une fois. La mesure native du comparateur est refaite et les paquets des navigateurs sont partagés. Un vrai écart de couleur fait toujours échouer la comparaison. Mesures et limites dans la [fiche CI](CI-qualification-2026-12-22.md). Pages partage maintenant ces paquets et la même règle de réutilisation des captures ; la capture instable de `commander-tree` est corrigée. La qualification capture tous les écrans et refuse un paquet altéré. Une contre-épreuve sur GitHub le confirme pour le paquet. L’essai complet de Pages donne les mêmes résultats que `main` : « tavern army details » et « town army transfer » (WebKit) échouaient des deux côtés ; `main` les a corrigés depuis (`45b1ef05`).

Cinq parcours réécrits (`wog-options-layout`, `setup-accordions`, `lobby-income`, `lobby-visual`, `wog-options-stability`) sont rattachés à leurs preuves natives. Une réécriture de parcours lié à une preuve ERA doit relancer les tests de liaison.

## Tests DOM écrits comme un joueur, 22 décembre

Trente-neuf tests DOM cherchent maintenant les commandes par rôle et agissent par clic, clavier ou toucher. Le détail est dans la [fiche de cette dette](DETTE-tests-dom-2026-12-22.md).

Trois parcours réécrits (`lobby-income`, `lobby-visual`, `wog-options-stability`) sont rattachés à leurs preuves natives. Une réécriture de parcours lié à une preuve ERA doit relancer les tests de liaison.

## Scripts natifs de G4 relancés, 22 décembre

La branche `quality/agent-g4-20261222` rejoue `g4-native-scripts.yml` sur l’interface actuelle, avec quatre machines à la fois.

Les dix essais natifs passent ([exécution 51142427670](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51142427670)). La vérification des exceptions a trouvé un défaut en paysage : le salon en ligne affichait les boutons du jeu par-dessus les siens, sous une barre qui cachait son titre. La barre d’actions est maintenant vide sous le salon et le marché mobiles, et revient en vue classique.

Les critères de sortie, les exceptions et les points encore ouverts sont dans [Preuves G3 et G4](G3-G4-preuves-2026-12-22.md).

Le canvas du jeu quitte la page au menu principal, à la préparation, au chargement et dans les campagnes. Les deux tests ajoutés échouent sur l’ancien code.

En combat, l’étiquette « Follow camera » s’affiche « Caméra de suivi » en français et suit le changement de langue.

Un contrôle bloquant refuse les masquages par opacité, découpe ou déplacement hors écran. Les règles CSS qui cachent un élément ont été [relues une par une](G4-revue-masquages-2026-12-22.md) et les règles mortes ou en double sont supprimées.

La publication attend maintenant un job parallèle qui rejoue les parcours de cycle de vie et d’accessibilité de l’enveloppe.

Le canvas du jeu reste affiché pendant le chargement d’une partie, même quand le moteur annonce encore le menu.

Vérifié avec le vrai moteur : l’image de chargement est visible dès l’appui sur « Commencer l’aventure ».

Le workflow `g3-lifecycle.yml` n’a plus de déclencheur de branche.

Le contrôle des masquages lit aussi les scripts et les variables CSS. Douze règles de masquage de plus sont supprimées.

La branche du lot G4 est réunie avec `quality/agents-20261222`. Deux parcours réécrits sans être rattachés à leur preuve native, `setup-accordions` et `wog-options-layout`, faisaient échouer un test de liaison. Ils passent dans les deux navigateurs et leurs empreintes sont enregistrées. Les décors des deux parcours de construction ne contiennent plus le pied « Retour » que le jeu ne monte plus.

Un test vérifie que la feuille d’échange retrouve son « Retour » après la feuille de construction.

Le second passage des masquages ne change aucune des 904 images comparées sur le serveur. Les dix scripts natifs de G4 sont verts sur `ac769753`.

Le second lot, `quality/agent-dom-b-20261222`, repart de ces auxiliaires. Ses 7 premiers groupes, 73 tests, sont réécrits : 726 exceptions supprimées. La suite DOM entière ne perd aucune couverture. Leurs signaux simulés sont devenus de vraies actions quand jsdom le permet, et les autres sont regroupés et comptés. Cinq défauts du jeu trouvés par ces tests sont corrigés : focus de la vitesse et du scénario, deux noms accessibles et geste à deux doigts en combat. La suite DOM réunie passe : 1 022 tests. Le détail et les défauts constatés sont dans la [seconde fiche](DETTE-tests-dom-b-2026-12-22.md).
Le second lot, `quality/agent-dom-b-20261222`, repart de ces auxiliaires. Ses 7 premiers groupes, 73 tests, sont réécrits : 726 exceptions supprimées. La suite DOM entière ne perd aucune couverture. Leurs signaux simulés sont devenus de vraies actions quand jsdom le permet, et les autres sont regroupés et comptés. Le détail et les défauts constatés sont dans la [seconde fiche](DETTE-tests-dom-b-2026-12-22.md).

Les soixante-douze tests DOM du lot C passent par des gestes de joueur et des requêtes accessibles. Suite complète verte, 1 924 tests. Preuves dans la [fiche du lot](DETTE-tests-dom-c-2026-12-22.md). Le lot C réunit aussi les lots A et B et la branche commune.

Les entrées des menus ouverts par `createPopupMenu` ont maintenant le rôle `menuitem`, dans l’échange entre héros comme dans la répartition des troupes. Un test vérifie ces rôles.

La suite du lot C réécrit treize autres fichiers. Leurs aides rejoignent `mobile-user-fixtures.mjs` et `browser-signal-fixtures.mjs`. Seul `touch-interactions`, contrat technique, garde des exceptions `no-dom-test-bypass`. Les signaux qui restent sont comptés dans `browser-signal-baseline.json`. La mesure de couverture a montré quatre gardes que les gestes ne passaient plus, et chacune a retrouvé son contrôle. Le long test de la guilde des voleurs a son propre fichier, en trois parcours.

Réveil de la page et sauvegarde sur `quality/agent-timers2-20261223` : deux minuteries de moins, 35 appels hérités restants dans `web/`. Celles qui restent et leurs raisons sont dans la [fiche des minuteries](TIMERS-2026-12-22.md), avec deux défauts trouvés et non corrigés. Suite d’interface complète verte, vrai jeu contrôlé dans Chromium et WebKit.

La qualification 51214961826 du lot réuni (`52a409d7`) a refusé trois modules sans mesure complète. `online-login.mjs` est couvert depuis la fusion des tests d’interface B. `stable-capture.mjs` a maintenant ses tests. `lint.mjs` retrouve son contenu mesuré ; le contrôle des signaux passe dans `check-browser-signals.mjs`, lancé par la même commande `lint`.

Huit parcours natifs pilotés par l’état publié du moteur, détail dans la [fiche du lot C](DETTE-parcours-c-2026-12-22.md).

La mesure des performances en combat et la navigation des villes suivent aussi l’état du moteur ; contre-épreuves dans la fiche du lot C.

Le parcours Adibou accepte un tour supplémentaire dû au moral ; la guilde des voleurs et la préparation de partie suivent l’état du moteur.

La mini-carte et la machine de guerre en ville suivent aussi l’état du moteur.

Trois passages verts par parcours réécrit du lot C sur Chromium et WebKit, sauf la mesure des performances, à confirmer sur GitHub Actions.

La publication 51194735568 a cinq contrôles verts sur six. Le transfert de troupes sous WebKit y échoue encore, alors qu’il passe sur le serveur. L’outil de test fait défiler le panneau de 134 px puis appuie aussitôt, et le jeu rejette un appui dont la cible bouge. L’essai fait maintenant défiler avant d’appuyer, et affiche le panneau en cas d’échec. La cause sur GitHub reste une déduction jusqu’au prochain passage.

Réveil de la page et sauvegarde sur `quality/agent-timers2-20261223` : cinq minuteries de moins, 32 appels hérités restants dans `web/`. Celles qui restent et leurs raisons sont dans la [fiche des minuteries](TIMERS-2026-12-22.md), avec quatre défauts corrigés : troupe choisie perdue après un transfert sans réponse, « Commencer » bloqué après un choix de carte sans réponse, bulle d’appui long fermée par la précédente, et défilement vers un champ annulé après un retour dans l’onglet.

En paysage, « Retour » ne recouvre plus la fin des listes de villes, de châteaux, de créatures à inspecter et de héros pour l’échange. Il est dans la colonne de droite ; les captures en portrait sont identiques. Voir [la fiche](DEFAUTS-listes-titres-2026-12-23.md).

Corrections de la relecture sur `quality/agent-relecture-20261223` :

- Un lancement raté ramène au menu avec un message en français ou en anglais. Le cas réel est une connexion perdue avant le début de la partie : le moteur ferme le salon et l’écran de chargement sans rien annoncer. L’image de chargement reste affichée pendant un lancement normal. Le générateur de carte aléatoire est aussi libéré.
- Des tests échouent de nouveau si une carte coupée continue d’être peinte, si un geste survit au retrait de la scène ou si le nom d’une partie redevient traduisible.
- Le parcours du recrutement vérifie de nouveau la barre de ressources du hall.
- Une capture encore survolée au dernier essai échoue. Aucun survol inévitable n’a été trouvé dans la matrice téléphone et tablette.

Reste à faire : couper une vraie connexion en ligne pendant un lancement, car les tests simulent les états du moteur. Prochaine action : réunir cette branche, puis qualifier l’ensemble.

Quatre défauts sur petits écrans sont corrigés sans masquage : ressources à 320 px, barre d’actions sans héros, libellés des réglages, prix d’évolution. Sept suites visuelles changent. Voir [la fiche](DEFAUTS-petits-ecrans-2026-12-23.md).

## Second lot de parcours, 22 décembre

Quatre parcours navigateur appelés par la publication passent par des actions visibles et un auxiliaire de page commun.

Le transfert d’armées dans le vrai jeu et 26 parcours de composants passent à leur tour par des actions visibles. Détail dans la [fiche du lot](DETTE-parcours-b-2026-12-22.md).

Les 31 parcours du lot `parcours-b` ont chacun trois passages verts de suite dans les deux navigateurs.

Les deux lots de parcours sont réunis avec un seul auxiliaire, `engine-bridge-fixture.mjs`. `tests/quality/page-scripts.mjs` compte les scripts de page que le lint ne lit pas ; sa référence ne peut que baisser.

Les 117 parcours orphelins en échec sont triés avec leur preuve, sans suppression. Le tri relève trois défauts d’affichage réels : ressources serrées à 320 px, barre d’actions coupée sur une carte sans héros et libellés de réglages étroits.

Six de ces parcours, encore utiles au joueur, sont réécrits par des actions visibles : marché, fiche créature, commandes en paysage, langues, villes et progression.

Le bâtisseur ne s’ouvre plus avec un défilement variable sous WebKit. La cause et les preuves sont dans la fiche `DETTE-parcours-b-2026-12-22.md`.

Les parcours du lot B sont rejoués avec les entrées de menu `menuitem`. Un seul échoue, sur un défaut du jeu à 320 px décrit dans `DETTE-parcours-b-2026-12-22.md`.

Les ressources restent sur trois rangées jusqu’à 374 px de large, et les parcours des petits écrans et du bâtisseur sont lancés par la CI. Mesures dans `DEFAUTS-petits-ecrans-2026-12-23.md`.

Boutons recouverts et noms de campagnes, sur la même branche :

- Les boutons signalés sur les campagnes et le chargement d’une partie ne gênent pas le joueur. Le montage de la matrice annonçait une connexion sans destination, puis un écran que le moteur n’ouvre pas à ce moment-là. Le bandeau « Ouverture des options de partie » restait donc affiché. La matrice termine maintenant le lancement comme le moteur. Un bandeau réellement bloqué est toujours signalé.
- Les noms de campagnes et de scénarios restent ceux de l’auteur, dans la liste, le titre et le sélecteur. « Terminé » et « Verrouillé » suivent la langue.

Changement visible : l’écran `campaigns` en français, suite `gameplay`. Prochaine action : réunir cette branche, puis qualifier l’ensemble.



Construire n’ouvre plus la liste des catégories sous le doigt, et le nom du mithril sans icône tient dans sa rangée jusqu’à 374 px.

Réveil de la page et sauvegarde sur `quality/agent-timers2-20261223` : trois minuteries de moins, 34 appels hérités restants dans `web/`. Celles qui restent et leurs raisons sont dans la [fiche des minuteries](TIMERS-2026-12-22.md), avec trois défauts corrigés : « Commencer » bloqué après un choix de carte sans réponse, bulle d’appui long fermée par la précédente, et défilement vers un champ annulé après un retour dans l’onglet.

Deux parcours natifs, `adibou-native` et `army-management-native`, cherchent les entrées du menu « Plus » de l’armée par leur nouveau rôle `menuitem`.

Le test des noms de campagnes lit le dictionnaire depuis son propre dossier : il passe quel que soit le dossier de lancement.

Construire n’ouvre plus la liste des catégories sous le doigt, et le nom du mithril sans icône tient dans sa rangée jusqu’à 374 px.

### Publication du 23 décembre, 5 h 30

La [qualification 51240788279](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51240788279) est verte sur `82eaefdf` : 343 modules mesurés à 100 %. Neuf suites visuelles changent et leurs écrans ont été relus : ressources sur trois rangées jusqu’à 374 px, libellés des réglages, salon en ligne, inspection de combat en paysage, chargement et noms de campagnes. `pages.yml` pointe vers cette preuve.

Reste : vérifier la publication, rejouer G2, puis valider les portes sur une révision commune. À 360 px, le titre « Campagnes » touche la phrase voisine ; ce défaut existait avant ce lot.

Deux parcours natifs, `adibou-native` et `army-management-native`, cherchent les entrées du menu « Plus » de l’armée par leur nouveau rôle `menuitem`.

`wog-campaign-army-layout` et `army-accessible` étaient dépassés, sans régression du jeu. Ils sont réécrits avec de vrais gestes ; détail dans `DETTE-tests-dom-c-2026-12-22.md`.

Sur `quality/agent-titres-20261223`, le titre et la phrase de la liste des campagnes occupent deux lignes, et les en-têtes de campagne passent sous la barre du haut en paysage. Les autres en-têtes de la matrice ont été mesurés. Détail dans `DEFAUTS-titres-2026-12-23.md`. Prochaine action : réunir cette branche, puis qualifier l’ensemble.

### Première publication refusée du 23 décembre, 6 h 40

La [publication 51246907926](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51246907926) a échoué sur deux contrôles et n’a rien mis en ligne. Quatre causes, toutes traitées :

- Au doigt, un bouton de menu ne prenait pas le focus avant l’ouverture. Après « Laisser une troupe », « Annuler » rendait donc le focus à la troupe et pas au bouton « … ». `web/ui/menu.mjs` donne maintenant le focus au bouton avant d’ouvrir. Vérifié avec le vrai jeu dans Chromium et WebKit.
- `engine-bridge-fixture.mjs` chargeait `sharp`, absent du contrôle `packaged-game`. Le module est chargé seulement par la mesure de couleur.
- `wog-options-stability-e2e.mjs` mesurait pendant l’ouverture du panneau. Il attend le repos avant de faire défiler (8 réussites sur 8).
- Le moteur a signalé une fois « No free channels available » pour le son des boutons. Le parcours classique affiche ce message sans échouer.

La qualification sur branche ne rejoue pas les contrôles `packaged-game` et `quality` de `pages.yml` : les lancer avec le jeu assemblé avant de publier.

### Seconde publication du 23 décembre, 7 h 55

La [qualification 51264131410](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51264131410) est verte sur `80e807ef`. Les en-têtes des campagnes ont été relus sur les captures. Les contrôles rouges ou non joués de la première tentative ont été rejoués sur le Mac avec le jeu assemblé : tous verts. Prochaine action : vérifier la publication, puis rejouer G2.

`mobile-visual-refinement` est réécrit par des actions visibles : dix écrans, trois passages verts dans Chromium et WebKit.

`creature-overlay-bounds` contrôle maintenant les marges de l’encoche et de l’indicateur d’accueil sur quatre tailles de téléphone.

Parcours `battle-guidance` : réécrit, sans style de masquage ajouté. Détail dans la fiche [DETTE-parcours-b](DETTE-parcours-b-2026-12-22.md).

Parcours `ui-screen-adapters` : réécrit, sans style de masquage ajouté. Détail dans la fiche [DETTE-parcours-b](DETTE-parcours-b-2026-12-22.md).

Parcours `new-game-in-session` : réécrit, sans style de masquage ajouté. Détail dans la fiche [DETTE-parcours-b](DETTE-parcours-b-2026-12-22.md).

Publication plus courte : la qualification joue maintenant le jeu assemblé et les parcours de `quality`, et la publication reprend ces résultats et les comparaisons visuelles si le code, la référence et les déclarations sont identiques. Règles dans [le guide visuel](../../visual-comparisons.md#résultats-repris-de-la-qualification). Reste à confirmer sur une qualification puis une publication réelles.

## Relais du 23 décembre, 9 h 40

- **Delta :** relectures visuelles de G2 consignées dans le registre. Aucun changement du jeu.
- **Validations :** publication, G3 et scripts natifs de G4 verts sur `429ef11e`. G2 : 26 témoins verts, 15 en écart voulu et relus.
- **Reste :** sept règles de masquage, G2 à rejouer, validation commune de G0 à G5.
- **Prochaine action :** qualifier cette branche, puis la publier avec la reprise des contrôles.

## Relais du 23 décembre, 10 h

- **Delta :** preuve de couverture épinglée sur la qualification 51288288388, `b360fc00`, 345 modules à 100 %. Aucun changement du jeu.
- **Validations :** qualification verte en 19 minutes, avec le jeu assemblé et les parcours de publication.
- **Reste :** vérifier que la publication reprend bien ces contrôles, puis rejouer G2.
- **Prochaine action :** suivre `pages.yml` sur ce commit.

## Matrice des parcours de G1, 23 décembre

- **Delta :** [player-journeys.json](../player-journeys.json) décrit 71 fonctions du joueur, tirées des 144 modules de `web/`. Chacune indique sa réussite, son échec, son annulation, sa reprise et sa preuve avec le vrai moteur. Aucun changement du jeu ni des workflows.
- **Contrôle :** `tests/quality/player-journeys.test.mjs` refuse un fichier ou un titre de test absent, un test désactivé, un contrôle que la CI n’appelle pas, un module sans fonction et un manque non déclaré. Le nombre de manques ne peut pas monter sans modifier ce test. Il suit les scripts des workflows, sans lire les conditions des étapes ni les noms composés par une matrice, comme dans `g4-native-scripts.yml`.
- **Reste :** 56 manques, dont 41 preuves avec le vrai moteur. Le fort de la colline n’a aucun test appelé : ses deux modules comptent à 100 % grâce à une ancienne mesure reportée.
- **Limite :** les tests ont été choisis d’après leur titre, et les cas douteux d’après leur code. Le contrôle ne juge pas la valeur d’une assertion.
- **Prochaine action :** brancher dans la CI les parcours natifs déjà réécrits, puis écrire ceux qui manquent.

Sur `quality/agent-choix-20261223`, les fenêtres de choix du château, de la carte et de la sauvegarde sont remises en ordre en paysage, et les noms du moteur ne sont plus retraduits. Aucun style de masquage ajouté. Détail dans la fiche [DETTE-parcours-b](DETTE-parcours-b-2026-12-22.md).

Fusion de `quality/agent-choix-20261223` dans `quality/agent-matrice-20261223` le 23 décembre : les seuls changements du jeu de cette branche viennent de ce lot déjà relu.

## Job du vrai moteur, 23 décembre

- **Delta :** job parallèle `engine` dans `qualify-lot.yml`, une partie de 12 minutes au plus par fichier de `tests/quality/engine-journeys/`. `pages.yml` reprend ces résultats ou rejoue les parcours. Premier parcours branché : `new-game-in-session`. Aucun changement du jeu.
- **Serveur :** ces parcours bloquent le service worker, donc le job sert le jeu avec les en-têtes d’isolation. Sans eux, le menu n’apparaît pas.
- **Ajouter un lot :** créer son propre fichier de liste, puis remplacer le manque par la preuve dans `player-journeys.json`, avec le job `engine`, et retirer sa ligne de `acceptedGaps`. Ne pas modifier les workflows.
- **Validations :** tests de la matrice et de la reprise verts en local. Le job n’a encore tourné sur aucun runner.
- **Prochaine action :** brancher les autres parcours déjà réécrits, avec leur durée mesurée.
- **Commit :** les listes et leurs tests sont dans `ff3c8590`, les deux workflows dans le commit suivant. Partir du second.

## États manquants des parcours, 23 décembre

- **Delta :** onze manques comblés par cinq fichiers de tests DOM. Fort de la colline (réussite, refus faute d’or, départ, réponse tardive), chantier naval et compagnon refusés, campagne et introduction en échec, sauvegarde refusée, placement et cible de siège abandonnés. 44 manques restent. Aucun changement du jeu.
- **Limite :** ces tests simulent les réponses du moteur. La preuve avec le vrai moteur reste une ligne à part. Pour le fort de la colline, ils visent l’écran, pas `hill-fort-bridge.mjs` qui le relie au moteur.
- **Validations :** les cinq fichiers et la matrice sont verts en local. Couverture complète non remesurée.
- **Prochaine action :** brancher les parcours du vrai moteur avec leur durée mesurée.

Sur `quality/agent-cartes-20261223`, les cartes de statistiques gardent leurs nombres dans leur case jusqu’à cinq chiffres, et la liste de campagnes vide est traduite. Détail dans `DEFAUTS-cartes-2026-12-23.md`. Prochaine action : réunir cette branche, ajouter les deux essais à `pages.yml`, puis qualifier l’ensemble.

## Relais du 23 décembre, 11 h 15

- **Delta :** fenêtres de choix lisibles en paysage, noms du moteur non retraduits, statistiques de troupes sans chevauchement. Preuve de couverture épinglée sur la qualification 51301109102.
- **Validations :** qualification verte sur `5623e855`. Captures changées relues : recrutement, échange, armée du héros, campagnes vides, amélioration de créature.
- **Reste :** matrice des parcours du joueur pour G1, réunion du lot G4, puis une version sans changement du jeu.
- **Prochaine action :** suivre `pages.yml` sur ce commit.

## Relais du 23 décembre, 11 h 35

- **Constat :** la publication 51306201849 s’est arrêtée. `qualification-accept.test.mjs` héritait des variables `GOONK_*` et `GITHUB_*` du job, dont les changements visuels déclarés. Le jeu n’est pas en cause et le site n’a pas changé.
- **Delta :** le test n’hérite plus de ces variables. Les huit règles de masquage bornées sont réunies, avec leur parcours.
- **Prochaine action :** qualifier, puis publier avec la reprise des contrôles.
- **Validations :** qualification 51309044126 verte sur `c36263ea`, preuve de couverture épinglée dessus. Prochaine action : suivre `pages.yml` sur ce commit.

Sur `quality/agent-salon-20261223`, les commandes du salon en ligne restent entières en paysage, « Retour » d’une fenêtre de choix ne passe plus la page en plein écran, et six noms de sorts ne mélangent plus les deux langues. Aucun style de masquage ajouté. Prochaine action : réunir la branche, puis la qualifier.

Suite de `quality/agent-salon-20261223` : la barre du royaume reste visible en portrait pendant les achats de la Tour d’émeraude et des bannières ; aucune règle de masquage ajoutée. Les panneaux gardent leur croix sans second bouton « Retour », qui faisait la même chose. Le parcours `bounded-concealment` vérifie maintenant ces deux règles. Les libellés du générateur de carte et de l’équipement sont traduits.

## Relais du 23 décembre, 13 h 25

- **Delta :** publication du lot du salon en ligne. Seuls les numéros de preuve de couverture et les relais changent depuis `3cb9cc66`.
- **Validations :** [qualification verte](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51326903167). Avec le vrai jeu, `army-management-native-e2e` réussit. `mobile-garrison-native-e2e` échoue de la même façon sur la version en ligne. `town-navigation-native-e2e` et `troop-deployment-native-e2e` n’atteignent pas le menu sur le serveur Linux de test ; leur résultat reste inconnu.
- **Reste :** 23 preuves avec le vrai moteur dans la matrice G1, puis la validation commune de G0 à G5.
- **Prochaine action :** suivre `pages.yml` sur ce commit.

Exceptions bornées : les huit règles de masquage restantes ont un parcours avec contre-épreuve, sans changement du jeu. Détail et défauts constatés dans la [revue des masquages](G4-revue-masquages-2026-12-22.md#exceptions-bornées-23-décembre).

## Parcours du vrai moteur branchés, 23 décembre

- **Delta :** douze parcours déjà réécrits et quatre nouveaux sont dans le job `engine`, en sept parties. Nouveaux : salon en ligne, deux joueurs sur le même appareil, réglages de déplacement et de combat, vrai jeu sans réseau. Un treizième, `offline-play`, joue les pages d’essai de l’installation hors ligne dans `quality`. Aucun changement du jeu. 23 manques restent.
- **Salon :** `local-lobby.mjs` remplace le salon dans le processus du test. L’adresse publiée est réécrite vers un nom qui n’existe pas, donc aucun salon extérieur n’est contacté. L’hôte joue dans Chromium et l’invité dans WebKit.
- **Mise à l’écart :** `shared-device-native-e2e.mjs` remplace l’ancien `one-on-one-e2e.mjs`, qu’aucun contrôle n’appelait.
- **Défaut du salon en ligne, corrigé le 23 décembre :** la case « Autoriser la triche » se cochait sans effet. Voir « Deux défauts du moteur ».
- **Validations :** toutes les listes ont été jouées par `engine-journeys.sh` sur un serveur Linux partagé, avec le jeu publié : tout est vert. Durées additionnées par partie : exploration 412 s, installation 251 s et 253 s, salon 190 s, préparation 377 s, services 290 s et 293 s. La répartition finale en sept parties n’a pas été rejouée telle quelle. Suite Vitest complète : 2 266 tests verts sur ce serveur ; les quatre autres demandent la commande `zip`, qui y manque, et passent sur le Mac. Le job n’a encore tourné sur aucun runner.
- **À surveiller :** `battle-guidance` a échoué une fois dans WebKit, carte absente après 120 secondes. Dix autres essais complets et 110 chargements de carte dans WebKit sont passés. Cause non établie. Un échec affiche désormais les derniers messages du moteur.
- **Limites :** le plein écran, distinct de la rotation, n’est pas joué avec le moteur. La partie du salon s’arrête à l’arrivée des deux joueurs sur la carte. Le jeu sans réseau n’est joué que dans Chromium.
- **Prochaine action :** qualifier la branche et relever la durée de chaque partie, limitée à 12 minutes.

Sur `quality/agent-moteur-ville-20261223`, trois parcours jouent avec le vrai moteur douze fonctions du héros, de la ville et de la carte (`tests/quality/engine-journeys/ville-1.txt`), sans changement du jeu ; le bâtisseur reste sans preuve, et le défaut trouvé sur « Annuler » est corrigé plus bas.

Le parcours du héros échange aussi des troupes avec la garnison, dans les deux sens.

Sur `quality/agent-moteur-combat-20261223`, une campagne réelle (bonus, introduction, quatre messages) et un combat (attendre, défendre, fuite refusée puis menée jusqu’à la taverne) se jouent avec le vrai moteur sous Chromium et WebKit. S’y ajoutent une réponse à un dialogue scripté, un siège avec score, et un portail de ville suivi d’un rechargement puis de la suppression de la sauvegarde. Ce dernier parcours est réservé à Chromium, car WebKit sans profil garde les sauvegardes en mémoire. Contre-épreuves : quatre sabotages du jeu font échouer le parcours concerné. Durées sur le serveur Linux partagé : 7 min 23 et 7 min 53. Prochaine action : faire jouer `combat-1.txt` et `combat-2.txt` par le job du vrai moteur et relever sa durée.

## Relais du 23 décembre, 14 h 15

- **Publication :** [51331916023](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51331916023) verte sur `7ea581c3`.
- **Vérification :** [51334118920](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51334118920) rouge sur deux points. La liste des villes n’a plus de bouton « Retour » depuis cette publication ; `town-navigation-native-e2e` contrôle maintenant la croix. `stat-cards-e2e` a atteint sa limite de 8 minutes ; cet arrêt a fermé WebKit.
- **Reste :** trois preuves avec le vrai moteur, le bâtisseur et les deux parcours de partie hébergée.
- **Prochaine action :** lire la qualification de cette branche, puis réunir les dernières preuves.

## Bâtisseur et parties hébergées avec le vrai moteur, 23 décembre

- **Delta :** trois manques comblés, aucun ne reste une fois les lots réunis. `builder-native-e2e` devient bâtisseur dans la grotte mystérieuse, puis démolit la forge du château. `hosted-match-native-e2e` crée une partie dans Chromium, la rejoint dans WebKit et passe le tour. Les deux pages sont ensuite rechargées et le serveur arrêté ; chaque joueur reprend sa place depuis le tour enregistré. Branche réunie avec `7ea581c3`. Aucun changement du jeu.
- **Tirage de la grotte :** la page d’essai fixe la graine du serveur à 35 dans les réglages du moteur. Si le tirage change, l’échec nomme la graine.
- **Serveur de partie :** `match-server.sh` compile le `vcmiserver` des sources publiques, sans les modifier. La partie `hosted-1` du job `engine` le garde en cache. Dans `pages.yml`, il n’est compilé que si les parcours du moteur ne sont pas repris de la qualification.
- **Limite :** `local-match-host.mjs` remplace le relais privé dans le processus du test. Il est écrit d’après les appels de la page publique. La preuve couvre la page, le moteur du navigateur et le serveur natif, pas le code du relais ni sa mise en veille.
- **Validations :** sur le serveur Linux partagé, avec le jeu de `7ea581c3`, quatre essais des parties hébergées et deux du bâtisseur sont verts. Avec le jeu précédent, `engine-journeys.sh hosted-1` est vert sur quatre cœurs : 9 min 26 s avec la compilation, 1 min 05 s ensuite. Le bâtisseur ajoute environ 48 s à `services-2`. Aucun des deux n’a encore tourné sur GitHub.
- **Compilation du serveur, non corrigé :** avec des bibliothèques partagées, l’édition de liens échoue, car `ResourceInstanceConstructor` n’est pas exportée. Le script utilise `ENABLE_STATIC_LIBS=ON`.
- **Version du serveur hébergé, à mettre à jour :** le serveur de partie déployé séparément suit une révision du moteur de novembre, antérieure aux changements du format d’enregistrement de décembre. `HostedRestoreServer.h` refuse une page de version différente. Déduit des sources, non essayé en production.
- **Appui traversant, corrigé dans la section suivante :** sur le menu multijoueur, un seul appui sur « Serveur dédié » active aussi ce qui apparaît sous le doigt. À 844 × 390, la fenêtre se referme aussitôt dans Chromium et WebKit ; à 390 × 844 dans WebKit, la création s’ouvre. L’ouverture se fait au relâchement et le clic qui suit tombe dans la fenêtre. Constaté avec des appuis simulés sur la version précédente du jeu, pas sur un vrai téléphone. Le parcours joue donc à 768 × 1024.
- **Prochaine action :** qualifier la branche et relever la durée des huit parties, dont `hosted-1` sans cache.

## Relais du 23 décembre, 15 h 20

- **Vérification :** [51343599698](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51343599698) joue les parties hébergées, les campagnes, les sièges et la démolition avec succès. Trois contrôles restent rouges.
- **Cartes de statistiques :** limite de 8 minutes atteinte. Le contrôle capture maintenant la seule bande mesurée au lieu de l’écran entier, et les deux navigateurs tournent en parallèle : 86 s sur le serveur de test au lieu de 465 s. Sur la même page, les deux mesures diffèrent d’au plus 3 pour un seuil de 185.
- **Mairie sous WebKit :** l’aperçu animé (commande 60) part 320 ms après l’ouverture et précède la fermeture sur un runner lent. Le contrôle ne compte plus cet aperçu parmi les ordres du joueur.
- **Jeu sans réseau :** le menu n’est pas revenu après 120 s dans cette vérification, mais dans la précédente oui. Douze essais sur douze passent sur le serveur chargé. Cause non établie ; un nouvel échec donnera l’écran affiché et les requêtes refusées.
- **Prochaine action :** lire la nouvelle qualification, publier sans changer le jeu, puis rejouer G2, G3 et G4 sur cette publication.

## Relais du 23 décembre, 16 h 10

- **Qualification :** [51356644388](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51356644388) verte sur `3d3230c8` au second essai. Au premier, tout passait sauf `hero-growth` : le menu de la fiche du héros n’a pas montré « Henchman » en 30 s. Seul ce groupe a été rejoué. Trente-six essais simultanés passent sur le serveur de test ; cause non établie, recherche en cours.
- **Delta publié :** preuves et tests seulement, aucun changement du jeu depuis `7ea581c3`.
- **Prochaine action :** suivre la publication, puis rejouer G2, G3 et G4 sur cette révision.

## Marche instable dans les parcours de services, 23 décembre

- **Cause, dans le parcours :** avec le réglage d’origine, toucher la carte suffit et le jeu part aussitôt. Le parcours touchait ensuite « Move ». Sur un trajet d’un pas, le héros arrivait parfois avant, et le bouton était déjà grisé. Les traces montrent un ordre de marche automatique et une arrivée normale dans les dix échecs relevés.
- **Correction :** `playServices` décoche « One-click movement » dans les réglages, comme un joueur. Le trajet reste affiché jusqu’à « Move ». Aucun délai, aucune relance, aucun changement du jeu.
- **Preuves, moteur 0.4.323 en ligne :** dix-huit parcours simultanés donnaient dix échecs ; 54 essais sur 54 passent maintenant sous cette charge dans Chromium. WebKit passe trois fois, `hero-growth` et `town-purchases` une fois par navigateur.
- **Reste :** six autres parcours touchent aussi « Move » après la carte : `builder`, `battle-performance`, `battle-target-picker`, `retreat`, `siege-victory` et `town-war-machine-residency`. Leur risque est déduit du code, sans échec observé dans ce lot.

## Relais du 23 décembre, 16 h 20

- **Publication :** [51364597005](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51364597005) arrêtée. Un essai rejoué laisse deux artefacts `qualified-results` et la reprise les refusait, donc tout recommençait. `findArtifact` retient maintenant le dernier essai et refuse encore deux artefacts de même date. Le site reste sur `7ea581c3`.
- **Parcours de marche :** six autres parcours décochent « One-click movement » avant de toucher « Move », comme `map-services`. Épreuve sous charge en cours sur `quality/agent-marche-20261223`.
- **Prochaine action :** lire la qualification, publier sans changer le jeu, puis rejouer G2, G3 et G4.

## Relais du 23 décembre, 17 h

- **Qualification [51366051996](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51366051996) :** un seul échec, `town-purchases` ne trouve jamais « Loan bank ». Avec l’échec précédent sur « Henchman », les deux boutons absents dépendent d’une option WoG choisie avant le départ.
- **Recherche :** 36 choix sur 36 confirmés sur le serveur d’essai, cause non reproduite. Le parcours vérifie maintenant que l’option est cochée, enregistrée par le moteur et conservée jusqu’au départ. Un prochain échec dira à quelle étape elle se perd.
- **Prochaine action :** lire la nouvelle qualification, publier sans changer le jeu, puis rejouer G2, G3 et G4.

## Relais du 23 décembre, 17 h 35

- **Qualification [51376183104](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51376183104) :** verte au second essai. Au premier, `installation-2` et `combat-1` ont échoué au démarrage du jeu ; seuls ces deux groupes ont été rejoués.
- **Lancement hors ligne :** la trace montre un démarrage en mode temporaire. Le navigateur n’avait pas gardé les données, et l’essai ne le vérifiait pas avant de couper le réseau. La raison du refus de stockage n’est pas connue. L’échec de la campagne, un menu absent après quatre minutes, reste sans cause établie.
- **Prochaine action :** publier sans changer le jeu, rejouer G2, G3 et G4 sur `main`, puis faire tourner l’essai hors ligne dans un profil enregistré sur le disque.

## Relais du 23 décembre, 17 h 55

- **Publication [51383286373](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51383286373) :** verte sur `77a7f632`, jeu inchangé. Les contrôles G2, G3 et G4 tournent sur cette version.
- **Démarrages ratés :** une fenêtre privée de Chromium garde les 758 Mo du jeu en mémoire. Avec 14 Go et quatre cœurs, l’ancien essai hors ligne échoue deux fois sur quatre, menu absent. Avec un profil enregistré sur le disque, il réussit sept fois sur sept et la campagne trois fois sur trois. Les parcours Chromium de `native-journey.mjs` utilisent maintenant ce profil. L’essai hors ligne vérifie aussi que le jeu est bien gardé avant de couper le réseau.
- **Consignes :** l’usage d’un serveur Hyperstack est autorisé et décrit dans `coordination.md`.
- **Prochaine action :** noter la validation commune, puis qualifier les corrections du jeu.

## Un appui n’ouvre qu’une fenêtre, 23 décembre

- **Cause :** `bindPress` et `protectTouchClicks` agissent au relâchement (`pointerup`). Le navigateur envoie ensuite `mousedown` et `click` à l’élément alors placé sous le doigt. Quand l’action vient d’ouvrir une fenêtre, ce clic tombe sur un de ses boutons. La garde existante ne protégeait que le bouton touché ou l’écran principal, pas une fenêtre ouverte en dehors.
- **Delta :** dans `web/mobile-press.mjs`, la fin de l’appui reste attachée au bouton touché. Un `mousedown` ou un `click` du même appui qui vise un autre élément est arrêté. La garde se retire à ce clic, à l’appui suivant ou à la première touche du clavier. Aucun délai ajouté, aucun style changé. Toutes les commandes qui passent par ces deux fonctions en profitent.
- **Essais :** `tap-through-e2e` appuie à cinq endroits de « Serveur dédié », en 844 × 390 et 390 × 844, en français et en anglais, dans Chromium et WebKit. `tests/mobile-press.test.mjs` vérifie que le clic de fin est arrêté et que l’appui suivant ou le clavier passent. Les deux échouaient avant la correction. Le parcours hébergé revient à 844 × 390.
- **Validations :** `web/mobile-press.mjs` reste couvert à 100 %. Dix autres parcours d’interface sont verts dans les deux navigateurs. Avec le vrai moteur : parties hébergées deux fois sur deux, menu, services de ville, salon et placement avant combat verts. Le bâtisseur réussit quatre fois sur cinq ; l’échec date d’un moment où le serveur était saturé, sur le bouton « Déplacer », et sa cause n’est pas établie.
- **Commits :** les essais sont dans `ccea20e5`, la correction dans le commit suivant. Partir du second.
- **Limite :** appuis simulés par Playwright, pas de vrai téléphone.
- **Prochaine action :** réunir la branche, puis qualifier.

## Deux défauts du moteur, 23 décembre

- **« Annuler » un artefact :** `putBackPickedArtifact` choisissait le premier emplacement permis, donc équipait une arme prise dans le sac. La fenêtre retient maintenant l’artefact pris et son emplacement, et « Annuler » l’y remet. Un artefact délogé par un autre garde l’ancienne règle.
- **« Autoriser la triche » :** à chaque changement du salon, `CLobbyScreen::updateAfterStateChange` remettait la préférence enregistrée et annulait le choix de l’hôte. Elle n’est plus appliquée qu’à l’ouverture du salon.
- **Moteur :** archive `0.4.324-artifact-return-lobby-cheats`, compilée en natif sans Docker. Aucun changement du format d’enregistrement ni de `MobileBridge.cpp`.
- **Preuves :** `hero-growth-native-e2e` et `online-room-native-e2e` échouent avec le moteur 0.4.323 et passent avec le 0.4.324, dans Chromium et WebKit.
- **Marche instable de `map-services-native-e2e` :** elle vient du parcours, pas du moteur. Elle est corrigée sur `quality/agent-map-services-20261223`.
- **Chemins du Mac :** le wasm contenait les dossiers de compilation, avec le nom d’utilisateur dans le 0.4.323. `build-engine.sh` les remplace par des chemins relatifs et `pack-engine.mjs` refuse une archive qui en contient.

## Démarrage des cartes par le serveur de partie, 23 décembre

- **Cartes qui ne démarraient pas :** avec les sources de `7ea581c3`, le `vcmiserver` natif s’arrêtait par une erreur de segmentation sur 98 cartes du catalogue. `CArtifactSet::getSourceSlotLocks` lisait la carte pendant son chargement, avant qu’elle soit attachée à l’état du jeu. La fonction rend maintenant les verrous locaux tant que la carte manque. En WebAssembly, la même lecture ne provoque pas d’arrêt : le défaut n’y était pas visible.
- **Embarquement d’un héros :** `visitTryMoveHero` attendait les animations de la carte sans vérifier qu’une interface existe. Le client natif sans écran, qui joue les ordinateurs, s’arrêtait au premier embarquement. Les autres accès à la carte de ce fichier sont déjà protégés.
- **Moteur :** archive `0.4.325-hosted-map-starts`, compilée en natif sans Docker. Le format d’enregistrement reste à 964, lu dans une sauvegarde du nouveau serveur. Seuls le wasm et ses symboles diffèrent du 0.4.324.
- **Contrôle ajouté à `hosted-1` :** `hosted-map-starts-e2e` démarre chaque carte du catalogue. Deux cartes échouaient déjà avec le moteur de novembre : `S_thelandofmagic_a` et `XL_warzone_a`. Leur liste ne peut que décroître : une carte réparée ou retirée doit en sortir, et un test refuse tout ajout.
- **Preuves :** sans la correction, le contrôle échoue sur 98 cartes ; avec elle, 286 démarrent et les deux connues échouent. `EraLoadedMapStandalone.cpp` couvre la garde de carte. La garde d’embarquement n’a pas de test autonome, car elle dépend de l’interface : elle a été vérifiée par une partie jouée par des ordinateurs sur `XL_Illusionswelt`.
- **Parcours rejoués avec le 0.4.325 :** partie hébergée, campagne, siège et services de la carte (embarquement compris) dans Chromium et WebKit ; sort d’aventure dans Chromium. Tous verts.
- **Durée :** le contrôle des cartes prend 1 min 58 s sur quatre cœurs d’un serveur Linux partagé et la partie hébergée 1 min 04 s. La compilation du serveur, faite seulement sans cache, ajoute environ 8 min : 11 min 15 s par addition. Deux parcours complets sans cache, ralentis par d’autres travaux, ont pris 12 min 55 s (avant l’allègement du journal du moteur) et 16 min 26 s. Rien n’a encore tourné sur GitHub, où l’étape de compilation a sa propre limite de 20 min.
- **Compilation dans un clone neuf, non corrigé :** `build-engine.sh` sans argument s’arrête faute de Boost, car Ninja compile le moteur avant ses bibliothèques. Lancer d’abord `build-engine.sh boost-lib tbb-lib minizip-ng-lib squish-lib`.
- **Prochaine action :** intégrer `quality/agent-serveur-heberge-20261223`, qualifier, puis relever la durée de `hosted-1` sur GitHub.

## Relais du 23 décembre, 18 h

- **Réunis :** le menu multijoueur qui se refermait au premier appui, l’artefact équipé par « Annuler », la case de triche sans effet et le moteur 0.4.325.
- **Moteur :** relecture faite. 286 cartes sur 288 démarrent sur le serveur hébergé. `S_thelandofmagic_a` et `XL_warzone_a` restent en échec connu.
- **Empreinte :** `NetPacksClient.cpp` a changé seulement pour l’embarquement sans interface. La transition est enregistrée, l’embuscade des voleurs n’est pas touchée.
- **Prochaine action :** qualifier ce lot, relever la durée de `hosted-1`, puis publier.

## Relais du 23 décembre, 18 h 15

- **G3 et G4 :** verts sur la version publiée `77a7f632`.
- **G2 :** 182 preuves sur 185 dans le [premier essai](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51385631350).
  - `lobby-options` cherchait l’ancien libellé français du bouton « + ». Le témoin suit maintenant « Augmenter le nombre de joueurs ». Ses 48 comparaisons passent sur le Mac dans Chromium et WebKit.
  - `spell-confirmation` s’est arrêté pendant l’installation des paquets du système, avant l’essai. Il est relancé.
  - Les 64 captures du niveau du commandant, déclarées modifiées dans `19558465`, sont identiques au pixel près. La revue est enregistrée.
- **Prochaine action :** qualifier et publier ce lot, puis rejouer G2, G3 et G4 dessus.

## Relais du 23 décembre, 18 h 40

La première vérification du lot ([51388007060](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51388007060)) a trouvé trois problèmes. `hosted-1` y passe en 9 min 52, toutes les cartes comprises.

- **Marché dans WebKit, 320 et 360 px :** la liste revenait en haut après le choix d’une ressource. Le saut existait déjà selon le moment du rendu et les nouveaux écouteurs de l’appui le rendaient systématique. Les deux grilles utilisent maintenant `createScrollAnchor`. Les captures Linux redeviennent identiques à la référence.
- **Couverture de `verify-web-inputs.mjs` :** aucun test ne mesurait ce script. `verify-web-inputs.test.mjs` le couvre à 100 % avec quatre cas.
- **Option WoG perdue (`town-purchases`) :** le bouton est touché et reste décoché. Cause non établie. Le message d’échec liste maintenant les événements reçus par la page.
- **Prochaine action :** qualifier de nouveau, puis publier et rejouer G2, G3 et G4.

## Relais du 23 décembre, 18 h 55

- **Option WoG perdue, cause établie :** dans l’[essai 51396452591](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51396452591), l’appui commence sur l’option 45 et le clic arrive sur l’option 44. La liste a bougé entre les deux. Le joueur active donc la règle voisine sans le voir.
- **Correction :** `protectTouchClicks` garde le choix sur l’étiquette touchée au début de l’appui, comme il le fait déjà pour les boutons. Un défilement ou une touche du clavier annule ce suivi. Cinq tests, dont trois échouent sans la correction.
- **Limite :** la raison du mouvement de la liste n’est pas établie.
- **Prochaine action :** qualifier, publier, puis rejouer G2, G3 et G4.

## Relais du 23 décembre, 19 h

- **Même défaut, second visage :** dans l’[essai 51398150396](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51398150396), la liste s’éloigne assez pour que le clic tombe à côté de toute option. `town-purchases` passe avec la première correction et `hero-growth` perd son choix.
- **Correction complétée :** si le doigt a bougé de 12 px au plus, l’option touchée est choisie, où que le clic arrive. Au-delà, rien ne change. Sept tests couvrent ces cas.
- **Limite :** la raison du mouvement de la liste n’est toujours pas établie.
- **Prochaine action :** qualifier, publier, puis rejouer G2, G3 et G4.

## Relais du 23 décembre, 19 h 25

- **[Vérification 51400419590](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51400419590) :** tout est vert, sauf la comparaison `market`. Les parcours du vrai moteur passent, `ville-1` compris.
- **Écart :** dans WebKit à 320 et 360 px, la liste du marché remonte aussi après l’appui sur « Échanger ». L’échange garde maintenant la position avec le même point d’ancrage que le choix d’une ressource.
- **Contrôle sur Linux :** les huit captures anglaises de l’échange et de l’offre insuffisante sont identiques aux références, comme les deux du marché ouvert.
- **Prochaine action :** qualifier, publier, puis rejouer G2, G3 et G4.

## Relais du 23 décembre, 20 h 10

- **[Vérification 51406122866](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51406122866) verte à la seconde tentative.** À la première, deux contrôles ont échoué, puis réussi sans changement du code.
- **`shared-device-native-e2e` :** une exception du moteur a échappé à un fil d’exécution au début de la partie, et la fin de tour n’a plus eu d’effet. Cause non établie, essais répétés à faire.
- **`espionage` :** la confirmation d’un rapport n’a pas été prise en compte pendant 30 s. Cause non établie.
- **Prochaine action :** publier, rejouer G2, G3 et G4 sur la version publiée, chercher la cause de l’exception.

## Validation des demandes d’une partie hébergée, 23 décembre

- **Demandes des joueurs :** le serveur de partie tient sa propre sauvegarde de tour ; une demande de sauvegarde d’un joueur y est sans effet. Le bouton de sauvegarde et la sauvegarde automatique de la page sont déjà inactifs dans ce mode. Pause, statistiques, artefacts et réorganisation d’une armée sont vérifiés pour la place et la connexion du joueur. Un échange au marché doit être complet.
- **Lecture des messages :** `lib/era/EraReceivedData.h` borne longueurs, références de texte, variantes, entiers et imbrication. La limite de longueur et celle d’imbrication ne s’appliquent qu’aux messages reçus, pas aux fichiers de sauvegarde. Le type d’un objet est vérifié avant sa lecture.
- **Noms de fichiers :** `createResource` garde les fichiers dans leur dossier (`lib/era/EraPlayerRequests.h`).
- **Sans changement :** format d’enregistrement 964 et protocole.
- **Règles gardées par le serveur :**
  - Un prêt de la banque d’une ville ne se renouvelle qu’après remboursement, comme dans la fenêtre du jeu. Aucune ville livrée n’a ce bâtiment aujourd’hui. Les autres bâtiments visitables vérifiaient déjà la présence du héros et la fréquence.
  - Une armée sans propriétaire ne se réorganise que dans sa fenêtre de garnison ouverte, par exemple des créatures qui se joignent au héros.
  - Un marché n’accepte que les échanges qu’il propose. Confier un artefact à un autel demande que le héros y soit.
  - Enfiler une tenue enregistrée demande que ce soit le tour du joueur, comme tout autre échange d’artefacts.
  - Une partie hébergée garde ses règles de tour : `!vote` n’y change ni les tours simultanés ni le chronomètre. Le vote reste disponible ailleurs.
- **Noms et numéros reçus :** le serveur vérifie qu’une ressource, un joueur, une troupe, une amélioration, un choix de compétence ou une cible de combat existe avant de l’utiliser. Une demande refusée laisse la partie et le combat en l’état. Engager un héros demande une ville ou une taverne.
- **Troupes et bannières :** dans une ville, réunir deux troupes qui portent chacune une bannière fonctionne. Une bannière confiée à une troupe d’une ville dotée d’un autel va bien à cette troupe.
- **Autels, cas permis :** un héros présent dépose puis reprend un artefact sur la carte, et dans une ville en visite comme en garnison.
- **Moteur :** archive `0.4.328-hosted-identifiers`, compilée en natif sans Docker.
- **Preuves :** `hosted-requests-e2e`, ajouté à `hosted-1`, joue deux places avec le serveur natif et `hosted-rules-e2e`, aussi dans `hosted-1`, y vérifie les règles ci-dessus. Les deux passent. Deux tests C++ autonomes couvrent les bornes. Avec le 0.4.326, les 286 sauvegardes de premier tour écrites par le 0.4.325 se relisent toutes avec le nouveau serveur, en un temps moyen équivalent (1,17 et 1,31 s contre 1,13 et 1,31 s). Une compilation d’essai a appliqué les bornes des messages à ces 286 sauvegardes : aucune n’est refusée. Les 286 cartes démarrent.
- **Preuves du 0.4.328 :** `hosted-identifiers-e2e`, ajouté à `hosted-1`, joue ces cas sur une carte dédiée ; `hosted-rules-e2e` vérifie aussi la ressource d’un échange. Les deux échouent avec le 0.4.327 et passent avec le 0.4.328. Les 286 sauvegardes de premier tour écrites par le 0.4.327 se relisent toutes et les 286 cartes démarrent. Vitest : 2 290 tests réussis, cinq échecs propres à ce Mac, déjà présents avant le lot. Le refus d’un sort de téléportation sans cible valable est relu, sans test dédié.
- **Messages de la page :** en rejoignant une partie, la page envoie aussi un message de salon sans effet. Le serveur continue de l’ignorer. Un premier essai le refusait et coupait la connexion ; `hosted-match-native-e2e` l’a montré.
- **Parcours rejoués avec le 0.4.328 sur Mac :** achats en ville, services de la carte, progression du héros, partie hébergée, campagne et parcours WoG classique, dans Chromium. Le parcours WoG passe aussi dans WebKit. Tous verts.
- **Parcours rejoués avec le 0.4.327 sur Mac :** achats en ville, services de la carte, progression du héros (dont échange avec une garnison) et siège dans Chromium ; partie hébergée dans Chromium et WebKit. Tous verts.
- **Prochaine action :** intégrer `quality/agent-protections-20261223` qui contient déjà `quality/agents-20261222`, puis qualifier.

## Relais du 23 décembre, 20 h 15

- **Protections du moteur réunies :** archive 0.4.328, format 964 et protocole inchangés. Le serveur contrôle les demandes reçues avant de les appliquer. Trois parcours `hosted-*` les vérifient dans `hosted-1`.
- **Relecture :** C++ relu et accepté. Les 286 sauvegardes se relisent et les 286 cartes démarrent, avec les deux échecs déjà connus.
- **Prochaine action :** qualifier ce lot après la validation commune de G0 à G5.
- **Sources reliées :** les preuves historiques suivent les fichiers natifs modifiés par ce lot. 102 contrôles sur 102 passent.

- **Ordres de combat :** chaque ordre vient du joueur qui commande à ce moment.
  - Pendant la tactique, seul le camp qui la détient place ses troupes et la termine, une seule fois.
  - Ensuite, seul le joueur qui commande la troupe active agit. Le sort du héros, la retraite et la reddition concernent son propre camp.
  - Une troupe hypnotisée obéit à l’adversaire, aussi quand deux joueurs partagent l’appareil et quand le chronomètre joue à sa place.
  - Machines de guerre et commandants suivent la règle des troupes. Le combat automatique aussi. Les monstres d’une partie hébergée restent joués par le serveur.
- **Moteur :** archive `0.4.329-battle-orders`, compilée en natif sans Docker. Format 964 et protocole inchangés.
- **Preuves du 0.4.329 :** `hosted-battle-orders-e2e` (`hosted-1`) et `shared-battle-native-e2e` (`combat-2`) échouent avec le 0.4.328 et passent avec le 0.4.329, le second dans Chromium et WebKit. `hosted-battle-native-e2e` (`hosted-1`) fait combattre deux navigateurs jusqu’à la retraite de l’un. Combat contre des monstres, siège, retraite et partie hébergée passent dans Chromium. Les 286 cartes démarrent. Vitest : 2 290 tests réussis, les cinq mêmes échecs propres à ce Mac.
- **Limites du 0.4.329 :** la page ne propose pas la reddition ; elle est vérifiée avec le serveur natif seulement. Le chronomètre d’une troupe hypnotisée est relu, sans test dédié. `retreat-native-e2e` ne trouve pas sa carte dans WebKit sur ce Mac, avec le 0.4.328 comme avec le 0.4.329.
- **Test rendu stable :** `hosted-rules-e2e` échouait parfois selon le château ou l’artefact tiré au sort, y compris avec le 0.4.328. Le prêt existe maintenant dans tous les châteaux et le test reprend le dernier artefact retiré.
- **Prochaine action :** intégrer `quality/agent-ordres-combat-20261223`, qui contient `quality/agent-protections-20261223` et `quality/agents-20261222`, puis qualifier.

## Relais du 23 décembre, 20 h 55

- **Version publiée `7b80c751` :** G1, G3, G4 et G5 sont vertes. G3 et un parcours de G4 ont demandé une seconde tentative.
- **G2 :** `storage-route` échoue. Le menu du jeu montrait le cadre de sélection du navigateur, noir et blanc, sur tous les formats. Il est apparu aussi en 1180 × 820 avec la protection des gestes. La fenêtre elle-même ne le montre plus ; ses boutons gardent le leur.
- **Conséquence pour G2 :** ce témoin compare deux versions publiées. La première publication avec cette correction diffère donc de la précédente. La suivante doit être identique.
- **Moteur 0.4.329 :** chaque ordre de combat est contrôlé selon le joueur qui commande la troupe active. Une troupe hypnotisée ne bloque plus un combat à deux joueurs.
- **Cause trouvée pour les cartes aléatoires :** sur une petite carte avec un modèle à plusieurs zones de départ, le château principal peut ne pas trouver de place. `Modificator::run` avale l’erreur et la carte est livrée sans lui. Corrigé dans le moteur 0.4.330.
- **Preuves liées :** `web/game-menu.css` rejoint les sources reliées.

### 23 décembre 2026, 21 h 25 : rapport d’espionnage

- **Constat :** le parcours classique a échoué deux fois sur l’attente qui suit le bouton « Confirmer » du rapport. L’écran montrait déjà la page suivante.
- **Cause probable :** `windowToken` est l’adresse mémoire de la fenêtre native. Une nouvelle fenêtre peut reprendre l’adresse de la précédente. Le parcours ne comparait que ce jeton.
- **Correction :** le parcours compare aussi le texte et les choix affichés, comme les autres parcours classiques. Même correction dans le parcours des primes.
- **Reste :** donner un numéro croissant aux fenêtres dans une prochaine version du moteur.

- **Arrêt du moteur à deux joueurs :** reproduit. Sur certaines cartes aléatoires, un joueur commence sans héros ni château, et `onPlayerTurnStarted` demande un premier héros absent. Corrigé dans le moteur 0.4.330.
- **Moteur 0.4.330, cartes aléatoires :**
  - Une carte où un joueur n’a pas de château, ou dont une zone est vide, n’est plus livrée. Le générateur recommence avec un nouveau tirage, 20 fois au plus, puis renvoie une erreur claire. Chaque essai repart des options demandées.
  - Le premier tirage d’une graine est inchangé. Il variait déjà un peu d’un lancement à l’autre et varie toujours.
  - Deux arrêts du générateur sont corrigés : un compteur partagé entre zones sans verrou et une petite zone sans terre ferme.
  - Un joueur sans héros ni château joue son tour, puis la règle normale l’élimine.
- **Preuves du 0.4.330 :** avec l’ancien générateur, 32 cartes sur 200 (36 × 36, deux joueurs) laissaient un joueur sans château. Avec le nouveau, aucune sur 7 000, en six tirages au plus, sans arrêt. `random-map-towns-e2e` (`hosted-1`) échoue avec l’ancien générateur et `empty-player-native-e2e` (`online-1`) avec le 0.4.329. Ce dernier et `shared-device-native-e2e` passent dans Chromium et WebKit. Format 964 et protocole inchangés. Vitest : 2 290 tests réussis, les cinq mêmes échecs propres à ce Mac.
- **C++ relu et accepté** à 21 h 40, fusionné dans la branche commune.

### 23 décembre 2026, 22 h 10 : publication du moteur 0.4.330

- **Qualification :** [51433657491](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51433657491) sur `4543bd7f`. Un contrôle a demandé une seconde tentative : dans WebKit, le parcours Adibou n’a pas ouvert la ville après l’appui sur « Villes ». Le même parcours a ensuite réussi douze fois sur douze sur un serveur chargé. La cause n’est pas trouvée.
- **Jeton de fenêtre :** la réutilisation d’une adresse par deux pages de rapport consécutives est confirmée sur le moteur réel, cinq fois en 48 parcours.
- **Preuve de sauvegarde :** `readCompletedNativeSave` pouvait lire le fichier pendant que la sauvegarde automatique suivante l’écrivait (4 097 octets lus au lieu de 130 535). La correction est prête et part avec le prochain lot de code.

### 23 décembre 2026, 22 h 40 : bilan après publication

- **En ligne :** `f872e501`, moteur 0.4.330 ([publication](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51441373654)). La feuille du menu et l’empreinte du moteur ont été relues sur le site.
- **Appui sur « Villes » :** non reproduit. 36 parcours complets et 360 ouvertures de ville après la fiche du héros ont réussi dans WebKit.
- **Suite :** cette révision ne change ni le jeu ni les tests. Elle sert à rejouer G2, G3 et G4.


### 23 décembre 2026, 23 h 30 : contrôles rejoués sur la révision commune

- **Révision :** `aabf4236`. [G3](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51444577833) et [G4](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51444581773) sont verts au premier passage.
- **G2 :** [51444573837](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51444573837) demande une seconde tentative pour `initial-download` (installation des navigateurs trop lente) et `code-copy` (sélection du texte absente de la capture de référence dans WebKit, code identique).
- **Publication :** [51444512493](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51444512493) demande une seconde tentative pour le déploiement des troupes. Le héros tiré au sort avait deux troupes de même nom et de même nombre.
- **Tests corrigés pour le prochain lot :** `troopSlot` prend la première troupe quand deux portent le même libellé. `hosted-code-copy-compare` recommence la paire de captures, trois fois au plus. Une vraie différence reste présente à chaque essai et bloque toujours.

### 23 décembre 2026, 23 h 25 : moteur 0.4.331, second combat après un retour

- **Défaut :** un joueur qui revient dans une partie hébergée recommence à numéroter les combats à zéro. Si le serveur en a déjà joué un depuis son démarrage, son jeu s’arrête au combat suivant (« null function »). Reproduit avec le moteur 0.4.330 publié.
- **Correction :** `GameStatePackVisitor::visitBattleStart` prend le numéro envoyé avec le combat. Le protocole et le format des sauvegardes ne changent pas.
- **Moteur :** seul ce fichier a été recompilé, puis le moteur relié. Sans la correction, la même compilation redonne à l’octet près l’objet du moteur 0.4.330. Seul `vcmiclient.wasm` change.
- **Preuves :** `hosted-second-battle-native-e2e.mjs` échoue avec le 0.4.330 et passe avec le 0.4.331 dans Chromium et WebKit, avec le serveur natif non corrigé. Deux combats, une sauvegarde rechargée et un autre combat passent aussi en solo et à deux sur un appareil.
- **Serveur hébergé :** il n’a pas besoin de cette correction pour ce défaut. Revenir pendant un combat y reste refusé.
- **Suite :** qualifier la branche `quality/agent-numero-combat-20261223`, puis publier. Un joueur garde le défaut tant que sa page utilise l’ancien moteur.

### 23 décembre 2026, 23 h 40 : un bouton qui bouge un peu garde son appui

- **Delta :** `web/mobile-press.mjs` acceptait moins de 1 px d’écart entre l’appui et le relâchement, alors que la tolérance prévue était de 2 px. L’appui était annulé sans message. Chaque bord du bouton peut maintenant bouger de 6 px au plus. Le bouton doit rester le même, connecté, actif, dans la même fenêtre et le même contexte, et se trouver encore sous le doigt. Un bouton remplacé ou recouvert est refusé, même sans déplacement.
- **Règles inchangées :** la carte, le combat, la vue double, `menu-press.mjs` et `battle-controls.mjs` gardent `sameTouchGeometry`. Les deux derniers modules ont la même limite de 1 px sur des boutons.
- **Tests :** `touch-drift.dom.test.mjs` compte 37 cas, dont 14 échouaient avant. jsdom ne calcule pas de mise en page : `vitest-touch-surface.mjs` y garde l’élément appuyé sous le doigt.
- **Diagnostic :** les parcours natifs gardent les 24 derniers appuis et commandes et les joignent au message d’échec (`native-action-journal.mjs`). `readCompletedNativeSave` lit la sauvegarde au moment où elle est complète, sans attente fixe.
- **Validations :** les deux modules tactiles sont couverts à 100 %. Avec le vrai moteur, dans Chromium et WebKit, « Villes » s’ouvre si le bouton bouge de 3 px pendant l’appui et reste fermé s’il bouge de 9 px. `tap-through` réussit dans les deux navigateurs, Adibou dans Chromium. Dans WebKit sur ce Mac, la carte d’Adibou n’apparaît pas dans la liste : parcours non validé localement.
- **Limite :** le lien avec l’appui perdu sur « Villes » est possible, pas prouvé.
- **Prochaine action :** relire la branche `quality/agent-appuis-20261223`, puis la qualifier sur GitHub Actions, dont Adibou dans WebKit.

### 24 décembre 2026, 0 h 05 : validation commune et lot suivant

- **Validation :** G0 à G5 sont vertes sur `aabf4236`, voir [la fiche des portes](PORTES-validation-commune-2026-12-23.md).
- **Delta :** moteur 0.4.331 pour le second combat après un retour en ligne, appuis conservés quand le bouton bouge de 6 px au plus, journal des appuis dans les rapports d’échec, lecture de sauvegarde au moment où elle est complète.
- **Validations locales :** 102 tests de liaison et 983 tests Node réussis.
- **Reste :** qualifier ce lot, le publier, puis ouvrir P02. `menu-press.mjs` et `battle-controls.mjs` ont encore la tolérance d’un pixel.

## 24 décembre 2026 : couverture après la règle d’appui, contrôle plus court

La qualification `51458973095` a refusé trois modules sans mesure complète. La règle d’appui rend deux gardes inaccessibles (`creature-presentation.mjs`, `recruitment-families.mjs`) ; elles sont retirées. L’aide de test `vitest-touch-surface.mjs` est chargée par la préparation commune, donc `vitest.config.mjs` garde sa mesure native. Vitest local : 2 325 tests passés, 7 échecs, dont cinq parcours d’échange réussis une fois relancés sur le Mac chargé et deux échecs connus de ce Mac.

`qualify-lot.yml` reprend la mesure de l’ancien code depuis la qualification déjà acceptée, après contrôle de la révision. Sans cette mesure, il la refait. L’assistant actif, Claude ou Codex, relit les lots délégués.

### 24 décembre 2026 : P02, chaîne TypeScript et trois modules pilotes

- **Delta :** `native-dialog`, `army-transfer` et `runtime-manifest` viennent maintenant de `src/browser/*.mts`. Les adresses servies et les exports ne changent pas. `check:types` bloque la publication et la qualification si un type est faux ou si un module servi ne correspond plus à sa source. Détails et preuves : [fiche P02](P02-2026-12-24.md).
- **Validations locales :** comparaison de l’ancien et du nouveau code sans différence, 102 tests de liaison et 983 tests Node réussis. Le reste des résultats est dans la fiche.
- **Reste :** aucun workflow GitHub n’a tourné sur cette branche. La preuve de couverture épinglée dans `pages.yml` est à remplacer après la qualification.
- **Prochaine action :** relire `quality/agent-p02-20261224`, la qualifier, la publier, puis suivre l’ordre des lots P03 et P04 de la fiche.

Le lien de preuve de `creature-presentation.mjs` dans `wog-source-transitions.json` suit le retrait de la garde.

Le vrai moteur a rejoué l’embuscade avec cette fiche dans [`source127`](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51468083890) : rapport réussi, même témoin, seule l’ancienne empreinte était refusée. La preuve reprend ce run.

GitHub active un mode de lecture depuis le disque dans l’analyse typée d’ESLint. Le test de la règle le coupe pour relire le texte fourni ; la règle elle-même ne change pas.

### 24 décembre 2026, 0 h 45 : la même tolérance pour les menus et la barre de combat

- **Delta :** `web/menu-press.mjs` et `web/battle-controls.mjs` appellent `releasedOnSameButton`, exportée par `web/mobile-press.mjs`. Leurs boutons gardent l’appui s’ils bougent de 6 px au plus et sont refusés s’ils sont recouverts ou remplacés.
- **Règle inchangée :** la carte, la vue double et les cases de combat gardent `sameTouchGeometry`.
- **Tests :** `touch-drift.dom.test.mjs` applique les mêmes cas aux quatre protections, 75 au total ; 14 échouaient avant ce lot. Les trois modules sont à 100 %.
- **Prochaine action :** reprendre les neuf parcours signalés dans `DEFAUTS-cartes-2026-12-23.md`.

### 24 décembre 2026, matin : neuf parcours voisins repris

- **Verdict :** huit essais étaient périmés, le neuvième passe avec ses arguments et tourne déjà dans la CI. Détail dans [la fiche des cartes](DEFAUTS-cartes-2026-12-23.md).
- **Défaut corrigé :** à 320 px, l’achat d’une créature à plusieurs évolutions cachait la vitesse et presque toute la description. `web/recruitment-view.css` garde les cinq valeurs sur une ligne. L’essai échoue sans la correction.
- **Essais :** huit parcours réécrits avec les actions du joueur, sur la base commune `shell-journey.mjs`. Trois groupes ajoutés à la CI : `creature-sheets`, `recruitment-sheets`, `battle-panels`.
- **Références :** celles du lint, des scripts de page et des commentaires baissent.
- **Validations locales :** les huit parcours et `stat-cards` sont verts dans Chromium et WebKit, en français et en anglais, de 35 à 165 s chacun sur Mac chargé. Vitest : 2365 réussis et les cinq échecs déjà connus sur ce Mac. Node : 982 réussis, 1 échec déjà connu (`ui-component-hook`).
- **Reste :** la durée des trois groupes sous Linux n’est pas mesurée ; la suite visuelle `gameplay` change à 320 px.
- **Prochaine action :** relire `quality/agent-parcours-20261224`, puis la qualifier avec le moteur 0.4.331.

### 24 décembre 2026 : contrôle `51473570515`

- **Parcours `creature-sheets` :** à 320 px, la dernière valeur est visible à 98,8 % avec les polices de Linux, soit un quart de pixel coupé par l’arrondi. Le seuil du test passe de 99 % à 97 %, moins d’un pixel.
- **Parcours `hosted-battle-orders` :** un sort de Rouge a été refusé une fois. Le même moteur l’accepte dans le contrôle précédent et dans 50 essais sur le Mac. La cause reste ouverte, la boucle continue avec les journaux du serveur.
- Tous les autres contrôles sont verts.

### 24 décembre 2026 : P03, déclarations partagées

- **Delta :** onze `.d.mts` dans `src/browser/`, comparés au code C++, aux catalogues complets et à deux sièges joués avec le moteur 0.4.331. Aucun module servi ne change.
- **Validations :** le test `browser-declarations` refuse une donnée fausse et un champ que le moteur n’envoie pas. Les 44 sources de l’essai compilent avec ces déclarations.
- **Reste :** trois constats sur le jeu sont notés, sans correction, dans la [fiche P03](P03-2026-12-24.md).
- **Prochaine action :** convertir les menus (P04-a) et la ville (P04-b) à partir de cette branche.

### 24 décembre 2026 : P04-a, modules des menus

- **Delta :** six modules des menus ont une source `.mts`. Leurs adresses et leurs exports ne changent pas.
- **Validations :** 115 937 comparaisons avec l’ancien code, sans différence de comportement. 205 défauts volontaires sur 206 sont détectés, le dernier est sans effet. Couverture de 100 %.
- **Reste :** P04-b (ville), puis les autres lots P04. Détails dans la [fiche P04-a/b](P04-ab-2026-12-24.md).
- **Prochaine action :** convertir les quatre modules de la ville sur la même branche.

### 24 décembre 2026 : P04-b, modules de la ville

- **Delta :** quatre modules de la ville ont une source `.mts`. Leurs adresses et leurs exports ne changent pas.
- **Validations :** 22 372 comparaisons sans différence, couverture de 100 %. Les dix villes du vrai moteur gardent les mêmes boutons aux mêmes places, en portrait et en paysage. Seize écrans simulés sont identiques sur Chromium et WebKit.
- **Reste :** 23 défauts volontaires sur 404 ne sont pas détectés. 21 sont sans effet, deux concernent un cas jamais rencontré. Détails dans la [fiche P04-a/b](P04-ab-2026-12-24.md).
- **Prochaine action :** relire et intégrer P03 puis P04-a/b, ensuite reprendre les autres lots P04 de la fiche P02.

### 24 décembre 2026 : effectif sur la fiche d’une troupe

- **Demande du propriétaire :** la fiche affiche de nouveau le nombre de créatures quand aucune amélioration n’est proposée, par exemple « Cerbère astral × 23 ».
- **Origine du retrait :** `5cda5fab` (24 novembre) l’a masqué parmi des corrections de disposition, sans raison écrite. Le reste de ce changement est conservé.
- **Correction :** `web/creature-presentation.mjs` écrit l’effectif dans le titre. Aucun style ne change et aucune ligne n’est prise à la description. Avec une amélioration, l’effectif reste sur sa carte ; une créature du catalogue, sans troupe, garde son nom seul.
- **Preuves :** le parcours `creature-inspection-landscape` vérifie cinq tailles dès 320 px, un effectif de 123 456 et la croix dégagée, en français et en anglais, dans Chromium et WebKit.
- **Reste :** le module est lié au témoin `source127`. Son empreinte dans `rogue-ambush-frontend-revalidation.json` est à mettre à jour depuis un nouveau passage du témoin ; d’ici là, le contrôle de cette preuve échoue.
- **Prochaine action :** retirer « Recommencer le combat » des parties en ligne dans le moteur.

### Lot suivant, 24 décembre 2026 à 2 h 20

- **Fusionnés :** déclarations P03, modules P04-a et P04-b, nombre de créatures sur la fiche.
- **Sort refusé une fois dans `hosted-battle-orders` :** 149 essais sur le Mac passent, la cause reste inconnue. Le parcours affiche désormais la fin du journal du serveur quand il échoue.
- **Reste :** rejouer la récompense `source127`, car `creature-presentation.mjs` a changé, puis lancer le contrôle complet. Le test de liaison `source127` est rouge jusque-là.
- **Essai DeepSeek préparé :** comparaisons pour `map-click-preferences` (306), `map-settings` (4 114) et `turn-notifications` (4 018), stables sur le code actuel. Conversion à relire avant toute intégration.
- **Tableau de suivi :** repris du dépôt principal, où Codex l’a ajouté le 24 décembre. Il ouvre `MIGRATION_TYPESCRIPT.md` et doit être actualisé avant chaque changement d’assistant.

### Publication du premier lot TypeScript, 24 décembre 2026 à 2 h 45

- **Preuve :** contrôle complet `51479981581` vert sur `26fd9dec`. La publication n’ajoute que les preuves de couverture et ces notes.
- **Contenu :** trois modules TypeScript, moteur 0.4.331, neuf parcours réparés.
- **Réserve :** un sort refusé une seule fois dans `hosted-battle-orders` au contrôle précédent, sans cause trouvée.
- **Suite :** branche `quality/lot-suivant-20261224`, à contrôler après cette publication.

### 24 décembre 2026 : moteur 0.4.332, plus de « Recommencer le combat » en ligne

- **Demande du propriétaire :** ce bouton disparaît des parties en ligne et reste dans les parties locales.
- **Où il existe :** seulement dans la fenêtre native de résultat, après un combat rapide. Ni le menu de combat ni l’écran de résultat de la page ne le proposent. Sur mobile il n’est pas dessiné, mais la commande d’annulation du moteur ou un appui natif à sa place relançait le combat en ligne avec le 0.4.331. La touche Échap de la page ne le déclenchait pas.
- **Correction :** `BattleResultWindow.cpp` ne crée plus le bouton quand `inLobbyRoom()` est vrai. C’est le seul changement du moteur 0.4.332, compilé en natif.
- **Règle vérifiée :** la partie est « en ligne » à la première connexion et après un rechargement, puis « locale » pour une aventure lancée dans la même page après avoir quitté une partie en ligne.
- **Preuves :** `battle-replay-native-e2e.mjs` passe avec le 0.4.332 dans Chromium et WebKit et échoue avec le 0.4.331. En ligne, Échap, la commande d’annulation et un appui à la place du bouton laissent le résultat ouvert. En local, le combat recommence. Confirmer revient à la carte dans les deux cas.
- **Défaut existant, non corrigé :** après un combat en ligne, revenir au menu puis lancer une aventure locale sans recharger la page reste bloqué sur « Preparing your game ». Observé aussi avec le 0.4.331, cause non établie. Recharger la page suffit.
- **Validations locales :** Vitest 2368 réussis et les cinq échecs déjà connus sur ce Mac. Node 981 réussis et 2 échecs : `ui-component-hook`, déjà connu, et le témoin `source127`, en attente de son empreinte. Un cas du conseil de recrutement n’était plus mesuré depuis la tolérance des appuis ; son essai est complété et `web/creature-presentation.mjs` est à 100 %.
- **Prochaine action :** relire `quality/agent-reglages-20261224`, puis la qualifier avec le moteur 0.4.332.

### Deuxième lot, 24 décembre 2026 à 2 h 53

- **Contenu :** P03, P04-a, P04-b, nombre de créatures sur la fiche, moteur 0.4.332.
- **Récompense `source127` :** rejouée par le vrai moteur 0.4.332 dans l’exécution `51485602420` sur `022fba0e`, même témoin. La preuve est mise à jour depuis ce rejeu, puis l’exécution a été arrêtée pour repartir de la version corrigée.
- **Troisième lot relu :** P04-c, P04-d et P04-e à `3744a493`, seize modules, sans changement de comportement vu à la relecture.
- **Prochaine action :** contrôle complet du deuxième lot, puis publication.

### 24 décembre 2026 : P04-c, modules des héros

- **Delta :** quatre modules ont une source `.mts`. Leurs adresses et leurs exports ne changent pas. La comparaison de la ville détecte maintenant les deux défauts restés sans preuve en P04-b.
- **Validations :** 90 659 comparaisons sans différence, couverture de 100 %. 176 défauts volontaires sur 180 sont détectés, les quatre autres sont sans effet.
- **Reste :** P04-d et P04-e. Détails dans la [fiche P04-c/d/e](P04-cde-2026-12-24.md).
- **Prochaine action :** convertir la puissance des créatures (P04-d) sur la même branche.

### 24 décembre 2026 : P04-d, puissance des créatures

- **Delta :** `creature-power` et `creature-exchange-advisor` ont une source `.mts`. Leur code est réparti dans quatre nouveaux modules servis, ajoutés à l’inventaire, à la couverture et aux parcours des joueurs.
- **Validations :** 95 888 comparaisons sans différence, couverture de 100 %. 721 défauts volontaires sur 732 sont détectés, les onze autres sont sans effet.
- **Reste :** P04-e. Deux défauts du jeu sont décrits dans la [fiche P04-c/d/e](P04-cde-2026-12-24.md), à corriger à part.
- **Prochaine action :** convertir les ordres et les sorts (P04-e) sur la même branche.

### 24 décembre 2026 : P04-e, ordres de combat et sorts

- **Delta :** six modules ont une source `.mts`. `spell-targeting` et `mobile-layout` restent en `.mjs`, car une preuve native cite leur empreinte.
- **Validations :** 130 189 comparaisons sans différence, couverture de 100 %. 179 défauts volontaires sur 181 sont détectés, les deux autres sont sans effet. Onze écrans sont identiques dans Chromium et WebKit.
- **Reste :** relire et intégrer P02, P03 et P04-a à P04-e. Décider du sort de la preuve native avant de convertir les deux modules restants et une partie de P04-f. Détails dans la [fiche P04-c/d/e](P04-cde-2026-12-24.md).
- **Prochaine action :** relire la branche `quality/agent-p04-cde-20261224`, puis la qualifier sur GitHub.

### Troisième lot, 24 décembre 2026

- **Contenu :** seize modules P04-c, P04-d et P04-e, réunis sur le deuxième lot. 351 modules mesurés.
- **Contrôles sur le Mac :** comparaisons sans écart, types, lint, 983 tests Node.
- **Prochaine action :** contrôle complet après la publication du deuxième lot. Branche `quality/lot-3-20261224`.

### Correction du test du conseil, 24 décembre 2026 à 3 h 20

- **Échec :** la mesure de couverture de `51487333097` s’arrête sur une erreur du test ajouté par `50f87257`. Il remettait dans la page un bouton déjà retiré, alors que la branche `if(advice)` n’existe plus dans la version commune.
- **Correction :** retour au test de `b13e7d20`. Aucun code du jeu modifié.
- **Premier lot :** `23a07a33` est en ligne, publication `51485167144`, vrai démarrage vérifié jusqu’à la carte.
- **Prochaine action :** relire le contrôle complet du deuxième lot, puis publier.

### Parcours de la taverne, 24 décembre 2026

- **Échec :** « tavern army details » dans `51487333097`. Le parcours cherchait le nom seul, alors que la fiche affiche « Nom × N ».
- **Correction :** il vérifie maintenant le nom et l’effectif. Les parcours Adibou et des améliorations gardent le nom seul, comme l’écran.
- **Reste :** ce parcours est à confirmer par le contrôle complet, il n’a pas été rejoué sur le Mac.

### 24 décembre 2026 : P04-f, dessin du combat

- **Delta :** six modules ont une source `.mts`, dont `spell-targeting` et `mobile-layout`. Trois nouveaux modules servis allègent `battle-guidance` et `battle-siege`. La preuve native qui cite d’anciennes empreintes n’est lue par aucun contrôle ; elle reste inchangée, valable pour sa révision.
- **Validations :** 319 388 comparaisons sans différence, couverture de 100 %. 1 414 défauts volontaires sur 1 419 sont détectés, les cinq autres ne changent aucun résultat. Images identiques dans Chromium et WebKit, en français et en anglais, en portrait et en paysage.
- **Reste :** les modules autonomes (P04-g). Détails dans la [fiche P04-f/g](P04-fg-2026-12-24.md).
- **Prochaine action :** convertir les modules autonomes sur la même branche.

### 24 décembre 2026 : P04-g, modules autonomes

- **Delta :** `root-size`, `image-outline`, `touch-geometry`, `battle-preferences`, `map-overview` et `autosave` ont une source `.mts`. Leurs adresses et leurs exports ne changent pas.
- **Validations :** 106 029 comparaisons sans différence, couverture de 100 %. 324 défauts volontaires sur 338 sont détectés par les comparaisons, deux autres par les tests ajoutés, les douze derniers ne changent aucun résultat. 72 captures identiques sur 72 dans Chromium et WebKit.
- **Reste :** `ui/scroll-anchor`, `hosting-bootstrap` et `download-fetch` restent en `.mjs`. Les raisons sont dans la [fiche P04-f/g](P04-fg-2026-12-24.md).
- **Prochaine action :** relire la branche `quality/agent-p04-f-20261224`, puis la qualifier sur GitHub.

### Quatrième lot, 24 décembre 2026

- **Contenu :** P04-f et six modules autonomes, repris de `a1a88248` sur le troisième lot. 354 modules mesurés.
- **Relecture :** anciens et nouveaux fichiers comparés, sans changement de comportement vu avec les données que le moteur et la page envoient.
- **Laissés en `.mjs` :** `ui/scroll-anchor`, `hosting-bootstrap` et `download-fetch`, pour les raisons données dans la fiche P04-fg.
- **Prochaine action :** contrôle complet avec le troisième lot si le deuxième passe.
- **Test de sauvegarde automatique :** réécrit avec les écouteurs enregistrés, sans événement synthétique ajouté. `web/autosave.mjs` reste couvert à 100 %.

### 24 décembre 2026 : moteur 0.4.333, une nouvelle aventure après avoir quitté un combat

- **Défaut :** quitter une partie juste après un combat, puis lancer une aventure sans recharger la page, restait bloqué sur « Preparing your game ». Il touchait aussi les parties locales. Il dépendait du moment du départ, pas du mode en ligne.
- **Cause :** le fil réseau du moteur attend la fin d’une animation de la carte, par exemple le monstre vaincu qui s’efface. Le retour au menu détruisait la carte sans réveiller ce fil. Il ne traitait plus rien, donc la connexion suivante n’aboutissait jamais.
- **Correction :** avant de détruire la partie, `CServerHandler` réveille les attentes d’animation et de dialogue, puis attend que le fil réseau ait quitté le paquet en cours. Ce fil reste en vie pour la partie suivante. `ConditionalWait` tient compte d’un arrêt demandé avant l’attente.
- **Preuves :** `leave-after-battle-native-e2e.mjs` échoue avec le 0.4.332 et passe avec le 0.4.333 dans Chromium et WebKit. Onze autres départs passent aussi dans les deux : pendant la marche, résultat ouvert, en combat et en fin de tour.
- **Essais :** les étapes communes avec `battle-replay-native-e2e.mjs` sont dans `quick-battle-steps.mjs`.
- **Prochaine action :** relire `quality/agent-retour-local-20261224`, puis la qualifier avec le moteur 0.4.333.

### Moteur 0.4.333 réuni au quatrième lot, 24 décembre 2026

- **Défaut corrigé :** partir au menu pendant une animation de la carte, juste après un combat, bloquait l’aventure suivante sur « Preparing your game… ». Le défaut touchait aussi les parties locales.
- **Relecture :** l’attente se fait sous le verrou de l’interface et le paquet en cours se termine avant la destruction de la partie.
- **À vérifier par le contrôle complet :** `campaign-journey` (groupe `combat-1`), non joué sur le Mac.
- **Limite :** quitter pendant que l’ordinateur calcule son coup peut attendre la fin de ce calcul, durée non mesurée.
- **Prochaine action :** contrôle complet de la branche `quality/lot-4-20261224`, après la publication du deuxième lot.

### Publication du deuxième lot, 24 décembre 2026 à 3 h 45

- **Preuve :** contrôle complet `51490306744` entièrement vert sur `e0547efe`. Seules les preuves de couverture et les fiches changent dans le commit publié.
- **Prochaine action :** vérifier Pages, puis lire le contrôle de `quality/lot-4-20261224`.

### Trois modules écrits par DeepSeek et corrigés, 24 décembre 2026

- **Delta :** `map-click-preferences`, `map-settings` et `turn-notifications` passent en TypeScript.
- **Relecture :** la première réponse est gardée telle quelle. Dans la deuxième, deux appels étaient devenus facultatifs et deux casts étaient présents. La troisième avait des erreurs de types. Ces points sont corrigés.
- **Preuves :** comparaison avec la version publiée sans différence (306, 4 114 et 4 018 contrôles), types stricts, lint et couverture à 100 %.
- **Reste à faire :** réunir ce lot aux modules de données suivants, puis contrôle complet.
- **Registre :** les trois fichiers servis sont classés comme générés depuis leur source.

### Publication des troisième et quatrième lots, 24 décembre 2026

- **Preuve :** contrôle complet `51494493260` vert sur `586d2099`, 43 tâches. `services-1` a échoué au premier essai et réussi au deuxième, sans changement de code.
- **Échec isolé :** sous WebKit, le menu « Plus » de la ville ne montrait pas « Recruitment hall » juste après l’arrivée en ville. Le parcours exact réussit six fois sur six en local et 72 ouvertures répétées aussi. La cause n’est pas établie.
- **Prochaine action :** vérifier Pages et un vrai démarrage. Ajouter le journal des appuis au message d’échec de `chooseMore`.

### Diagnostic des appuis perdus, 24 décembre 2026

- **Delta :** quand un choix du menu « Plus » n’apparaît pas, le message d’échec donne les 24 derniers appuis et commandes reçus par le jeu.
- **Validations :** message vérifié avec un choix absent sous WebKit. Le parcours des services réussit dans Chromium et WebKit.
- **Prochaine action :** réunir les modules de `quality/agent-p04-g-20261224`, puis contrôle complet.

### 24 décembre 2026 : P04-h, relance des téléchargements

- **Delta :** `download-fetch` a une source `.mts` et n’utilise plus `setTimeout`. Il attend un signal d’expiration, gardé en mémoire jusqu’à son événement.
- **Validations :** 71 875 comparaisons sans différence, 17 défauts volontaires sur 18 détectés, le dernier sans effet. Couverture de 100 %. Délais mesurés dans Chromium et WebKit. Un test vérifie que la libération de la mémoire ne perd pas l’attente.
- **Reste :** `offline-release` et `town-building-menu` attendent un signal sans le garder, avec un risque de blocage dans Safari. Détails dans la [fiche P04-h](P04-h-2026-12-24.md).
- **Prochaine action :** convertir les modules de données et de calcul sur la même branche.

### 24 décembre 2026 : P04-h, textes, portraits et icônes

- **Delta :** sept modules ont une source `.mts` : deux catalogues de portraits, `goonk-hd-portraits`, `spell-icons`, `advanced-classes-locales`, `scenario-title` et `recruitment-summary`. Quatre modules voisins reçoivent une déclaration de types.
- **Validations :** 18 285 comparaisons sans différence, couverture de 100 %. 541 défauts volontaires sur 546 détectés, les cinq autres sans effet.
- **Reste :** les captures avant et après, à faire avec le groupe suivant. Détails dans la [fiche P04-h](P04-h-2026-12-24.md).
- **Prochaine action :** convertir les modules de fichiers, d’affichage et de son sur la même branche.

### 24 décembre 2026 : P04-h, fichiers, affichage et son

- **Delta :** six modules ont une source `.mts` : `mobile-render`, `game-mount`, `lazy-assets`, `audio-recovery`, `game-storage` et `creature-portraits`. La branche compte treize modules convertis, plus `download-fetch`.
- **Validations :** 27 184 comparaisons sans différence, couverture de 100 %. Treize défauts volontaires restent non détectés : onze sans effet, deux sur le texte d’une erreur. 96 images d’écran et 228 portraits identiques avant et après dans Chromium et WebKit.
- **Reste :** contrôle complet GitHub, parcours avec le vrai moteur et installation réelle non exécutés. Modules laissés en `.mjs` et raisons dans la [fiche P04-h](P04-h-2026-12-24.md).
- **Prochaine action :** relire `quality/agent-p04-g-20261224`, puis la qualifier sur GitHub.

### Cinquième lot réuni, 24 décembre 2026

- **Delta :** trois réglages issus de DeepSeek et quatorze modules de données, de portraits, de son et de stockage. 60 modules convertis au total.
- **Relecture :** anciens et nouveaux codes comparés à la lecture, avec les preuves de la fiche P04-h.
- **Validations locales :** types verts. Vitest : 2 409 tests réussis et 2 échecs déjà connus sur ce Mac (`git-quality-native-contract`, `visual-workspace-reference`).
- **Reste :** contrôle complet GitHub. `web/offline-release.mjs` et `web/town-building-menu.mjs` attendent un `AbortSignal` sans le garder ; il pourrait être perdu dans WebKit.
- **Prochaine action :** lancer le contrôle complet, puis corriger ces deux attentes.

### Contrôle C++ remis au vert, 24 décembre 2026

- **Constat :** « C++ Quality Gate » échouait sur `main` depuis `f872e501`, soit quatre publications. `EraPlayerRequests.h` était mesuré à 64,29 % pour un minimum de 80 %.
- **Cause :** le compilateur calculait `staysInFolder` d’avance sur des textes constants. Le code était vérifié sans être exécuté pendant la mesure.
- **Delta :** le test transmet ses textes à l’exécution par `RuntimeTestInput.h`. Mesure locale : 100 % des lignes, fonctions et branches. Aucun changement du moteur.
- **Reste :** vérifier ce contrôle, en plus de Pages, après chaque publication.

### Publication des lots 3 à 5, 24 décembre 2026

- **Preuves :** contrôle complet `51506466820` et contrôle C++ `51506507165` verts sur `01c3b276`.
- **Décision :** la publication `51501651952` des lots 3 et 4 est annulée. Ses captures dataient d’avant la publication des lots 1 et 2 ; elle rejouait donc toutes les comparaisons. Ce commit contient les mêmes lots.
- **Règle à retenir :** lancer le contrôle complet d’un lot après la publication du précédent, sinon ses captures ne sont pas reprises.
- **Prochaine action :** vérifier Pages, le contrôle C++ et un vrai démarrage.

### 24 décembre 2026 : P04-i, attentes gardées en mémoire

- **Delta :** nouveau module `timed-wait`, utilisé par `download-fetch`, `offline-release`, `hosted-match-request` et `action-feedback`. Les trois derniers ont une source `.mts` et n’utilisent plus `setTimeout`. `battle-director`, son dessin `battle-action-paint` et `scenario-preview` sont aussi convertis, puis `temporary-assets` et `asset-cache`, découpés en cinq modules.
- **Validations :** 81 252 comparaisons sans différence sur les modules convertis, couverture de 100 %, mise à jour hors ligne rejouée dans Chromium et WebKit. Lecture et installation de fichiers identiques dans ces deux navigateurs.
- **Reste :** contrôle complet GitHub. `town-building-menu` garde son attente fragile, car son empreinte est contrôlée par la preuve native `source127`. `mobile-viewport` reste en `.mjs`, faute d’iPhone pour vérifier ses minuteries. Détails dans la [fiche P04-i](P04-i-2026-12-24.md).
- **Prochaine action :** relire `quality/agent-p04-i-20261224`, puis lancer le contrôle complet.

### Sixième lot réuni, 24 décembre 2026

- **Delta :** `offline-release`, `hosted-match-request`, `action-feedback`, `battle-director`, `scenario-preview`, `temporary-assets` et `asset-cache` convertis, avec cinq petits modules partagés. 72 modules TypeScript au total, 359 modules couverts.
- **Relecture :** anciens et nouveaux codes lus en entier. Aucune différence de comportement relevée, hors données invalides décrites dans la fiche P04-i.
- **Validations locales :** types et inventaire verts. Vitest : 2 422 tests réussis et 2 échecs déjà connus sur ce Mac.
- **Reste :** contrôle complet avec le vrai moteur. `web/town-building-menu.mjs` garde une attente fragile à la ligne 377 ; la corriger demande de rejouer la preuve `source127`. Les trois outils adaptés hors CI n’ont pas été rejoués.
- **Prochaine action :** lire le contrôle complet, puis publier.

### Publication du sixième lot, 24 décembre 2026

- **Preuve :** contrôle complet `51515294257` vert au premier essai sur `9827f1bb`, vrai moteur compris.
- **Reste :** septième lot confié à deux agents Claude, sur des fichiers séparés.
- **Prochaine action :** vérifier Pages et un vrai démarrage, puis relire le septième lot.

### 24 décembre 2026 : P04-k, langue, appuis tactiles et vues partagées

- **Delta :** `town-building-menu` garde en mémoire son attente de 1 600 ms, avec un test qui échoue sur l’ancien code. `i18n`, `locale-state`, `resources` et `faction-art` sont en TypeScript. `mobile-press`, `menu-press` et `battle-controls` sont en TypeScript et partagent le nouveau module servi `press-target`. `game-calendar`, `hero-movement` et `runtime-scheduling` sont en TypeScript. Le message de sauvegarde n’utilise plus `setTimeout`.
- **Validations :** comparaisons identiques, couverture à 100 %, types et lint verts. Suite Vitest entière : 2 453 réussites et les deux échecs déjà connus sur ce Mac.
- **Reste :** les empreintes des modules convertis et de `town-building-menu` dans `wog-source-transitions.json`, à mettre à jour après relecture et avec le vrai moteur. Détails dans la [fiche P04-k](P04-k-2026-12-24.md).
- **Prochaine action :** relire la branche, mettre à jour les onze empreintes, puis lancer le contrôle complet avec le vrai moteur.

### Réunion de la première moitié du septième lot, 24 décembre 2026

- **Delta :** dix modules de langue, de ressources, de calendrier et d'appui, plus `press-target`. L'attente de `town-building-menu` ne peut plus être perdue par WebKit.
- **Relecture :** ancien et nouveau code lus ligne par ligne, sans différence hors données incorrectes. Les deux catalogues de traduction réels passent la nouvelle validation.
- **Empreintes :** onze fichiers enregistrés dans `wog-source-transitions.json`. Le vrai moteur n'a pas encore été rejoué : le travail `source127` du contrôle complet doit être vert avant toute publication.
- **Reste :** seconde moitié du lot, puis contrôle complet.

### 24 décembre 2026 : P04-j, fenêtres, chargement et noms des bâtiments

- **Delta :** les quatorze modules, avec cinq petits modules partagés à la fin du lot. `recruitment-batch` attend avec `timed-wait` au lieu de `setTimeout`.
- **Validations :** aucune différence entre l’ancien et le nouveau code, couverture de 100 %, écrans comparés dans Chromium et WebKit. Les chiffres et les défauts non détectés sont dans la [fiche P04-j](P04-j-2026-12-24.md).
- **Reste :** contrôle complet GitHub et vrai moteur. Si `game-calendar` est converti dans une autre branche, supprimer `src/browser/game-calendar.d.mts` à la réunion.
- **Prochaine action :** relire `quality/agent-lot7-a-20261224`, la réunir avec l’autre partie du lot, puis lancer le contrôle complet.

### Septième lot réuni, 24 décembre 2026

- **Delta :** quatorze modules de chargement, de recrutement, de campagne et de ville, plus cinq petits modules servis. 103 modules TypeScript en tout, 365 modules couverts attendus.
- **Relecture :** ancien et nouveau code lus en entier, sauf les données des bâtiments, comparées par le programme de l'agent.
- **Validations locales :** types verts, Vitest 2 460 réussis et les deux échecs déjà connus sur ce Mac.
- **Non vérifié :** l'écran de chargement n'a pas de comparaison en vrai navigateur hors du contrôle complet.
- **Prochaine action :** lire le contrôle complet, dont `source127`, puis publier.

### Publication du septième lot, 24 décembre 2026

- **Preuve :** contrôle complet `51534564318` vert au premier essai sur `7249b47d`. `source127` a rejoué le vrai moteur avec les onze empreintes enregistrées.
- **Correction de compte :** 73 modules étaient en ligne avant ce lot, et non 72. Un module d'un sous-dossier manquait au décompte.
- **Reste :** huitième lot confié à deux agents Claude, sur des fichiers séparés.
- **Prochaine action :** vérifier Pages et un vrai démarrage, puis relire le huitième lot.

### Préparation d'un lot délégué, 24 décembre 2026

- **Delta :** cas de comparaison et déclaration pour trois petits modules d'interface. Aucun module servi ne change. Voir `P04-n-2026-12-24.md`.
- **Tableau commun :** suppression des volumes et conteneurs Docker heroes reportée, avec l'accord de Franky.
- **Prochaine action :** relire la demande exacte, l'envoyer, puis relire le résultat.

### Trois modules d'interface délégués, 24 décembre 2026

- **Septième lot publié :** `a26c9083`, Pages 51539242527 verte, 103 fichiers servis identiques, vrai démarrage sans erreur.
- **Delta :** `ui/split-button`, `ui/commander-skill` et `ui/hero-summary` viennent de sources TypeScript. Comparaison identique, types et règles verts.
- **Vitest entier local :** 2 459 réussis, 3 échecs. L'un est connu sur ce Mac (`visual-workspace-reference`). Le nom des deux autres n'a pas été conservé : les relever à la prochaine suite entière. 135 tests ciblés sont verts.
- **Prochaine action :** réunir avec le huitième lot, relancer la suite entière en gardant son journal, puis le contrôle complet.

### Modèle conseillé pour les relectures difficiles, 24 décembre 2026

- **Delta :** le guide de coordination conseille Opus 5.6 au lieu d'Opus 5.5, à la demande de Franky. Aucun code ne change.
- **Prochaine action :** inchangée, réunir avec le huitième lot.

### Suite entière relevée sur un serveur Linux, 24 décembre 2026

- **Résultat du neuvième lot :** 2 462 tests Vitest réussis, dont quatre rejoués après l'installation de `zip`, absent du serveur au premier essai. Les trois échecs vus sur le Mac n'y apparaissent pas.
- **Consigne :** le guide de coordination demande de lire la charge du Mac avant de lancer des agents, et de démarrer le serveur d'abord si elle est trop haute.
- **Prochaine action :** inchangée, réunir avec le huitième lot.

### Préparation du onzième lot, 24 décembre 2026

- **Delta :** comparaisons et déclarations pour trois autres petits modules d'interface. Aucun module servi ne change. Voir `P04-q-2026-12-24.md`.
- **Prochaine action :** relire la demande exacte, l'envoyer, puis relire le résultat. Réunir le huitième et le neuvième lot dès que les agents rendent leur travail.

### Onzième lot converti, 24 décembre 2026

- **Delta :** `ui/action-tile`, `ui/native-viewport` et `ui/data-display` viennent de TypeScript. Voir `P04-q-2026-12-24.md`.
- **Validations :** comparaisons égales, types, lint et inventaire sans erreur.
- **Prochaine action :** réunir les lots prêts, puis une seule qualification complète.

### Menu du jeu sous l'encoche, 24 décembre 2026

- **Constat :** essai du jeu publié dans Safari sur un iPhone 17 simulé. En paysage, le menu passait sous l'encoche.
- **Cause :** la marge fixe de `mobile-compact.css` remplaçait celle de `mobile-review.css`. En portrait, le menu ouvert touchait aussi l'encoche sans barre de Safari.
- **Delta :** les marges du menu tiennent compte de l'encoche dans les deux sens. Sans encoche, elles gardent la même valeur.
- **Validation :** `creature-overlay-bounds-e2e.mjs` contrôle le menu. Il échoue sans la correction et passe avec elle dans Chromium et WebKit.
- **Prochaine action :** réunir ce correctif avec les lots prêts, puis contrôler `source127` dans la qualification complète.

### Préparation du douzième lot, 24 décembre 2026

- **Delta :** comparaisons pour les onglets, l'accordéon et le dernier sort. Aucun module servi ne change. Voir `P04-r-2026-12-24.md`.
- **Prochaine action :** relire la demande exacte, l'envoyer, puis relire le résultat.

### Essai automatique sur iPhone simulé, 24 décembre 2026

- **Demande :** le propriétaire souhaite essayer chaque publication dans le vrai Safari d'iOS, sans charger son Mac.
- **Delta :** `iphone-simulator.yml` lance un iPhone simulé sur un Mac de GitHub après une publication réussie. Il ne retarde donc pas la publication.
- **Parcours :** `iphone-simulator.mjs` démarre une partie, ouvre la ville et les bâtiments, finit un tour et contrôle le menu dans les deux sens de l'écran.
- **Reste :** qualifier le premier passage, puis ajouter un combat.
- **Accès à la page :** aucun script. Le parcours trouve, regarde et touche les boutons par les commandes de `safaridriver`.

### Méthode de travail commune, 24 décembre 2026

- **Delta :** `MIGRATION_TYPESCRIPT.md` et `coordination.md` décrivent le travail en parallèle, le rôle de DeepSeek et l'essai sur iPhone simulé sans son. La consigne vaut pour Claude Code, Codex et Antigravity.
- **Prochaine action :** qualifier le premier passage de `iphone-simulator.yml`.

### Conversion du douzième lot, 24 décembre 2026

- **Delta :** onglets, accordéon et dernier sort écrits par DeepSeek, relus en entier, puis servis depuis TypeScript.
- **Validations :** 204, 203 et 1 504 cas égaux, 378 cas égaux pour les onglets de créature qui en dépendent. Types et lint verts.
- **Prochaine action :** série Vitest complète, puis réunion des lots.

### Préparation du treizième lot, 24 décembre 2026

- **Delta :** comparaisons pour les boutons de retour, le dialogue natif et le montage des panneaux. Types ajoutés pour les fonctions voisines. Aucun module servi ne change. Voir `P04-s-2026-12-24.md`.
- **Prochaine action :** relire la demande exacte, l'envoyer, puis relire le résultat.

### Premier passage sur iPhone simulé, 24 décembre 2026

- **Résultat :** exécution 51569769996 rouge avant le jeu. `safaridriver` a dépassé son délai en ouvrant Safari sur un simulateur tout juste démarré.
- **Delta :** ouvrir Safari avant la session, puis accepter jusqu'à quatre essais de connexion. Le parcours lui-même n'est jamais rejoué.
- **Prochaine action :** lire le deuxième passage.

### 24 décembre 2026 : P04-m, connexion et reprise de partie

- **Delta :** `online-login`, `online-room-entry` et `session-recovery` sont en TypeScript, avec trois petits modules servis. `timed-wait` fournit `createTimer`. L’outil de comparaison tire maintenant aussi l’anglais dès le premier état.
- **Validations :** comparaisons identiques, couverture à 100 %, types et lint verts. Chiffres et défauts non détectés dans la [fiche P04-m](P04-m-2026-12-24.md).
- **Reste :** contrôle complet GitHub et vrai moteur.
- **Prochaine action :** convertir les panneaux d’armée, puis le marché et le démarrage.

### 24 décembre 2026 : P04-m, armée, bâtisseur et progression

- **Delta :** `troop-actions`, `army-upgrades`, `troop-equipment`, `cave-builder` et `progression-choices` sont en TypeScript, avec six petits modules servis. `troop-deployment` reste en `.mjs`, sans changement : le convertir demande un choix sur ses boutons. Leurs minuteries passent par `createTimer`, avec les mêmes durées.
- **Validations :** comparaisons identiques, couverture à 100 %, types et lint verts. Chiffres et défauts non détectés dans la [fiche P04-m](P04-m-2026-12-24.md).
- **Reste :** contrôle complet GitHub et vrai moteur.
- **Prochaine action :** convertir le marché, le démarrage, les listes et l’arbre du commandant.

### 24 décembre 2026 : P04-m, marché, démarrage et listes

- **Delta :** `marketplace`, `boot-screen`, `material-select` et `commander-tree` sont en TypeScript, avec quatre petits modules servis. Douze des treize modules du lot sont convertis.
- **Validations :** comparaisons identiques, couverture à 100 %, types et lint verts. Chiffres et défauts non détectés dans la [fiche P04-m](P04-m-2026-12-24.md).
- **Reste :** contrôle complet GitHub et vrai moteur.
- **Prochaine action :** relire `quality/agent-lot8-b-20261224`, la réunir avec l’autre moitié du huitième lot, puis lancer le contrôle complet.

### 24 décembre 2026 : réunion du huitième lot, partie B

- **Delta :** `quality/agent-lot8-b-20261224` rejoint les lots 9, 11, 12 et 13 dans `quality/reunion-lots-8-13-20261224`. Les déclarations de `mui-runtime` et de `primitives` ont été réunies.
- **Relecture :** les douze modules ont été lus en face de l'ancien code. Aucune régression trouvée. Défaut ancien conservé : le marché peut afficher « sans réponse » si le moteur répond pendant l'envoi.
- **Validations :** types, lint, commentaires et inventaire verts après réunion. Les douze fichiers de tests en échec sur un serveur chargé passent une fois rejoués, 80 tests sur 80.
- **Reste :** partie A du huitième lot, dixième lot, tests complets et contrôle GitHub.
- **Prochaine action :** relire puis réunir les branches des trois agents encore actifs.

### 24 décembre 2026 : treizième lot et essai iPhone

- **Delta :** `back-buttons`, `ui/native-dialog` et `ui/panel-mount` sont en TypeScript. L'essai iPhone mesure la taille des boutons, car Safari sur iOS refuse la commande qui dit si un élément est affiché.
- **Validations :** comparaisons identiques à l'ancien code, 31 tests ciblés, types et lint verts. Détails dans la [fiche P04-s](P04-s-2026-12-24.md).
- **Reste :** partie A du huitième lot, dixième lot et contrôle GitHub.
- **Prochaine action :** lire le troisième essai iPhone, puis réunir les branches des agents.

### 24 décembre 2026 : outil de comparaison et quatorzième lot

- **Delta :** l'outil de comparaison comptait comme identiques des séries qui échouaient des deux côtés. Il joue chaque module à part et refuse une série où tout échoue. Les cas de `ui/menu` et `ui/hero-navigation` sont prêts.
- **Validations :** 110 modules rejoués contre la version publiée, tous identiques. Détails dans la [fiche P04-t](P04-t-2026-12-24.md).
- **Essai iPhone :** le troisième passage n'a pas démarré, faute de Mac libre chez GitHub. Il est relancé.
- **Reste :** partie A du huitième lot, dixième lot et contrôle GitHub.
- **Prochaine action :** relire les deux modules écrits par DeepSeek, puis réunir les branches des agents.

### 24 décembre 2026 : essai iPhone, attente du premier téléchargement

- **Delta :** le script attend jusqu'à 15 minutes le premier écran, note la durée réelle et dit ce qu'il a trouvé en cas d'échec.
- **Constat :** au troisième passage, l'accueil est visible sur la capture finale, mais le bouton n'a pas été trouvé en 5 minutes. La cause reste à confirmer.
- **Validations :** `battle-controls`, `menu-press` et `mobile-press` sont identiques à `f270d99d`. Leur écart avec `aabf4236` vient de cette correction voulue des appuis.
- **Reste :** quatrième passage iPhone, lots 8 A, 10 et 14, contrôle GitHub.
- **Prochaine action :** lire le quatrième passage, puis relire le lot 14.

### 24 décembre 2026 : quatorzième lot

- **Delta :** `ui/menu` et `ui/hero-navigation` sont en TypeScript. Écrits par DeepSeek, relus et corrigés par Claude.
- **Validations :** comparaisons identiques à la version publiée, tests ciblés, types et lint verts. Détails dans la [fiche P04-t](P04-t-2026-12-24.md).
- **Reste :** partie A du huitième lot, dixième lot et contrôle GitHub.
- **Prochaine action :** réunir les branches des agents, puis lancer le contrôle complet.

### Dixième lot, salon, 24 décembre 2026

- **Delta :** `scenario-filters`, `campaign-setup`, `lobby-options`, `lobby-choices` et `online-lobby` viennent de sources TypeScript, avec treize petits modules servis. 378 modules couverts attendus. Voir `P04-p-2026-12-24.md`.
- **Validations :** comparaisons identiques, types, lint complet et inventaire verts.
- **Reste :** cinq empreintes à mettre à jour après relecture. `wog-options` reste en `.mjs`, car deux autres preuves le lient.
- **Prochaine action :** convertir `hosted-match-create`, puis `hosted-turn-notifications`.

### Dixième lot, création de partie, 24 décembre 2026

- **Delta :** `hosted-match-create` vient d’une source TypeScript, avec sept petits modules servis. 385 modules couverts attendus.
- **Validations :** comparaison identique, couverture à 100 %, types et lint verts.
- **Reste :** aucune empreinte à changer pour ce module.
- **Prochaine action :** convertir `hosted-turn-notifications`, sans changer l’ordre des requêtes ni de la connexion.

### Dixième lot, parties en ligne, 24 décembre 2026

- **Delta :** `hosted-turn-notifications` vient d’une source TypeScript, découpée en vingt fichiers servis. 404 modules couverts attendus. Voir `P04-p-2026-12-24.md`.
- **Tests :** l’horloge simulée de ces tests règle aussi les limites de temps du navigateur. Les durées et les vérifications ne changent pas.
- **Validations :** comparaison identique, couverture à 100 %, types et lint complet verts, 2 490 tests Vitest réussis sur 2 490 avant la correction de focus.
- **Correction :** le test `mobile-random-map` suit maintenant les nouvelles limites de temps du salon.
- **Tests ajoutés :** demande de carte, retour au salon ou à la campagne, création d’un salon et chrono.
- **Comparaison rejouée avec d’autres séries :** un défaut de focus corrigé dans `lobby-choices`. `hosted-match-create` diffère dans les séries 12 et 129, à analyser avant la réunion.
- **Reste :** six empreintes à mettre à jour après relecture, puis le vrai moteur à rejouer sur GitHub.
- **Prochaine action :** relire la branche `quality/agent-lot10-b-20261224` et la réunir avec les autres parties du lot.

### 24 décembre 2026 : réunion du lot 10 B

- **Delta :** salon, création de partie et parties en ligne réunis avec les lots 8 B à 14. Types partagés accordés entre `online-room-entry`, `hosted-connection` et l'état du moteur.
- **Constat :** le générateur de séries plus varié montrait un écart sur deux séries de `hosted-match-create`. La fenêtre des châteaux était photographiée pendant sa disparition. Après attente de la fin de l'affichage, les 150 séries sont identiques.
- **Validations :** 399 tests ciblés, types et lint verts. Sept modules identiques à `a26c9083`.
- **Reste :** `lobby-choices` à rejouer, son ancien code lève une erreur tardive qui arrête la comparaison. Lots 8 A et 10 A.
- **Prochaine action :** réunir le lot 8 A.

### 24 décembre 2026 : quatrième essai iPhone

- **Constat :** le premier téléchargement prend 290 secondes sur le Mac de GitHub. L'accueil s'affiche et l'appui sur « New adventure » part, mais le salon ne s'ouvre pas en 5 minutes. La cause n'est pas connue : appui perdu ou moteur lent.
- **Delta :** le script appuie jusqu'à trois fois, prend une image après chaque attente et écrit le nombre d'appuis nécessaires. Le test du salon utilise un vrai appui au lieu d'un signal du navigateur.
- **Reste :** cinquième passage. Plus d'un appui nécessaire serait un défaut à étudier.
- **Prochaine action :** réunir le lot 8 A.

### 24 décembre 2026 : P04-l, ville, dialogues, installation et vue verticale

- **Delta :** treize modules TypeScript. Quinze modules servis naissent du découpage. `town/building-art` reste en `.mjs`, car un outil le génère à partir des archives du jeu.
- **Validations :** 13 comparaisons sans écart avec l’outil corrigé et le générateur d’entrées de la réunion, 100 % de couverture, types et lint verts. Vitest entier sur le serveur : 2 474 réussis, et 8 tests bloqués par la charge qui passent relancés seuls.
- **Reste :** contrôle complet GitHub, vrai moteur et iPhone. Si l’autre partie du lot apporte `boot-screen.mts`, supprimer `src/browser/boot-screen.d.mts` à la réunion. Le nombre de modules couverts attendu passe à 380 et doit être recompté avec la partie B.
- **Prochaine action :** relire `quality/agent-lot8-a-20261224`, la réunir avec la partie B, puis lancer le contrôle complet avec `source127`.

### 24 décembre 2026 : réunion du lot 8 A

- **Delta :** ville, guilde des mages, châteaux des parties en ligne, grimoire, fort de la colline, installation, stockage et combat vertical réunis. Les déclarations provisoires sont remplacées par les vrais types.
- **Constat :** l'écran d'installation refuse maintenant une page sans zone d'état avec une erreur nommée. L'ancien code levait déjà une `TypeError`.
- **Validations :** types verts. Suite complète et comparaisons à lancer sur le serveur.
- **Reste :** lot 10 A, `lobby-choices`, contrôle GitHub.
- **Prochaine action :** suite Vitest complète et comparaisons avec `a26c9083`.

### 24 décembre 2026 : séries plus variées pour le lot 8 A

- **Delta :** seuls les cas de comparaison changent. Les 13 modules restent identiques à `7249b47d` selon l'agent.
- **Validations :** suite complète et comparaison générale en cours sur le serveur.
- **Reste :** lot 10 A, `lobby-choices`, contrôle GitHub.
- **Prochaine action :** lire les deux résultats du serveur.

### 24 décembre 2026 : focus du choix de château

- **Delta :** après un réglage du nombre de joueurs, choisir un château plaçait le focus sur la carte au lieu de sa section. Ce défaut venait de la conversion et n'a pas été publié. Il est corrigé.
- **Preuve :** les séries plus variées l'ont trouvé. Un test Vitest échoue avec le défaut et passe avec la correction. `lobby-choices` est identique à `a26c9083`.
- **Validations :** suite complète de 2 532 tests verte juste avant cette correction, 63 tests du salon verts après. Les autres modules comparés sont identiques.
- **Délais iPhone :** le script attend que le simulateur accepte d'ouvrir une adresse.
- **Prochaine action :** contrôle complet GitHub de cette révision, puis publication.

### 24 décembre 2026 : publication des lots 8 à 14

- **Delta :** 113 modules TypeScript de plus, 216 en tout. Le menu ne passe plus sous l'appareil photo en paysage.
- **Validations :** contrôle complet 51588361791 vert, 43 tâches sur 43, sur `0561a1d3`. 130 comparaisons identiques à la version en ligne. `lobby-choices` est identique après sa correction.
- **Reste :** lots 10 A, 15, 16 et 17. Sur l'iPhone simulé de GitHub, un premier appui se perd aussi sur la version en ligne d'avant ce lot. La cause est à trouver.
- **Prochaine action :** vérifier la publication Pages, les fichiers servis et un vrai démarrage.

### 24 décembre 2026 : bouton « Copier le code »

- **Delta :** le bouton copie le code affiché. Il copiait « undefined », parce qu'il lisait le cadre du champ. Sans accès au presse-papiers, le code est maintenant sélectionné, alors qu'une erreur arrêtait l'action.
- **Validations :** les tests échouent avec l'ancien code et passent avec le nouveau.
- **Reste :** lots 10 A, 15, 16 et 17 à relire et à réunir.
- **Prochaine action :** contrôle complet avec ces lots.

### 24 décembre 2026 : lot 17, premiers scripts de construction

- **Delta :** `src/scripts/X.mts` écrit `scripts/X.mjs`, avec les types de Node 22. `copy-public-tree` sert de pilote. Les cas de comparaison de `version-runtime`, `wasm-constant` et `asset-packs` sont écrits avant l'envoi à DeepSeek.
- **Preuve :** les quatre scripts sont identiques à `0561a1d3`. Le pilote donne le même code minifié.
- **Validations :** types, lint et tests ciblés. Suite complète et contrôle GitHub à faire avec le lot réuni.
- **Reste :** envoyer les trois scripts à DeepSeek, puis relire.
- **Prochaine action :** préparer le lot `delegated/`.

### 24 décembre 2026 : lot 17, trois scripts écrits par DeepSeek

- **Delta :** `scripts/version-runtime`, `scripts/wasm-constant` et `scripts/asset-packs` viennent de sources TypeScript. Claude a relu les demandes, puis les réponses ligne par ligne. Aucune correction n'a été nécessaire.
- **Validations :** référence des commentaires réduite. 25 052, 60 001 et 30 001 comparaisons identiques à la version publiée. Types, règles et tests des scripts réussis.
- **Reste :** lots 10 A, 15 et 16 à relire et à réunir.
- **Prochaine action :** contrôle complet avec ces lots.

### 24 décembre 2026 : trois autres scripts prêts pour DeepSeek

- **Delta :** cas de comparaison de `script-policy`, `cpp-comment-scan` et `mod-assets`, écrits avant l'envoi.
- **Validations :** 20 002, 40 007 et 1 501 comparaisons identiques sur le code non converti.
- **Prochaine action :** envoyer les trois demandes relues à DeepSeek.

### 24 décembre 2026 : P04-u, pertes estimées en combat

- **Delta :** `ui/battle-losses` en TypeScript strict, avec la place des étiquettes dans `ui/battle-loss-layout`. Voir la [fiche P04-u](P04-u-2026-12-24.md).
- **Validations :** 4 201 comparaisons identiques à `42d7beab`, 100 % de couverture, types et lint verts.
- **Reste :** `battle-dual-view`, `ui/rail-chrome` et `ui/modal-boundary` sur la même branche. Contrôle complet GitHub.
- **Prochaine action :** convertir `battle-dual-view`, dont l’empreinte figure dans `wog-source-transitions.json`.

### 24 décembre 2026 : P04-u, double vue du combat

- **Delta :** `battle-dual-view` en TypeScript strict, avec ses cadrages et ses appuis dans deux modules. Voir la [fiche P04-u](P04-u-2026-12-24.md).
- **Validations :** 4 501 comparaisons identiques à `42d7beab`, 100 % de couverture, types et lint verts.
- **Reste :** `ui/rail-chrome`, `ui/modal-boundary`, contrôle complet GitHub. L’empreinte de `battle-dual-view` est à lier dans `wog-source-transitions.json` après `source127`.
- **Prochaine action :** convertir `ui/rail-chrome`.

### 24 décembre 2026 : P04-u, barre latérale

- **Delta :** `ui/rail-chrome` en TypeScript strict. Voir la [fiche P04-u](P04-u-2026-12-24.md).
- **Validations :** 902 comparaisons identiques à `42d7beab`, 100 % de couverture, types et lint verts.
- **Reste :** `ui/modal-boundary`, contrôle complet GitHub. Les empreintes de `battle-dual-view` et de `ui/rail-chrome` sont à lier après `source127`.
- **Prochaine action :** convertir `ui/modal-boundary`.

### 24 décembre 2026 : P04-u, dialogues

- **Delta :** `ui/modal-boundary` en TypeScript strict, champs de pertes du combat vérifiés contre le moteur, test de l’appui sur le fond. Voir la [fiche P04-u](P04-u-2026-12-24.md).
- **Validations :** 502 comparaisons identiques à `42d7beab`, 100 % de couverture, types et lint verts, 2 537 tests Vitest réussis sur le serveur.
- **Reste :** contrôle complet GitHub, vrai moteur, vrais navigateurs et iPhone simulé. Les empreintes de `battle-dual-view` et de `ui/rail-chrome` sont à lier après `source127`.
- **Prochaine action :** relire le quinzième lot, puis le réunir.

### 24 décembre 2026 : lots 15 et 19 réunis

- **Delta :** quinzième lot relu et réuni (pertes en combat, double vue, barre latérale, dialogues). Trois scripts de construction passent en TypeScript strict avec DeepSeek : `script-policy`, `cpp-comment-scan` et `mod-assets`.
- **Validations :** comparaisons identiques à `22f27cc4` : 20 002, 40 007 et 1 501 pour les scripts ; 6 001, 4 501, 902 et 502 pour le lot 15. La réponse de DeepSeek pour `script-policy` importait `node:process` : sa preuve a été refusée, l’import est retiré à la relecture.
- **Reste :** lots 10 A, 16 et 20 chez les agents, contrôle complet GitHub, puis publication.
- **Prochaine action :** réunir les lots 10 A et 16.

### 24 décembre 2026 : cas de comparaison du lot 21

- **Delta :** cas de comparaison pour `assets`, `goonk-experience-profiles` et `boot-screen`, écrits avant l’envoi à DeepSeek. `script-policy` ne garde plus de branche impossible.
- **Validations :** code non converti identique à `22f27cc4` : 1 509, 20 001 et 5 001 comparaisons. `script-policy` reste identique et couvert à 100 %.
- **Reste :** réponse de DeepSeek, puis relecture.
- **Prochaine action :** réunir les lots 10 A et 16.

### 24 décembre 2026 : lot 21, trois scripts de construction

- **Delta :** `assets`, `boot-screen` et `goonk-experience-profiles` en TypeScript strict, écrits par DeepSeek et relus. La réponse pour `assets` oubliait le champ `notes` : son code est repris après une preuve faite ici.
- **Validations :** comparaisons identiques à `22f27cc4` : 1 509, 5 001 et 20 001. Types, lint, tests et couverture à 100 %.
- **Reste :** lots 10 A, 16 et 20, contrôle complet GitHub, essai iPhone.
- **Prochaine action :** réunir les lots 10 A et 16.

### 24 décembre 2026 : contrôle des fichiers publiés

- **Delta :** `verify-asset-transports` en TypeScript strict, découpé en petites fonctions.
- **Validations :** 3 002 comparaisons identiques à `22f27cc4`, avec de vrais fichiers, 15 défauts provoqués, un fichier de plus de 4 Mio et le nombre de fichiers ouverts. Couverture à 100 %.
- **Reste :** lots 10 A, 16 et 20, contrôle complet GitHub, essai iPhone.
- **Prochaine action :** réunir les lots 10 A et 16.

### Mithril, guilde des voleurs et troupes d'une armée, 24 décembre 2026

- **Delta :** `mithril-enhancements`, `thieves-guild-view` et `army-panel` viennent de sources TypeScript, avec cinq petits modules servis en plus. 370 modules couverts attendus.
- **Validations :** aucune différence entre l'ancien et le nouveau code sur 2 574 comparaisons, couverture de 100 %, types et règles verts. Voir la [fiche P04-o](P04-o-2026-12-24.md).
- **Empreintes :** les trois fichiers sont liés par `wog-source-transitions.json`. Elles ne sont pas modifiées ici et le vrai moteur n'a pas été rejoué.
- **Reste :** `recruitment-families`, `hero-equipment` et `hero-exchange`, déjà écrits, sont en cours de contrôle.
- **Prochaine action :** finir ces deux groupes, relire la branche, enregistrer les empreintes, puis lancer le contrôle complet.

### Recrutement et équipement des héros, 24 décembre 2026

- **Delta :** `recruitment-families` et `hero-equipment` viennent de sources TypeScript, avec quatorze petits modules servis en plus. 384 modules couverts attendus.
- **Validations :** aucune différence sur 2 723 comparaisons, couverture de 100 %, 83 tests ciblés verts, types et règles verts. Voir la [fiche P04-o](P04-o-2026-12-24.md).
- **Empreintes :** les deux fichiers sont liés par `wog-source-transitions.json`, non modifié ici. Le vrai moteur n'a pas été rejoué.
- **Reste :** `hero-exchange`, déjà écrit, est en cours de contrôle avec l'horloge simulée. Les parcours tactiles et la suite entière viennent ensuite.
- **Prochaine action :** finir `hero-exchange`, puis relire la branche.

### Correction du recrutement des héros, 24 décembre 2026

- **Delta :** `recruitment-purchase` désélectionne de nouveau les cartes avant d'échouer quand le recrutement est déjà fermé. Les cas de comparaison du lot savent maintenant parcourir une feuille de style.
- **Cause :** la première comparaison du recrutement s'arrêtait à l'ouverture des écrans et ne voyait pas cet écart. Voir la [fiche P04-o](P04-o-2026-12-24.md).
- **Validations :** 2 002 comparaisons identiques pour le recrutement, 157 pour l'armée, 2 302 pour le mithril, 121 pour la guilde et 722 pour l'équipement.
- **Prochaine action :** finir `hero-exchange`, puis les parcours tactiles et la suite entière.

### Échange entre deux héros, 24 décembre 2026

- **Delta :** `hero-exchange` vient de sources TypeScript, avec neuf petits modules servis en plus. 393 modules couverts attendus. L'adresse de la silhouette du héros est de nouveau écrite en toutes lettres dans `hero-equipment`, pour que l'outil de test la reconnaisse. `mobile-adibou-royal-nest` voit maintenant l'attente de 320 ms de l'aperçu et la termine lui-même.
- **Validations :** aucune différence entre l'ancien et le nouveau code, couverture de 100 %, types et règles verts, parcours tactiles verts dans les deux navigateurs. Chiffres dans la [fiche P04-o](P04-o-2026-12-24.md).
- **Comparaisons :** les six modules du lot sont rejoués avec l'outil corrigé de `quality/reunion-lots-8-13-20261224`, et avec des suites dirigées pour la division, les confirmations et les ordres rares.
- **Suite entière sur le serveur de test :** 2 470 réussis, aucun échec.
- **Empreintes :** cinq fichiers convertis sont liés par `wog-source-transitions.json`, non modifié ici. Le vrai moteur n'a pas été rejoué.
- **Prochaine action :** relire la branche, enregistrer les cinq empreintes, la réunir avec les autres lots, puis lancer le contrôle complet.

### Réunion du lot 10 A et comparaisons du lot 22, 24 décembre 2026

- **Delta :** `mithril-enhancements`, `thieves-guild-view`, `hero-equipment` et `hero-exchange` rejoignent le lot 18, avec leurs petits modules. `army-panel` et `recruitment-families` avaient aussi été confiés au lot 16 par erreur : la version du lot 16 est gardée et arrive à la réunion suivante. Les cas de comparaison de `cpp-coverage-ratchet` et `cpp-comment-ratchet` sont écrits avant leur envoi à DeepSeek.
- **Validations :** fichiers convertis relus contre l'ancien code, types verts. Comparaison avec `22f27cc4` rejouée après la réunion : 2 302 contrôles pour le mithril, 121 pour la guilde, 752 pour l'équipement et 168 pour l'échange, tous identiques. Trois empreintes liées dans `wog-source-transitions.json`.
- **Reste :** le vrai moteur (`source127`) sera rejoué par le contrôle complet. Lots 16 et 20 à réunir.
- **Prochaine action :** réunir le lot 16, rejouer dessus les cas écrits par l'agent 10 A, puis le lot 20, puis lancer le contrôle complet.

### 24 décembre 2026 : P04-v, panneau des armées

- **Delta :** `army-panel` en TypeScript, avec quatre modules servis de plus. Les commentaires retirés sont dans l’ADR 0002.
- **Validations :** 201 contrôles identiques à `0561a1d3`, couverture de 100 %, types et lint des fichiers changés verts. Voir [P04-v](P04-v-2026-12-24.md).
- **Reste :** `recruitment-families`, empreinte de `army-panel` à lier, contrôle complet GitHub.
- **Prochaine action :** convertir `recruitment-families` sur la même branche.

### 24 décembre 2026 : P04-v, écran de recrutement

- **Delta :** `recruitment-families` en TypeScript, avec sept modules servis de plus. Son `setTimeout` et sa suppression ESLint disparaissent.
- **Validations :** 203 contrôles identiques à `0561a1d3`. Couverture de 100 %, types et lint complets verts. Voir [P04-v](P04-v-2026-12-24.md).
- **Reste :** deux empreintes à lier après revue, contrôle complet GitHub, vrai moteur et iPhone. Le nombre de modules couverts attendu est 443 sur cette branche, à recompter à la réunion.
- **Prochaine action :** relire `quality/agent-lot16-20261224` et la réunir, puis lancer le contrôle complet avec `source127`.
- **Complément :** la suite d’actions du recrutement est enrichie, toujours 203 contrôles identiques. L’ordre « sélection retirée, puis erreur » après fermeture est vérifié sur les deux versions.

### Réunion du lot 16, 24 décembre 2026

- **Delta :** `army-panel` et `recruitment-families` viennent de sources TypeScript, avec onze petits modules servis en plus. 467 modules couverts.
- **Validations :** fichiers relus contre l'ancien code. Comparaison avec `22f27cc4` rejouée après la réunion avec les cas des deux agents, tous identiques : 201 et 157 contrôles pour l'armée, 203 et 2 002 pour le recrutement. 2 553 tests Vitest réussis sur 2 553 sur le serveur de test, types verts. Deux empreintes liées.
- **Limite connue :** trois comportements du recrutement ne sont vérifiés par aucun essai volontairement fautif : la mémorisation du défilement, l'appel à `useScreenComponents` et une condition du bouton d'achat.
- **Reste :** le vrai moteur (`source127`), le lot 20 et le lot 22.
- **Prochaine action :** réunir le lot 20, relire la réponse de DeepSeek pour le lot 22, puis lancer le contrôle complet.

### Publication des lots 10 A, 15, 16, 17, 19 et 21, 24 décembre 2026

- **Delta :** preuves de couverture renouvelées et tableau commun mis à jour. Le code est celui de `5642cf24`.
- **Validations :** [contrôle complet vert](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51607929692) avec le vrai moteur et toutes les comparaisons d'écrans.
- **Reste :** publication Pages, comparaison des fichiers servis et vrai démarrage.
- **Prochaine action :** réunir les lots 20, 23 et 24 dans `quality/lot-20-20261224`. Le correctif moteur 0.4.334 de `qualify/flottes-machines-20261224` devra reprendre cette publication avant la sienne.
- **Correction :** la [première publication](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51614292896) a été refusée. `pages.yml` attendait 456 modules couverts au lieu de 467. Le nombre se recalcule à chaque renouvellement des preuves.

### Lot 22, scripts de contrôle du C++, 24 décembre 2026

- **Delta :** `cpp-coverage-ratchet` et `cpp-comment-ratchet` viennent de sources TypeScript écrites par DeepSeek et relues avant et après par Claude. Aucun fichier servi ne change.
- **Validations :** 24 013 et 20 502 comparaisons identiques à `22f27cc4`, couverture de 100 %, 16 tests ciblés verts, types verts.
- **Correction de Claude :** la consigne envoyée à DeepSeek demandait d'annoter directement le résultat de `JSON.parse`, ce que la règle `no-unsafe-assignment` refuse. Les données lues partent maintenant de `unknown` et sont contrôlées. Seule différence voulue : une référence ou un export qui n'est pas un objet est refusé avec un message clair, au lieu d'une erreur interne ou d'un passage silencieux.
- **Contrôle complet :** les lots 10 A, 15 à 17, 19 et 21 passent dans l'[exécution 51607929692](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51607929692), sur `5642cf24`. Ce lot 22 et le lot 20 attendent la publication suivante, sur la branche `quality/lot-20-20261224`.
- **Prochaine action :** lire cette exécution, publier `5642cf24`, puis réunir le lot 20.

### Comparaisons du lot 25, 24 décembre 2026

- **Delta :** cas de comparaison écrits pour `check-ui-components` et `cpp-quality-checks`, avant leur envoi à DeepSeek. Aucun script ne change encore.
- **Validations :** 40 001 et 2 004 contrôles, avec un faux compilateur, des inclusions en boucle et des annotations interdites.
- **En parallèle :** lot 23 (`creature-presentation`, `ui/creature-overview`, `ui/radar-chart`, `henchman-sheet`) et lot 24 (`ui/primitives`, `ui/contracts`, `ui/controls`, `ui/scroll-anchor`, `ui/kingdom-chrome`, `ui/battle-controls`, `town-building-summary`, `mobile-tavern`) sont écrits par deux agents Claude, sur les branches `quality/agent-lot23-20261224` et `quality/agent-lot24-20261224`.
- **Prochaine action :** relire les deux réponses, puis réunir le lot 20.

### Lot 25, 24 décembre 2026

- **Delta :** `check-ui-components` et `cpp-quality-checks` écrits par DeepSeek, `base-game` par Claude. Le premier a reçu une correction de nom (`fs` devient `filesystem`).
- **Validations :** 40 001, 2 004 et 5 502 comparaisons égales avec l’ancien code, types et tests ciblés réussis.
- **Différence voulue :** une liste des données du jeu qui n’est pas un objet avec des fichiers est refusée avec un message clair. Les fichiers sont tous vérifiés avant la première écriture, comme avant.
- **Essai iPhone :** la troisième tentative de l’exécution 51599554151 a échoué au démarrage, avec « FetchEvent.respondWith received an error: TypeError: Load failed ». L’appui perdu n’a pas été atteint. Essai relancé.
- **Prochaine action :** réunir le lot 20, puis les lots 23 et 24.

## Lot 24 réuni et lot 26 préparé, 24 décembre, 17 h

Cas de comparaison écrits avant l’envoi à DeepSeek pour `scripts/audit/creature-preview-focus` (22 001 contrôles) et `scripts/dedupe-local-test-assets` (5 002 contrôles, avec de vrais fichiers et de vrais liens). L’ancien code est égal à lui-même. Les modules `scripts/era-bridge` demandent d’abord leurs types : ils viendront par petites grappes.

### Socle des composants natifs, 24 décembre 2026

- **Delta :** huit modules du lot 24 viennent de sources TypeScript, avec sept petits modules servis en plus. 474 modules couverts, et `pages.yml` attend maintenant ce nombre.
- **Validations :** comparaisons avec `5642cf24` identiques, couverture de 100 %, types et lint verts, quatorze parcours verts dans Chromium et WebKit. Détails et limites dans la [fiche P04-y](P04-y-2026-12-24.md).
- **Reste :** empreintes à lier après revue, `source127`, contrôle complet et iPhone.
- **Fin du lot :** fautes volontaires et suite entière faites, un test ajouté pour la fermeture du menu « Plus ». Quatre lignes restent vérifiées par relecture seulement.
- **Prochaine action :** relire `quality/agent-lot24-20261224`, lier les empreintes, puis lancer `source127`.

Le lot 24 (contrôles communs, taverne, bandeau du royaume) est relu contre l’ancien code et réuni. Ses huit empreintes sont liées. Reste à réunir les lots 20, 23 et 26 avant le contrôle complet.

Le lot 26 est intégré. DeepSeek avait mal recopié la règle qui reconnaît les fichiers du moteur (`vcmiclient.data.<empreinte>`) et modifié les types par des conversions interdites. La comparaison a refusé la réponse. Après correction, 22 001 et 5 002 comparaisons sont identiques à l’ancien code et les deux scripts sont couverts à 100 %.

Lot 27 préparé pour DeepSeek : `scripts/era-bridge/resources`, `def-frame` et `objects/bank-guard-slots`. Les comparaisons (18 015, 19 949 et 25 006) couvrent les réussites et chaque refus. Elles sont égales sur l’ancien code avant l’envoi. Le comparateur lit aussi `scripts/era-bridge/**`.

### 24 décembre 2026 : P04-w, menu du jeu

- **Delta :** `game-menu` en TypeScript strict, découpé en neuf modules. Voir la [fiche P04-w](P04-w-2026-12-24.md).
- **Validations :** 101 séries identiques à `22f27cc4`, 100 % de couverture, types et lint verts.
- **Reste :** `town-building-menu` et `dialog-presentation` sur la même branche, défauts volontaires, contrôle complet GitHub. L’empreinte de `game-menu` est à lier après `source127`.
- **Prochaine action :** convertir `town-building-menu`.

### 24 décembre 2026 : P04-w, construction en ville

- **Delta :** `town-building-menu` en TypeScript strict, découpé en huit modules. Voir la [fiche P04-w](P04-w-2026-12-24.md).
- **Validations :** 501 comparaisons identiques à `22f27cc4`, 100 % de couverture, types et lint verts.
- **Reste :** `dialog-presentation`, défauts volontaires, contrôle complet GitHub. Les empreintes de `game-menu` et de `town-building-menu` sont à lier après `source127`.
- **Prochaine action :** convertir `dialog-presentation`.

### 24 décembre 2026 : P04-w, dialogues natifs

- **Delta :** `dialog-presentation` en TypeScript strict, découpé en sept modules. Voir la [fiche P04-w](P04-w-2026-12-24.md).
- **Validations :** 201 comparaisons identiques à `22f27cc4`, 100 % de couverture, types et lint verts.
- **Reste :** bilan des défauts volontaires, contrôle complet GitHub. Les empreintes des trois modules sont à lier après `source127`.
- **Prochaine action :** relire la branche, puis la réunir.

### 24 décembre 2026 : P04-w, bilan des défauts volontaires

- **Delta :** deux fichiers de test nouveaux et trois tests de dialogue plus stricts. Aucun module servi ne change.
- **Validations :** tests ciblés, types et lint verts. Bilan dans la [fiche P04-w](P04-w-2026-12-24.md).
- **Reste :** contrôle complet GitHub, `source127`, vrais navigateurs et iPhone simulé. Le focus perdu dans la liste d’artefacts est un défaut ancien à corriger à part.
- **Prochaine action :** relire la branche, puis la réunir.

Lot 20 réuni (`game-menu`, `town-building-menu`, `dialog-presentation`, 24 fichiers servis). Les types décrits par deux agents sont accordés sur les modules convertis. Dix-huit comparaisons avec `22f27cc4` rejouées après la fusion, toutes égales, dont les cas qui partagent l’horloge des dialogues.

Lot 27 : `scripts/era-bridge/resources`, `def-frame` et `objects/bank-guard-slots` écrits par DeepSeek (exécution privée 51625629788, coupée par son délai de 12 minutes après les trois réponses réglées), relus et corrigés par Claude : une conversion forcée retirée, une fonction découpée, l’argument facultatif rétabli. 62 970 comparaisons égales, couverture à 100 %, 44 essais Vitest et 10 essais Node réussis. `.gitattributes` demande à GitHub de replier les fichiers écrits par un programme.

### 24 décembre 2026 : moteur 0.4.334, départ avec plusieurs machines de guerre

- **Défaut :** avec l'option WoG « Plusieurs exemplaires de machines de guerre », la partie restait sur « Chargement de l'aventure… » quand la carte n'avait au départ ni ville vendant des machines, ni fabrique. C'était le cas de « Goonks — Trésors de WoG » et de « Dogs Of War ».
- **Cause :** `refill` envoyait un état vide au premier jour. Le moteur refuse un état qui n'est pas un objet et lève une exception.
- **Correction :** `EraWarMachineFleetRuntime.h` n'envoie rien quand il n'y a aucun stock. `stock` donne alors la valeur par défaut. Compilation native, sans Docker.
- **Archive :** seuls `vcmiclient.wasm` et `vcmiclient.js` changent par rapport au 0.4.333.
- **Preuves :** `war-machine-fleet-start-native-e2e.mjs` échoue avec le 0.4.333 et passe avec le 0.4.334 dans Chromium. Il passe aussi dans WebKit. Les deux cartes s'ouvrent aussi avec les 92 options activées. `pnpm test` : 983 réussis, 55 ignorés, aucun échec.
- **Migration :** aucun module TypeScript modifié, les lots en cours gardent leur position.
- **Réunion :** `c8d6ba76` puis `21b14daa` fusionnés, sans changement du moteur.
- **Validations :** [contrôle complet vert](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51616271914) sur `87e5d638`.
- **Reste :** publication Pages et vrai démarrage en ligne.
- **Prochaine action :** vérifier le moteur servi, puis reprendre les lots 20, 23 et 24.

Le moteur 0.4.334, publié sur `e1a2e0a5`, est repris dans la branche des lots 20, 24 et 27. Le comparateur copie aussi les modules nés d’un découpage dans `scripts/era-bridge`.

### 24 décembre 2026 : P04-x, fiche de créature et compagnon

- **Delta :** `creature-presentation`, `ui/creature-overview`, `ui/radar-chart` et `henchman-sheet` en TypeScript, avec dix petits modules servis de plus. Les raisons des commentaires retirés sont dans l’ADR 0002.
- **Validations :** 1 018 contrôles identiques à `22f27cc4`, couverture de 100 %, types et lint verts. Parcours Chromium et WebKit verts, 32 captures sans pixel différent. Voir [P04-x](P04-x-2026-12-24.md).
- **Reste :** défauts volontaires de `creature-presentation`, quatre empreintes à lier, contrôle complet GitHub, vrai moteur et iPhone.
- **Prochaine action :** relire `quality/agent-lot23-20261224`, lier les empreintes, la réunir, puis lancer le contrôle complet avec `source127`.

### 24 décembre 2026 : P04-x, scènes ciblées et défauts volontaires

- **Delta :** 36 suites de comparaison de plus pour la fiche de créature : combat, achat et galerie du fort. Aucun code servi ne change.
- **Validations :** 2 556 tests Vitest réussis sur 2 556, types et lint complets verts. `creature-detail-tabs` et `hero-exchange` restent identiques à `22f27cc4`. 737 défauts volontaires sur 817 détectés pour la fiche.
- **Reste :** 80 défauts volontaires à trier, `compare.mjs` à rejouer avec les nouvelles scènes, quatre empreintes à lier, contrôle complet GitHub, vrai moteur et iPhone.
- **Prochaine action :** réunir `quality/agent-lot23-20261224`, puis lancer le contrôle complet avec `source127`.

### 24 décembre 2026 : lot 23 réuni

- **Delta :** `quality/agent-lot23-20261224` (`a3ff0c0d`) relu ligne à ligne et réuni aux lots 20, 22 et 24 à 27. Les descriptions de types en double sont fusionnées. Les empreintes de `creature-presentation` et `ui/creature-overview` sont liées. Cas de comparaison du lot 29 (`sulfide-source`, `erm-inventory`) écrits avant la conversion.
- **Validations :** types stricts verts. Après la réunion, sept comparaisons avec `22f27cc4` sont identiques : `creature-presentation`, `ui/creature-overview`, `ui/radar-chart`, `henchman-sheet`, `creature-rank-preview`, `creature-detail-tabs` et `dialog-presentation`. Vitest passe 2 592 tests sur 2 592.
- **À expliquer avant de publier :** `hero-exchange` diffère à la série 6. La réunion ne change aucun fichier que cette comparaison charge. L’origine est cherchée à part.
- **Plan :** l’ordre des travaux approuvé par Franky après l’audit est inscrit dans `MIGRATION_TYPESCRIPT.md`, avec Zod pour les données reçues et la fin des valeurs en dur. La réunion précédente, sans le lot 23, passe 2 589 tests Vitest sur 2 589.
- **Reste :** `source127`, qui valide les deux empreintes liées, le contrôle complet GitHub et l’essai sur iPhone simulé. 80 défauts volontaires de la fiche de créature ne sont pas triés.
- **Prochaine action :** lire le contrôle complet, publier s’il est vert, puis envoyer le lot 29.

### 24 décembre 2026 : deux règles du linter demandées par Franky

- **Ternaire à un seul niveau :** `no-nested-ternary` est bloquant dans tous les fichiers TypeScript. Les 50 cas existants sont réécrits dans 27 fichiers. L’ancien JavaScript y passera à sa conversion.
- **Pas de valeur en dur :** `hard-coded-values.mjs` compte, dans les fonctions des sources TypeScript, les nombres autres que 0, 1 et 2 et les adresses web. Un nouveau fichier part de zéro. La référence compte 949 valeurs dans 141 fichiers et ne peut que baisser.
- **Validations :** types stricts verts. Les comparaisons avec `22f27cc4` des modules réécrits, ou des modules qui les emploient, sont identiques. `hosted-lobby-render` n’a pas de comparaison propre : Vitest le vérifie. Vitest passe 2 609 tests sur 2 609.
- **Reste :** remplacer d’abord les numéros d’ordres du moteur par des noms, puis réduire le reste par petits lots.

### 24 décembre 2026 : architecture approuvée par Franky

- **Delta :** `MIGRATION_TYPESCRIPT.md` porte cinq décisions : une seule porte vers le moteur, un type d’état par écran, un seul suivi des ordres en attente, toute l’interface en React et des dossiers par domaine. Aucun code ne change.
- **Mesures de départ :** 7 modules écoutent l’état, 4 envoient des ordres, 73 modules écrivent du HTML en texte avec 151 appels.
- **Reste :** compter les appels à `renderMarkup` dans le contrôle qualité, pour que leur nombre ne puisse que baisser. Commencer par la porte du moteur après la publication en préparation.
- **Prochaine action :** expliquer l’écart de `hero-exchange`, puis lancer le contrôle complet du lot 20.

### Ressources des écrans d’achat, lot 28, 24 décembre 2026

- **Delta :** `ui/purchase-context` vient d’une source TypeScript. Sa déclaration provisoire est supprimée. Nouveau test : `purchase-context-screens.dom.test.mjs`.
- **Validations :** 802 comparaisons identiques à `22f27cc4`, couverture à 100 %, types et règles verts. Voir la [fiche P04-z](P04-z-2026-12-24.md).
- **Reste :** `wog-options`. `troop-deployment` reste en `.mjs` en attendant le choix de Franky.
- **Prochaine action :** convertir `wog-options`, puis lier les empreintes.

### Options WoG, lot 28, 24 décembre 2026

- **Delta :** `wog-options` vient de sources TypeScript, avec quatre petits modules servis en plus. 501 modules couverts attendus.
- **Validations :** 408 comparaisons identiques à `22f27cc4`, couverture à 100 %, types et règles verts. Voir la [fiche P04-z](P04-z-2026-12-24.md).
- **Reste :** parcours Chromium et WebKit et défauts volontaires, en cours sur le serveur de test. `source127` et le vrai moteur ne sont pas rejoués.
- **Prochaine action :** relire la branche, lier les empreintes, puis réunir.

### Constantes nommées, lot 28, 24 décembre 2026

- **Delta :** `ui/purchase-context` et `wog-options-markup` nomment leurs dernières valeurs en dur. Trois tests de plus pour les écrans d’achat.
- **Validations :** 802 et 408 comparaisons identiques, neuf parcours dans deux navigateurs, 64 captures sans écart. Voir la [fiche P04-z](P04-z-2026-12-24.md).
- **Reste :** lier les empreintes, rejouer `source127` et le vrai moteur.
- **Prochaine action :** relire la branche, puis réunir.

### Réunion des lots 28 et 29, 24 décembre 2026

- **Delta :** les options WoG et les ressources des écrans d’achat rejoignent la branche commune. Les empreintes liées et l’inventaire de compatibilité ERA suivent les nouveaux fichiers. Le lot 29 ajoute deux scripts écrits par DeepSeek, `sulfide-source` et `erm-inventory`. La lecture des commandes ERM a son propre fichier, `erm-tokens`. Leurs types ont été corrigés à la relecture, sans nouvel appel payant.
- **Validations du lot 28 :** types stricts verts, Vitest passe 2 616 tests sur 2 616 après la réunion. Les comparaisons de l’agent sont identiques, 802 et 408.
- **Validations du lot 29 :** 12 003 et 20 005 comparaisons identiques à `22f27cc4`, couverture à 100 %, types stricts verts. Vitest complet à rejouer sur GitHub avec ce lot.
- **Règle à suivre :** après un changement de `web/wog-options.mjs`, mettre à jour son empreinte dans `outputs/era-compatibility/inventory.json`. Le test Node `era-compatibility-inventory` la contrôle, mais aucun workflow ne le lance.
- **Empreintes liées :** `town-building-summary`, `henchman-sheet` et `ui/radar-chart` avaient changé sans être liés. Les 1 080 liaisons bonnes de `main` le sont aussi ici. Six autres fichiers ont une liaison périmée, déjà sur `main` et hors de ces lots.
- **Écart de `hero-exchange` :** il vient de l’essai. MUI vérifie le focus toutes les 50 ms avec `setInterval`. Cet essai laissait passer ce contrôle sur la vraie horloge, alors que les essais communs des dialogues l’arrêtent. Selon la charge, l’ancien code donne aussi les deux résultats. L’essai arrête maintenant ce minuteur : 24 passages sur 24 sont identiques sous forte charge, avec huit séries. Il en différait 4 sur 24 avant.
- **Reste :** `source127`, le contrôle complet GitHub, puis l’iPhone simulé, qui attend une machine Mac libre chez GitHub.
- **Prochaine action :** lancer le contrôle complet sur une branche `qualify/`.

### Fuite pendant l’annulation d’un sort, 24 décembre 2026

- **Delta :** un test vérifie que la fuite demandée pendant la visée d’un sort attend l’accord du moteur. La mesure du [contrôle complet](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51642871910) signalait ce cas non testé dans `spell-targeting`, réécrit pour respecter la règle du ternaire à un niveau.
- **Validations :** 51 instructions sur 51 et 47 branches sur 47 dans ce fichier. 360 tests verts parmi ceux du combat, des sorts et du mobile.
- **Reste :** relancer le contrôle complet, puis publier.
- **Prochaine action :** lire le nouveau contrôle de `qualify/lot-20-20261224`.

### Publication des lots 20 et 22 à 29, 24 décembre 2026

- **Delta :** seuls les numéros des preuves de couverture de `pages.yml` et ces fiches changent depuis `4c716c7e`.
- **Validations :** 43 parties vertes dans le [contrôle complet](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51646803744), dont `source127`. Un parcours hors ligne sous WebKit avait échoué au premier passage, car une page ne s’était pas ouverte en 30 secondes. Il est vert au second, sans changement du code, et réussit 113 fois sur 113 en local.
- **Reste :** la publication Pages, les fichiers servis, un vrai démarrage, puis l’essai sur iPhone simulé.
- **Prochaine action :** lire le résultat de `pages.yml` pour ce commit.

### Ordres nommés du moteur, 24 décembre 2026

- **Delta :** `src/browser/engine/` contient la table des numéros et les ordres nommés, rangés par armée, combat, partie, héros et ville. 47 modules TypeScript l’utilisent, ainsi que `mobile.mjs`. Les valeurs en dur de `src` passent de 949 à moins de 860. ESLint refuse un numéro comme premier argument d’un ordre. Seule exception, `troop-deployment.mjs` et son ordre 110, jusqu’à sa conversion.
- **Validations :** 82 tests couvrent les six fichiers à 100 %. L’un d’eux vérifie que chaque numéro est lu par `MobileBridge.cpp`. Dans `mobile.mjs`, remettre les numéros à la place des noms redonne l’ancien fichier à l’octet près. Types stricts verts, 1 080 liaisons bonnes comme sur `main`.
- **Reste :** lire les 34 comparaisons avec `22f27cc4`, lancées sur le serveur de test, puis le contrôle complet GitHub. `hill-fort` garde sa propre fonction native.
- **Prochaine action :** réunir la réception de l’état du jeu dans un seul module.

### Porte du moteur, 24 décembre 2026

- **Delta :** `engine-state` reçoit l’état du jeu, `engine-gate` envoie les ordres et les gestes, `engine-texts` prête la mémoire du moteur pour les textes. Quinze modules TypeScript et `mobile.mjs` passent par eux. ESLint refuse `goonk-state` et les fonctions `_vcmi…` hors du dossier `engine`, avec la seule exception de `troop-deployment.mjs`.
- **Différence volontaire :** l’ordre 95 du combat vertical part avec ses trois zéros finaux, comme tous les autres. Le moteur recevait déjà zéro à la place de ces valeurs absentes. Trois tests décrivent cet appel complet.
- **Validations :** les neuf fichiers du dossier sont couverts à 100 % par 109 tests. Les quatorze modules comparés avec `22f27cc4` sont identiques. Types stricts et règles verts.
- **Reste :** les variables globales `goonk…`, puis Vitest complet et le contrôle GitHub avec cette branche. `scripts/page.mjs` lit encore `goonk-state` pour la page d’ordinateur.
- **Prochaine action :** réunir cette branche après la publication des lots 20 à 29.

### HTML écrit en texte, 24 décembre 2026

- **Delta :** `text-markup` compte les écritures de HTML en texte dans `src` et dans les modules `web` écrits à la main. Le contrôle accompagne ceux du lint et refuse toute hausse. Départ : 165 dans 78 fichiers.
- **Validations :** 32 tests verts, couverture à 100 % du compteur. Un ajout volontaire fait échouer le contrôle dans ces tests.
- **Reste :** convertir les écrans vers React, un écran entier à la fois, à partir de P05.
- **Prochaine action :** essayer Zod sur un seul message du moteur.

### Images du moteur, 24 décembre 2026

- **Delta :** `engine-pictures` lit les images, les cadres et le jeton de fenêtre que le moteur pose sur la page. Douze modules TypeScript et `mobile.mjs` passent par lui. ESLint refuse les autres accès aux vingt variables concernées.
- **Validations :** 2 743 tests Vitest verts. Deux échecs propres au Mac, déjà connus. Module couvert à 100 %. Sur le serveur, 33 modules de la porte du moteur et 9 modules des images sont identiques à `22f27cc4`.
- **Reste :** les comparaisons longues de `hero-equipment` et `hero-exchange`, puis le contrôle complet GitHub. Les autres variables `goonk…` appartiennent à la page et partiront avec le découpage de `mobile.mjs`.
- **Prochaine action :** essayer Zod sur un seul message du moteur.

### Essai iPhone réussi, 24 décembre 2026

- **Delta :** l’essai passe de `safaridriver` à Appium, qui envoie de vrais appuis du système. `safaridriver` relâchait le doigt au point 0,0 et le jeu refusait l’appui. L’essai reconnaît aussi un bouton dont le texte suit une icône et attend Safari pendant la compilation du moteur.
- **Validations :** [exécution verte](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51634422459) sur la version publiée `21b14daa`. Salon, carte, bâtiments, fin du tour, menu, portrait et paysage. Les captures ont été relues.
- **Reste :** ajouter un combat. L’essai dure environ 35 minutes sur le Mac de GitHub.
- **Prochaine action :** lire l’essai qui suivra la prochaine publication.

### Zod sur l’état du combat, 24 décembre 2026

- **Delta :** `battle-schema` décrit l’état du combat et remplace le type écrit à la main. `state-check` signale une valeur inattendue sans arrêter la partie. `zod` 4.6.7 est ajouté et servi par `web/engine/schema-runtime.mjs`, construit par `build:ui`.
- **Validations :** 2 754 tests Vitest verts et deux échecs propres au Mac, déjà connus. 2 011 états réels acceptés. Les champs du schéma sont comparés à ce que le C++ écrit. Mesures dans l’[ADR 0003](../../adr/0003-engine-data-checked-with-zod.md).
- **Tests corrigés :** huit tests envoyaient un état que le moteur n’envoie pas, avec un champ `null`, `undefined` ou une case sans numéro.
- **Preuve des paquets :** `package-manager-proof` admet `zod` comme seul ajout. Le verrou pnpm gagne huit lignes et n’en perd aucune. Ces empreintes restent provisoires jusqu’au contrôle complet du jeu assemblé.
- **Reste :** le vrai moteur et les parcours sur GitHub, avec la prochaine qualification.
- **Prochaine action :** réunir cette branche après la publication de la porte du moteur.

### Suivi commun des ordres en attente, 24 décembre 2026

- **Delta :** `order-wait` suit un ordre jusqu’à son effet dans l’état du jeu, son abandon ou son expiration. `screen-orders` l’utilise pour le recrutement, la ville et la difficulté du salon, le déplacement du héros et la construction. Ces cinq attentes quittent `mobile.mjs`. L’annulation d’un sort l’utilise aussi.
- **Conservé :** les délais de 1,5, 5 et 10 secondes, l’ordre des vérifications et l’envoi de l’état chaque seconde. Le combat automatique garde son suivi, car il renvoie son ordre et accepte une réponse tardive.
- **Validations :** 2 771 tests Vitest verts, 40 001 vérifications identiques à `22f27cc4` pour l’annulation d’un sort. Les deux échecs propres au Mac restent les mêmes.
- **Comparaisons terminées :** `hero-equipment` et `hero-exchange` sont identiques. Les 34 modules de la porte du moteur le sont donc tous.
- **Reste :** les attentes des autres modules, un lot à la fois, puis le contrôle GitHub.
- **Prochaine action :** découper `mobile.mjs` par responsabilité.

### Découpage de `mobile.mjs`, premier lot, 24 décembre 2026

- **Delta :** quatre responsabilités quittent `mobile.mjs`, qui passe de 95 à 91 Ko. `scene-texts` donne le titre, l’aide et le temps restant, `scene-region` donne le cadrage, `map-overview-controls` reçoit les gestes de la mini-carte et `wake-recovery` remet la page en place au retour de veille.
- **Validations :** 360 000 comparaisons identiques avec l’ancien code pour les textes et le cadrage, 2 799 tests Vitest verts, quatre modules couverts à 100 %. Les deux échecs propres au Mac restent les mêmes.
- **Parcours hors ligne :** l’exécution 51646803744 a échoué parce qu’une page n’a pas fini de s’ouvrir en 30 secondes sous WebKit. Le même essai réussit 113 fois sur 113 en local. La partie est relancée sans modifier le test.
- **Reste :** l’aide au combat, la liste de l’armée, le salon, le dessin de la scène et les boutons.
- **Prochaine action :** sortir le choix d’une cible de combat, puis le panneau de combat.

### Découpage de `mobile.mjs`, deuxième lot, 24 décembre 2026

- **Delta :** le panneau de combat et le choix d’une cible quittent `mobile.mjs`, qui passe de 91 à 81 Ko. `battle-shown-unit` décrit la troupe affichée, `battle-instruction` écrit la consigne, `battle-panel` met la page à jour et `battle-target-picker` prépare les cibles. Les trois premiers ne contiennent aucun HTML en texte.
- **Contrat :** le schéma du combat décrit aussi l’attaque, la défense, les dégâts, la vitesse, le commandant et les effets de sort. Un second relevé du moteur 0.4.331 le prouve. Les champs `minDamage`, `maxDamage`, `damage` et `creature`, que le moteur n’envoie jamais, ne sont plus lus.
- **Validations :** 90 000 comparaisons identiques avec l’ancien code, quatre modules couverts à 100 %.
- **Reste :** les boutons du bas, la liste de l’armée, le salon, les gestes et le dessin de la scène.
- **Prochaine action :** corriger les deux échecs du contrôle 51650464725 sur la branche de la porte, puis réunir les branches.

### Correction du contrôle 51650464725, 24 décembre 2026

- **Empreinte :** la preuve native des armées temporaires liait l’ancien `scripts/build-ui.mjs`. Son test suit maintenant la table des changements relus, comme les autres sources de cette preuve. Le fichier de preuve n’est pas modifié.
- **Couverture :** `autosave` reçoit un essai avec un état vide. `hosted-connection` commence à suivre l’état avant sa première attente, sans fonction de remplacement jamais appelée.
- **Validations :** 1 080 liaisons bonnes, 535 tests de preuve verts, 2 754 tests Vitest verts. Tous les modules mesurés sous `web/` sont complets, fonctions comprises.
- **Prochaine action :** relancer le contrôle complet de cette branche et publier les lots 20 et 22 à 29, dont le contrôle 51646803744 est vert.

### Découpage de `mobile.mjs`, troisième lot, 24 décembre 2026

- **Delta :** les boutons du bas de chaque écran deviennent des données : un ordre, un texte, une image et un état. `scene-actions` choisit la liste de l’écran, avec un module pour la ville, un pour le combat et un pour la partie en ligne. Seul `scene-action` transforme un bouton en page. C’est l’unique endroit à remplacer par un composant React. Les choix qui étaient toujours remplacés ensuite ne sont pas repris, par exemple ceux du salon et de la campagne.
- **Validations :** 60 000 comparaisons identiques avec l’ancien code dans vingt écrans et deux langues, 23 tests, cinq modules couverts à 100 %, 2 825 tests Vitest verts. Le tirage au sort des comparaisons précédentes variait trop peu. Celle du panneau de combat est rejouée avec un meilleur tirage, 60 000 cas identiques.
- **Reste :** le salon, la liste de l’armée, les gestes et le dessin de la scène.
- **Prochaine action :** lire le contrôle complet de la porte, puis réunir ce découpage pour la publication suivante.

### Découpage de `mobile.mjs`, quatrième lot, 24 décembre 2026

- **Delta :** `battle-point-choice` décide ce que fait un toucher en combat et rend une réponse nommée : ignoré, refusé, visé, choisi ou ordonné. `scene-gestures` suit les doigts et reconnaît un toucher, un appui long, un glissement et un pincement. `scene-camera` calcule le cadrage, `scene-overview` dessine la scène et la mini-carte, `battle-marks` dessine les repères de combat. `mobile.mjs` passe de 74 à 69 Ko et perd ses imports inutilisés.
- **Minuterie retirée :** un aperçu ouvert par un appui long se ferme maintenant au prochain passage du contrôle existant, donc après 1,7 à 1,95 seconde au lieu de 1,7. Un `setTimeout` de moins.
- **Validations :** 30 000 gestes et 18 000 dessins identiques à l’ancien code, dans six mille situations tirées au sort. 32 tests, cinq modules couverts à 100 %.
- **Reste :** le salon et la campagne, à écrire directement en React, la liste de l’armée et les ordres des boutons.
- **Prochaine action :** lire le contrôle complet de la porte et réunir les quatre découpages pour la publication suivante.

### Découpage de `mobile.mjs`, cinquième lot, 24 décembre 2026

- **Delta :** `button-presses` envoie chaque bouton à une action nommée, à la place d’une suite de 70 conditions. `battle-presses`, `town-presses` et `map-presses` portent ces actions par domaine. `army-sheet` ouvre la liste des armées et attend la confirmation du moteur. `choice-cards` écrit les listes de villes et de héros. Les ordres correspondants ont un nom dans `src/browser/engine/`. La largeur des cartes de ville passe d’un style écrit dans le code à la classe `mobile-card--wide`. `mobile.mjs` passe de 69 à 61 Ko.
- **Validations :** 68 000 actions identiques à l’ancien code, dans douze mille parties tirées au sort et deux langues. 53 tests ajoutés, six modules couverts à 100 %.
- **Essai iPhone de `106c8458` :** l’exécution 51658163283 a échoué, car `safaridriver` a perdu l’appui sur « Start adventure ». L’outil corrigé avec Appium arrive avec la porte du moteur. L’essai de la version publiée est relancé avec lui (51661617521).
- **Contrôle de la porte (51655524529) :** 42 parties vertes sur 43. « part 3 classic » a échoué sur un message de l’ordinateur adverse, « Unable to complete chain … he cannot do this », quand il abandonne un trajet impossible. Le moteur est identique à celui en ligne. Partie relancée sans changer le test.
- **Reste :** `controls`, `update`, l’état de lancement et le montage dans `mobile.mjs`. Le salon et la campagne s’écriront directement en React.
- **Prochaine action :** lancer le contrôle complet de cette branche, puis publier la porte et le découpage.

### Découpage de `mobile.mjs`, sixième lot, 24 décembre 2026

- **Delta :** `scene-labels` nomme le bouton de recentrage, la vue d’ensemble et le zoom de la ville. `new-building` met en valeur le bâtiment qui vient d’être construit jusqu’à l’appui du joueur. `release-styles` charge les feuilles tardives de la même version. `mobile.mjs` passe de 61 à 60 Ko.
- **Validations :** 20 000 états tirés au sort identiques à l’ancien code dans les deux langues. 21 tests ajoutés, trois modules couverts à 100 %.
- **Gardé pour React :** l’état de lancement, le salon, le menu d’accueil et la liste des campagnes. Un essai de sortie de l’état de lancement a changé le style du titre et du texte. Il a été retiré avant l’enregistrement.
- **Contrôle complet du découpage :** l’exécution 51662791758 sur `a13314ab` est rouge dans « suites ». `tests/native-battle.test.mjs` cherchait cinq lignes de code dans le texte de `mobile.mjs`, déplacées par le découpage. Ces lectures sont retirées. Les comportements sont testés sur les modules : ordres bloqués pendant l’annulation d’un sort, case choisie, commandant affiché.
- **Prochaine action :** relancer le contrôle complet avec les lots 1 à 6, réunis avec la porte publiée.


### Publication des lots 20 et 22 à 29, 24 décembre 2026

- **Delta :** seuls les numéros des preuves de couverture de `pages.yml` et ces fiches changent depuis `4c716c7e`.
- **Validations :** 43 parties vertes dans le [contrôle complet](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51646803744), dont `source127`. Un parcours hors ligne sous WebKit avait échoué au premier passage, car une page ne s’était pas ouverte en 30 secondes. Il est vert au second, sans changement du code, et réussit 113 fois sur 113 en local.
- **Reste :** la publication Pages, les fichiers servis, un vrai démarrage, puis l’essai sur iPhone simulé.
- **Prochaine action :** lire le résultat de `pages.yml` pour ce commit.

### Publication de la porte du moteur, 24 décembre 2026

- **Delta :** seuls les numéros des preuves de couverture de `pages.yml` et ces fiches changent depuis `78ec96cb`.
- **Validations :** 43 parties vertes dans le [contrôle complet](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51655524529). « part 3 classic » avait échoué au premier passage sur un message de l’ordinateur adverse, qui abandonnait un trajet impossible. Elle est verte au second, sans changement du code.
- **Essai iPhone :** l’exécution 51661617521 n’a pas démarré, faute de machine Mac libre chez GitHub. Elle est relancée. Cette publication apporte l’outil d’essai corrigé.
- **Reste :** la publication Pages, les fichiers servis et un vrai démarrage.
- **Prochaine action :** lire le résultat de `pages.yml` pour ce commit, puis réunir le découpage de `mobile.mjs`.

### Code visible dans les pull requests, 24 décembre 2026

- **Demande de Franky :** voir les lignes de code modifiées sur GitHub.
- **Cause :** `.gitattributes` marquait 388 fichiers `.mjs` comme générés. GitHub les repliait. Les lots partaient aussi directement sur `main`, sans pull request.
- **Delta :** seuls les données, les preuves JSON et le verrou pnpm restent repliés. Les `.mjs` s’affichent comme les sources TypeScript.
- **Règle :** chaque lot passe par une pull request vers `main`, assez petite pour que GitHub affiche tous ses fichiers. Elle est fusionnée après le contrôle complet.


### Première pull request du découpage, 24 décembre 2026

- **Delta :** ordres en attente, textes, panneau de combat et boutons des écrans, réunis avec la version publiée. `.gitattributes` ne replie plus le code.
- **Validations :** celles des lots 1 à 3, décrites plus haut. Le contrôle complet porte sur la seconde pull request, qui contient aussi celle-ci.
- **Reste :** la seconde pull request, avec les gestes, la caméra, les boutons et les armées.
- **Prochaine action :** lire le contrôle complet, puis fusionner les deux pull requests ensemble.

### Deux pull requests pour le découpage, 24 décembre 2026

- **Première :** `lot/ordres-et-ecrans` vers `main`, avec les ordres en attente, les textes et le panneau de combat.
- **Seconde :** `qualify/decoupage-mobile-20261224` vers la première, avec les gestes, la caméra, les boutons et les armées. Le contrôle complet porte sur elle.
- **Limite mesurée :** GitHub déplie environ 5 000 lignes par pull request. Rester sous 4 000 lignes modifiées.

### Publication du découpage de `mobile.mjs`, 24 décembre 2026

- **Delta :** preuve de couverture épinglée sur 51666924929 (`5e1792de`, 556 modules couverts). Aucun autre changement de code.
- **Porte unique, `dc3252de` :** publication 51664489577 verte, 333 fichiers servis identiques, vrai démarrage vérifié.
- **iPhone simulé :** exécution 51661617521 réussie avec de vrais appuis, sur la version en ligne à 22 h : nouvelle partie, ville, fin de tour et menus.
- **Échec rare :** dans 51662791758, « town army transfer » sous WebKit a attendu 120 secondes le bouton « Towns » après « Start adventure ». Le même parcours est rejoué en boucle : 480 parties réussies sur 480 sous macOS. La cause n’est pas trouvée.
- **Prochaine action :** vérifier Pages après la fusion, puis écrire la liste des campagnes en React.

## Règles d’écriture dans le linter, 24 décembre, 23 h 40

Delta : le linter vérifie les textes affichés, les accolades, les `import type`, les types de retour et les noms. Le détail est dans `AGENTS.md`. Les pull requests ont une taille visée et une catégorie.

Validations : 44 cas sur les règles, couverture complète des trois modules. La référence de départ compte 7 558 écarts dans les sources TypeScript existantes, dont 2 531 accolades, 2 186 textes et 1 819 types de retour. Aucun code du jeu ne change.

Reste à faire : baisser cette référence par petites pull requests, un domaine à la fois.

## Moteur 0.4.335, gel au démarrage d’une partie, 24 décembre, 23 h 50

Constat : une partie sur environ 313 restait figée après « Start adventure » sous WebKit. La page ne répondait plus.

Cause, lue dans les piles de la page figée : l’écran de choix lit les cartes dans un autre fil, qui demande chaque lecture au fil principal. Emscripten 4.0.23 réveille ce fil après avoir libéré le verrou. S’il repart entre les deux, la mémoire du verrou est déjà réutilisée et le fil principal attend sans fin. [Emscripten l’a corrigé](https://github.com/emscripten-core/emscripten/pull/26582) après cette version.

Delta : `scripts/wasm-native/emscripten-proxy-signal.patch` reprend cette correction, deux lignes inversées à deux endroits. `setup.sh` l’applique et `build-engine.sh` refuse de compiler sans elle. Aucune source du jeu ne change. Entre deux compilations identiques, avec et sans la correction, 26 octets diffèrent.

Validations : un programme réduit à cet échange se bloque 24 fois sur 36 sans la correction et 0 fois sur 36 avec elle. Les démarrages réels en boucle sont notés plus bas.

Reste à faire : contrôle complet, puis essai iPhone. Trois essais iPhone ont échoué au même moment du jeu, et cette correction peut les expliquer.

### Résultat des essais, 25 décembre, 0 h 20

- Contrôle complet [51680822354](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51680822354) : 43 parties vertes sur `f358f2c5`.
- Démarrages réels en boucle sous WebKit avec ce moteur : 631 réussis, aucun gel. L’ancien moteur gelait environ une fois sur 313. Ce résultat est encourageant. Il ne prouve pas encore à lui seul que le gel a disparu, car l’ancien moteur aurait eu environ 13 % de chances de faire aussi bien.
- Reste à faire : vérifier la publication, puis relancer plusieurs fois l’essai iPhone.

## Liste des campagnes en React, 24 décembre, 23 h 55

- **Delta :** premier écran écrit en React TypeScript, avec composants, conteneur, page, fournisseur et lecture de l’état par `useSyncExternalStore`. Son HTML écrit en texte est retiré de `mobile.mjs`. L’état de cet écran a son schéma Zod.
- **Règles d’écriture :** les textes sont dans `src/i18n/fr.json` et `en.json`, lus par `useTranslation`. Une clé inconnue est refusée par TypeScript.
- **Outillage :** `tsconfig.ui.json`, tests `src/**/*.test.tsx`, stories, inventaire et couverture des fichiers `.ts` et `.tsx`, ESLint typé. 573 modules couverts.
- **Validations :** 72 captures sur 72 identiques au pixel sous Chromium et WebKit, en français et en anglais, dans six tailles, avec zéro, deux et trente campagnes. Mêmes dimensions et styles calculés. Le parcours `campaign-catalogue-layout-e2e.mjs` passe sous les deux navigateurs.
- **Contrôle des composants avant commit :** il demandait la bibliothèque commune à tout fichier `.tsx`. Il accepte maintenant trois cas sans balise HTML ni import MUI direct ou hors du jeu publié : une page ou un conteneur qui assemble nos composants, un fournisseur de contexte, et un fichier de test. Un bouton écrit à la main reste refusé. Les nouvelles constantes de ce script suivent la règle de nommage.
- **Barre du bas :** elle n’est plus rendue sur cet écran, au lieu d’être masquée par CSS.
- **Seul écart voulu :** la liste a le rôle `group`, nécessaire pour que son nom soit annoncé.
- **Reste :** contrôle complet, pull request, puis attente de lancement, menu d’accueil et salon.
- **Prochaine action :** ouvrir la pull request, puis lancer le contrôle complet après la publication du moteur.

### Corrections après le contrôle 51683137224, 25 décembre, 0 h 40

- **En-tête resté à l’écran :** quand la liste s’ouvrait juste après l’écran des cartes ou des sauvegardes, l’ancien en-tête restait sous le nouveau. La mise en page l’avait déplacé, et React ne le retirait plus. `renderScreen` libère maintenant l’écran précédent, comme `renderMarkup`. Un test échoue sans la correction. Mes 72 captures partaient d’un écran neuf et ne voyaient pas ce défaut.
- **Couverture :** le réglage de Vitest est dans `tests/quality/vitest-settings.mjs`, mesuré par un test ordinaire. `vitest.config.mjs` ne fait que le réexporter. Une branche de `check-ui-components` manquait de test.
- **Combat rejoué dans une partie hébergée :** le parcours a signalé une fois un ordre envoyé trop tôt au moteur. À vérifier au prochain contrôle.

## Suite des règles d’écriture, 25 décembre, 1 h

- **Delta :** cinq règles demandées par Franky en relisant la pull request 9 : lignes vides, `function` pour les fonctions nommées, aucune fonction dans la valeur d’un objet, noms d’au moins quatre lettres, types dans un `.types.ts` à côté du composant. Elles sont décrites dans `AGENTS.md`.
- **Fonctionnement :** `code-structure.mts` compte les écarts de chaque fichier de `src/` et les lignes vides des tests de `tests/quality/`. La référence ne peut que baisser. Un nouveau fichier doit être sans écart.
- **Aucun changement dans le jeu.**
- **Validations :** tests des règles et 100 % de couverture sur les quatre modules touchés.
- **Reste à faire :** appliquer ces règles à la pull request 9, y ajouter React Testing Library, puis ajouter les lignes vides partout dans `src/` par correction automatique.
- **TypeScript partout, 25 décembre, 1 h 30 :** Franky demande de bannir les `.mjs`. Ces outils et leurs tests sont maintenant en TypeScript strict, sans `any` ni conversion de type, et vérifiés par `tsconfig.quality.json`. `handwritten-javascript.mts` refuse tout nouveau fichier JavaScript écrit à la main et compte les anciens par dossier. Les règles d’écriture et de structure valent aussi pour les `.mts` de `tests/quality/`.
- **Contrôle complet [51695524516](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51695524516), 25 décembre :** une branche de `blank-lines.mts` n’était couverte sur GitHub que par hasard. Un test direct la couvre.

## Corrections de la liste des campagnes, 25 décembre, 1 h

Franky a relu la pull request 9. Ses remarques sont appliquées et deviennent des règles.

- `src/browser/screen-services.mts` est supprimé. Le contexte React fournit l’état du jeu et l’envoi des ordres. `useLanguage` lit la langue courante.
- Les types de chaque composant sont dans son fichier `.types.ts`, qui ne contient que des types.
- Les tests utilisent `render()` de React Testing Library. `tests/quality/screen-fixture.mjs` est supprimé. ESLint refuse un montage maison, `src/main.tsx` et `react-dom/client` dans un test de composant.
- `react-entry.dom.test.mts` vérifie à part l’entrée `src/main.tsx` et le retrait de l’écran précédent.
- Le nettoyage est appelé dans `react-testing-setup.mts` seulement, car Vitest n’expose pas `afterEach` globalement ici. La règle `no-manual-cleanup` reste active partout ailleurs.

Validations locales : 72 captures sur 72 identiques sous Chromium et WebKit, types, 983 tests Node réussis. Vitest : 3 052 réussis et les deux échecs déjà connus sur ce Mac, avant l’ajout de deux tests, puis 189 tests liés réussis avec eux.

Prochaine action : contrôle complet des règles et de la pull request 9, puis fusion dans cet ordre. Le menu d’accueil attend cette fusion.

Deuxième relecture, 25 décembre, 1 h 30 : la story de `CampaignList` utilise les types `Meta` et `StoryObj` de Storybook. Elle nomme les propriétés qu’elle lit au lieu de recevoir `args` entier, et ESLint le vérifie. Les cinq nouveaux fichiers de tests et de réglages, ainsi que `src/ui/themed.mts`, sont en TypeScript. Validations locales : types, 3 060 tests Vitest réussis et les deux échecs déjà connus sur ce Mac, 14 stories, 983 tests Node. Les captures sont à refaire dans le contrôle complet.

La règle des stories est écrite dans `AGENTS.md`.

Le contrôle des types construit maintenant l’interface avant de lire les tests : sur une machine neuve, `web/ui/mui-runtime.mjs` n’existait pas encore et le contrôle échouait.

## Lignes vides dans l’ancien TypeScript, 25 décembre

La correction automatique de la règle ajoute seulement des lignes vides. Aucun fichier `.mjs` produit ne change. Le nombre d’écarts de référence baisse d’autant.

- outils, moteur et modules de A à D : 152 fichiers.

- modules de E à L : 87 fichiers.

- modules de M à Z : 119 fichiers.

Mise à jour, 25 décembre, 1 h 40 : la branche reprend les outils du linter en TypeScript et la deuxième correction de la pull request 9.

## Publication des pull requests 9 à 13, 25 décembre

Le [contrôle complet 51699476576](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51699476576) est vert sur `4d0dc033`. La publication change seulement les preuves de couverture de `pages.yml`, ce suivi et le tableau.

Défaut connu, présent avant ce lot : une sauvegarde automatique peut être refusée pendant un combat rapide et afficher un message d’erreur sans effet sur la partie. Correction prévue dans le prochain moteur.

Reste à faire : vérifier Pages, les fichiers servis, un vrai démarrage et l’essai iPhone. Prochaine action : pull request du menu d’accueil en React.

## Menu d’accueil et attente de lancement en React, 25 décembre, 0 h 30

- **Delta :** le menu d’accueil, le choix du multijoueur, l’écran d’ouverture et le message d’attente ou d’échec quittent `web/mobile.mjs`. Ils sont dans `src/components/home`, `src/containers/home` et `src/pages/HomePage`, montés par `src/browser/home-screen.mts`. Leurs textes sont dans `src/i18n`, et 16 textes inutiles quittent le dictionnaire.
- **Services par écran :** la langue et l’envoi des ordres sont communs. Chaque page reçoit l’état typé de son écran. `useSource` remplace `useGameState`.
- **Double appui :** tous les choix qui ouvrent une partie sont bloqués dès le premier appui, avant que la page puisse recevoir le second. Le refus d’un second ordre dans `web/mobile.mjs` ne pouvait donc plus servir et il est retiré. Un test double-clique et vérifie qu’un seul ordre part.
- **Ordres nommés :** `gameOrders.openCampaigns` et `onlineOrders.open`.
- **Parcours :** les boutons du menu n’ont plus de numéro d’ordre dans la page. Les parcours navigateur les cherchent par leur nom, en français ou en anglais.
- **Rendu :** 144 captures sur 144 identiques au pixel, avec le même élément sélectionné (Chromium et WebKit, deux langues, six tailles, six états).
- **Reste à faire :** contrôle complet avec l’écran « Reprendre la partie », puis le salon de départ.
- **Anciens parcours manuels à réécrire ou à supprimer :** `wog-options-slow-repro.mjs`, `army-bulk-native-e2e.mjs`, `boot-screen-native-e2e.mjs`, `consecutive-upgrades-native-e2e.mjs`, `creature-close-native-e2e.mjs`, `hero-paths-withdrawal-compatibility-e2e.mjs`, `hero-paths-withdrawal-new-game-e2e.mjs`, `menu-launch-native-e2e.mjs`, `mobile-upgrade-native-e2e.mjs`, `resident-hero-native-e2e.mjs`, `rotation-targets-native-e2e.mjs`, `tum-earned-xp-upgrade-e2e.mjs`, `tum-nine-town-stabilization-e2e.mjs`, `tum-objects-e2e.mjs`. Aucun contrôle GitHub ne les lance. Ils cherchent encore l’ancien bouton du menu et s’arrêteront dès l’accueil si on les relance à la main.
- **Validations locales, 25 décembre, 2 h :** 3 080 tests Vitest réussis et les deux échecs déjà connus sur ce Mac, 22 stories, 983 tests Node, types et linter. Dans le vrai jeu, sous Chromium et WebKit : ouvrir les parties enregistrées, revenir au menu, ouvrir une nouvelle aventure et arriver sur la carte, sans erreur.
- **Règles de structure :** les ordres ajoutés sont des fonctions nommées, et le test modifié de la page porte les lignes vides demandées.
- **Multijoueur pendant une ouverture :** le bouton « Multijoueur » et son retour restent utilisables, comme avant. Le parcours `menu-launch-e2e` avait relevé cet écart avant la fusion. Seuls les choix qui envoient un ordre au moteur attendent.

## Écran « Reprendre la partie » en React, 25 décembre, 3 h

- **Delta :** l’écran des sauvegardes quitte `web/mobile.mjs` et les modules du salon. Il est dans `src/components/setup`, `src/containers/saves` et `src/pages/SavedGamesPage`, monté par `src/browser/saved-games.mts`. `web/mobile.mjs` perd encore 6 Ko.
- **État vérifié :** `saved-games-schema.mts` décrit l’état avec Zod. `savedGamesView.ts` calcule ce que l’écran montre, sans React, et se teste seul.
- **Choix d’une sauvegarde :** l’écran reste bloqué jusqu’à la confirmation du moteur. Une demande sans réponse est oubliée à la réouverture.
- **Composants réutilisables :** en-tête, panneau, carte de choix, liste avec recherche, pied de page, fenêtre du jeu et question. Le salon de départ s’en servira.
- **Rendu :** 127 captures sur 144 identiques au pixel. Douze montrent « Patiente… », qui restait en anglais dans la version française. Cinq captures WebKit ont une différence de 2 niveaux de couleur au plus dans un dégradé, invisible à l’œil et variable d’une capture à l’autre.
- **Code mort retiré :** les branches « charger » des modules du salon et deux réécritures de titre qui ne servaient plus.
- **Vrai jeu :** sous Chromium et WebKit, ouvrir la liste vide, jouer, retrouver la sauvegarde, la choisir, la charger puis la supprimer. Aucune erreur.
- **Validations locales :** Vitest complet, 46 stories, 983 tests Node, types et linter. Les parcours `lobby-picker-layout`, `setup-header-layout` et `menu-launch` passent dans les deux navigateurs.
- **Reste à faire :** contrôle complet commun avec le menu d’accueil, puis le salon de départ.
- **Tests plus stables :** les tests des fenêtres attendent leur fermeture complète, animation comprise. Le test des noms de sauvegarde vérifie la balise et `translate="no"`, sans dépendre des classes MUI.
- **Contrôle complet 51709273122 :** un seul échec, le parcours « classic » qui reprenait une partie par l’ancienne liste native. `saved-game-actions.mts` reprend la partie comme un joueur. Les scénarios `bounty-combat` et `fr` repassent en local.
- **Essai iPhone 51706881298 :** le pilote Appium fermait la session après 60 s sans commande, juste après le deuxième jour. Délai porté à 600 s (`newCommandTimeout`).
- **Contrôle complet 51713367209 :** vert sur `ac124d29`. Une seule relance, le générateur de cartes aléatoires du serveur natif, resté bloqué une fois sans lien avec ces écrans. Sa cause reste à trouver.
- **Publication :** pull requests 14 et 15 ensemble. Les preuves de couverture de `pages.yml` viennent de ce contrôle. Reste à vérifier : Pages, fichiers servis, vrai démarrage et essai iPhone.

## Règles du salon de départ (25 décembre)

Première étape du salon en React. Aucun changement à l’écran.

- **État reçu :** `engine/lobby-schema.mts` décrit ce que le moteur envoie au salon.
- **Règles pures :** filtres des cartes (`scenario-matching.mts`), choix par joueur (`lobby-player-choices.mts`), brouillon de carte aléatoire (`random-map-draft.mts`), commandes bloquées (`lobby-locks.mts`).
- **Vue :** `src/utils/lobbyView.ts` calcule ce que l’écran affichera. Les textes des 92 options WoG sont dans `src/i18n/wog-rules.fr.json` et `wog-rules.en.json`.
- **Déjà utilisé :** le panneau de filtres actuel partage les règles de `scenario-matching.mts`. La demande de carte aléatoire donne aussi la raison de son échec.
- **Reste à faire :** composants du salon, puis montage de l’écran et retrait de l’ancien code.
- **Noms :** quatre lettres au moins, comme le linter le demande.

## Composants du salon de départ (25 décembre)

Deuxième étape du salon en React, en plusieurs pull requests. Rien n’est encore monté à l’écran, sauf la carte de choix déjà utilisée par « Reprendre la partie ».

- **Réglages :** choix unique (`RadioSetting`), compteur (`CounterSetting`) et fenêtre de choix (`PickerDialog`), chacun avec ses types, ses stories et ses tests. `SetupSetting` porte le titre et l’attente communs.
- **Châteaux :** `TownChoiceContainer` montre la carte et ouvre `TownPicker`. Le nom et l’image changent ensemble, une fois l’image décodée (`picture-library.mts`). Une seule liste s’ouvre, la dernière demandée.
- **Choix de la carte :** `ScenarioChoiceContainer` montre la carte, `ScenarioPickerContainer` la recherche et les cinq filtres. Recherche et filtres restent en place d’une ouverture à l’autre, comme avant. L’aperçu vient de `scenario-preview-source.mts`, demandé seulement quand la carte est montrée. `SearchField`, `SelectSetting` et `SetupDisclosure` sont communs.
- **Joueurs, difficulté, règles WoG et carte aléatoire :** quatre conteneurs. Une règle en cours d’envoi bloque les autres et garde le focus sur son titre. Le titre « Options WoG » reste identique en anglais, comme avant.

## Écran complet du salon de départ (25 décembre)

Dernière étape du salon en React : l’écran est monté et l’ancien code retiré.

- **Montage :** `lobby-setup.mts` suit l’état du moteur et ouvre `LobbyPage`. `LobbyContainer` assemble les réglages, les joueurs, les règles WoG et la carte aléatoire. Neuf modules en texte HTML disparaissent.
- **Aperçus :** `ScenarioPreviewProvider` donne la source des aperçus par le contexte React. Le module n’est plus chargé deux fois.
- **Bouton « Commencer » du salon en ligne :** gardé tel quel. Seuls les écrans React gèrent leur propre attente.
- **Rendu :** 291 captures sur 384 identiques au pixel. Les autres montrent « Patiente… » en français, qui restait en anglais, le nom de joueur complet des données d’essai, et l’ombre de la croix, maintenant la même dans les deux fenêtres de choix.
- **Défilement :** deux déplacements trouvés par les parcours et corrigés. Une fenêtre rouverte pendant sa fermeture repart du haut (`useOpeningCount`). Le message du bas garde sa ligne quand il change, ce qui évitait à WebKit de décaler la liste de 20 pixels.
- **Parcours de la CI :** `lobby-setup-actions.mts` choisit la carte, règle WoG et départ comme un joueur. Cinq parcours l’utilisent à la place des anciennes listes natives.
- **Storybook plus stable :** la recherche des dépendances échouait sur `storybook/test`, importé depuis `src`. Vite les préparait alors pendant les essais et rechargeait la page. `dedupe`, dans `.storybook/main.mjs`, règle ce cas, vérifié avec un cache vide. L’ancien outil `rule-recompose.mjs`, qui ne sert plus en CI, garde l’empreinte d’avant.
- **Validations locales :** Vitest complet, 64 stories, 983 tests Node, types et linter. Dans le vrai jeu, sous Chromium et WebKit : reprise de session, construction en ville, seconde aventure avec carte aléatoire, deux joueurs sur un appareil et salon en ligne. Le parcours classique WoG et le témoin des Hommes de main passent aussi.
- **Reste à faire :** contrôle complet des pull requests 16 à 21, publication, puis essai iPhone.

## Requêtes de test écrites directement, 25 décembre, 5 h 45

- **Delta :** douze tests nommaient une fonction qui ne faisait que renvoyer `within(…)`. La requête est maintenant écrite là où elle est lue.
- **Règle :** `goonk/directQueries` refuse cette forme dans les fichiers de test. Une fonction qui cherche un élément précis reste permise.
- **Reste :** deux fichiers communs du menu du jeu, `game-menu-pages-fixtures.mjs` et `game-menu-player-fixtures.mjs`. Ils partent avec ce menu en React.
- **Prochaine action :** contrôle complet avec le salon, puis publication commune.

## Contrôle complet du salon, 25 décembre, 5 h 50

- **Résultat du [contrôle 51722838842](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51722838842) :** deux échecs, tous deux dans les essais.
- **Mesure de couverture :** la correction Storybook est passée dans `.storybook/main.mjs`, déjà noté plus haut.
- **Parcours `bounded-concealment` :** il cherchait les listes cachées de l’ancien salon, supprimées avec le passage à React. Il vérifie maintenant qu’aucune liste cachée n’existe, puis que la difficulté, le château et le nombre de joueurs choisis s’affichent. Réussi dans Chromium et WebKit, en français et en anglais.

## Publication du salon de départ, 25 décembre, 6 h 35

- **Contrôle complet :** [51727521015](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51727521015), 41 parties réussies sur `4f026e95`. Aucune comparaison d’images ne change.
- **Contenu :** pull requests 16 à 22. Le salon en HTML est supprimé.
- **Écart avec la version contrôlée :** seulement les numéros de preuve de `pages.yml`, le point d’entrée et cette fiche.
- **Essai iPhone de la publication précédente :** réussi au deuxième essai. Au premier, l’appui n’avait sans doute pas atteint la page.
- **Suite :** moteur 0.4.336 (pull request 23), puis menu du jeu et guildes en React.

## Mise en forme de `mobile.mjs`, 25 décembre, 7 h

- **Demande de Franky :** ce fichier était illisible dans une pull request. Il avait 44 lignes de plus de 200 caractères.
- **Delta :** Prettier met le fichier en forme. `update` et `frame` sont découpées en douze fonctions nommées, dans le même ordre d’appels. Les 27 noms d’une ou deux lettres sont remplacés par des noms parlants.
- **Comportement :** inchangé. Aucun texte, aucune commande et aucun style ne change.
- **Reste :** la fonction `mount` tient encore tout l’écran. Elle se réduit à chaque écran passé en React.
- **Test trop lent :** un test des options WoG affichait 74 réglages pour en vérifier un seul. Il dépassait 20 secondes sur une machine GitHub lente. Les sept choix sont maintenant vérifiés directement dans `wogRuleChoices.test.ts`.

## Moteur 0.4.336, cartes aléatoires et sauvegarde automatique, 25 décembre, 5 h 50

**Générateur de cartes aléatoires bloqué**

- **Constat :** un contrôle est resté bloqué plus de neuf minutes pendant la création de cartes aléatoires. Chez un joueur, la création d’une carte pouvait donc ne jamais finir.
- **Reproduction :** serveur natif, modèle `4SM0g`, un blocage en 16 070 cartes. Les piles montrent un seul fil actif, qui attend dans `CMapGenerator::fillZones`. Tous les autres sont au repos.
- **Cause :** une étape qui échoue avec une autre erreur que `rmgException` annule tout le groupe de tâches. Les étapes suivantes ne démarrent plus, et la boucle attend sans fin qu’elles se terminent.
- **Correction :** la boucle s’arrête quand le groupe est annulé. L’erreur devient une `rmgException`, et le générateur recommence la carte avec un autre tirage, comme pour un château impossible à placer. L’étape en cause est écrite dans le journal du moteur.
- **Preuve :** une erreur provoquée exprès dans une étape bloque l’ancien générateur dès la deuxième carte. Le nouveau recommence le tirage 26 fois et crée ses 20 cartes. Sans erreur provoquée, il a créé plus de 32 000 cartes `4SM0g` sans blocage.
- **Reste :** l’étape qui échoue dans le cas réel n’est pas encore connue. Le journal du moteur la nommera.

**Sauvegarde automatique pendant un combat rapide**

- **Constat :** le jeu demandait parfois une sauvegarde pendant qu’un combat rapide se jouait. Le serveur la refusait avec un message d’erreur.
- **Correction :** `CPlayerInterface::quickCombatOngoing` dit si un combat rapide est en cours. La sauvegarde automatique attend alors la fin du combat.
- **Limite :** il reste un court instant entre l’arrivée du héros et le début du combat.

**Outillage :** `random-map-towns-e2e.mjs` s’arrête après cinq minutes par série et dit combien de cartes ont été créées.

## Composants communs avant les guildes (25 décembre)

Aucun changement à l’écran.

- **`SelectField` :** la liste de choix de `SelectSetting` devient un composant à part. Un écran peut l’utiliser sans titre de réglage.
- **`GamePicture` :** une image décorative du jeu. Elle disparaît de la page si son fichier manque.
- **Reste à faire :** les utiliser dans la guilde des mages.

## Guilde des mages en React (25 décembre)

L’écran entier est en React TypeScript et MUI. L’ancien module en texte HTML est supprimé.

- **Montage :** `mage-guild.mts` suit l’état du moteur et ouvre `MageGuildPage`. Le niveau, le sort et la vue choisis restent en place quand une autre fenêtre passe devant. `web/mobile.mjs` ne change pas.
- **État vérifié :** `engine/mage-guild-schema.mts` décrit ce que le moteur envoie, avec Zod.
- **Affichage :** `mageGuildView.ts` calcule les niveaux et les sorts à montrer, sans React. `RailHeader` porte le titre et la croix. `NativeSurface` reçoit le vrai canvas du jeu pour la vue classique.
- **Rendu :** 288 captures par passage. Les écarts possibles viennent de WebKit : il garde parfois l’état de survol sur le bouton que l’essai vient de toucher. Seul ce bouton change alors, et son style survolé est le même dans les deux versions.
- **Défaut corrigé :** après un appui sur « Vue classique » ou « Vue mobile », le bouton garde le focus. Avant, le focus se perdait.
- **Tests :** `mage-guild.dom.test.mts` remplace l’ancien fichier et garde ses titres. `within(…)` est écrit là où la requête est lue.
- **Parcours :** `native-viewport` est réécrit sans script dans la page. `hero-growth` passe sous Chromium dans le vrai jeu. Sous WebKit, il s’arrête sur ce Mac dans le salon, avec l’ancienne version aussi : la liste des cartes n’arrive pas.
- **Anciens parcours manuels à réécrire ou à supprimer :** `mage-guild-rail-e2e.mjs`, `phone-shared-chrome-e2e.mjs` et `mobile-content-review-e2e.mjs`. Aucun contrôle GitHub ne les lance. Les deux premiers échouaient déjà avant ce lot. Ils cherchent encore les anciens boutons.
- **Reste à faire :** la guilde des voleurs, faite dans le lot suivant.

## Calculs de la guilde des voleurs (25 décembre)

Ce lot prépare l’écran React de la guilde des voleurs. L’ancien écran reste en place et son affichage ne change pas.

- **État décrit :** `engine/thieves-guild-schema.mts` donne la forme de ce que le moteur envoie. `record` s’ajoute aux outils Zod partagés.
- **Calculs :** `thievesGuildView.ts` prépare les royaumes, les classements et le profil. `kingdomComparison.ts` prépare la comparaison et le radar. Ces deux fichiers n’utilisent pas React.
- **Textes :** les mots de l’écran sont dans `fr.json` et `en.json`.
- **Preuves :** sept tests, et 100 % des quatre mesures sur les deux fichiers de calcul.
- **Reste à faire :** l’écran lui-même, dans le lot suivant.

## Guilde des voleurs en React (25 décembre)

L’écran entier est en React TypeScript et MUI. L’ancien texte HTML est supprimé avec `thieves-guild-markup.mts`.

- **Montage :** `thieves-guild-view.mts` a maintenant son propre panneau et ouvre `ThievesGuildPage`. `town-services.mts` garde la forge en HTML et appelle la guilde. `web/mobile.mjs` ne change pas.
- **Ordres :** la croix envoie toujours l’ordre 1, comme avant. Celle de la forge envoie toujours l’ordre 0.
- **Mémoire :** l’onglet, le royaume et la comparaison choisis restent en place après une mise à jour ou une fermeture. Une mise à jour identique ne redessine rien.
- **Rendu :** 384 captures sur 384 identiques au pixel, dans deux navigateurs, deux langues et six tailles. La matrice officielle donne aussi 192 images identiques sur 192 pour les deux guildes, sans anomalie.
- **Défaut corrigé :** le nom lu par un lecteur d’écran pour une créature ne contient plus les accolades du moteur, par exemple « Centaure {royal} ».
- **Vrai jeu :** `guild-intelligence` et `mobile-services` passent sous Chromium et WebKit.
- **Parcours manuel à réécrire ou à supprimer :** `guild-chrome-fit-e2e.mjs`. Il échouait déjà avant ce lot et aucun contrôle GitHub ne le lance.
- **Reste à faire :** la forge, encore en texte HTML, et l’essai sur iPhone simulé après publication.

## Forge en React (25 décembre)

L’écran entier est en React TypeScript et MUI. L’ancien texte HTML de `town-services.mts` est supprimé.

- **Montage :** `blacksmith.mts` a son propre panneau et ouvre `BlacksmithPage`. `town-services.mts` choisit entre la forge et la guilde des voleurs. `web/mobile.mjs` ne change pas.
- **État décrit :** `engine/blacksmith-schema.mts` donne la forme de ce que le moteur envoie. `blacksmithView.ts` prépare les textes, sans React.
- **Dessin :** `native-area.mts` recopie une partie de l’image du jeu dans un canvas. Il servira aussi à la taverne et au fort de la colline.
- **Défauts corrigés, en français :** le bouton disait « Buy Baliste » et dit maintenant « Acheter Baliste ». Le prix était écrit « 2,500 » et s’écrit maintenant « 2 500 ». Le texte lu pour l’image de l’or est « Or ».
- **Rendu :** 312 captures dans deux navigateurs, deux langues et six tailles. Les 156 captures anglaises sont identiques au pixel. Les 156 françaises ne changent que par ces deux textes : elles sont identiques à l’ancienne forge où seuls ces textes ont été corrigés.
- **Fiche du héros :** `war-machine-stats.mts` reste, car elle est encore en texte HTML.
- **Tests :** `town-services.dom.test.mts` remplace deux anciens fichiers et garde leurs titres. Les deux essais sur la fiche du héros sont dans `hero-war-machines.dom.test.mts`.
- **Changement visuel à déclarer :** la forge, pour ces deux textes en français.

## Taverne en React (25 décembre)

L’écran entier est en React TypeScript et MUI. `tavern-markup.mts` et `tavern-actions.mts` sont supprimés.

- **Montage :** `mobile-tavern.mts` garde son panneau et ouvre `TavernPage`. `web/mobile.mjs` ne change pas.
- **État décrit :** `engine/tavern-schema.mts` donne la forme de ce que le moteur envoie. `tavernView.ts` prépare les textes, sans React.
- **Portraits :** `tavern-portraits.mts` dessine toujours dans les canvas à la densité de l’écran. Il partage la recopie de l’image du jeu avec la forge.
- **En-tête :** `RailHeader` accepte maintenant une classe et un contenu entre le titre et la croix, ici le prix.
- **Rendu :** 288 captures dans deux navigateurs, deux langues et six tailles, toutes identiques au pixel.
- **Défaut corrigé :** quand l’état changeait pendant la lecture de la rumeur, le focus du clavier quittait le bouton. Il y reste maintenant.
- **Parcours :** `tavern-actions.mts` cherche les boutons par rôle et par nom. Douze parcours l’utilisent à la place des attributs internes.
- **Déjà rouge avant ce lot :** `tavern-touch-layout-e2e` à 568 × 320, car un bouton demande de faire défiler, et `modal-inventory-e2e`. Aucun des deux n’est dans le contrôle publié.
- **Pièces partagées, pour le fort de la colline :** `resource-prices.mts` prépare les prix en ressources, aussi pour les écrans encore en texte HTML. `ResourcePrices` les affiche et `PanelHeader` montre le titre et la croix d’un panneau.

## Fort de la colline en React (25 décembre)

L’écran entier est en React TypeScript et MUI. `hill-fort-markup.mts` est supprimé.

- **Montage :** `hill-fort.mts` garde son panneau et ouvre `HillFortPage`. `hill-fort-bridge.mts` et `web/mobile.mjs` ne changent pas.
- **Choix du joueur :** `hill-fort-choice.mts` calcule la sélection, la confirmation et la réponse du moteur, sans React ni page.
- **État décrit :** `engine/hill-fort-schema.mts` donne la forme de ce que le moteur envoie. `hillFortView.ts` prépare les textes.
- **Défaut corrigé, présent dans la version publiée :** le fort ne s’ouvrait jamais si l’armée contenait une troupe déjà au maximum, par exemple des paysans. Le moteur n’envoie pas de prix pour elle et l’ancien code refusait alors tout le devis. Vérifié dans le vrai jeu : l’ancienne version répète « Invalid hill fort quote » et n’affiche rien, la nouvelle affiche « Évolution maximale ».
- **Devis illisible :** il est signalé et le dernier devis correct reste affiché, au lieu d’une erreur à chaque image.
- **Rendu :** 336 captures dans deux navigateurs, deux langues et six tailles, identiques au pixel. Sous WebKit, le fond du dernier bouton touché varie d’un passage à l’autre, dans l’ancienne version aussi : chaque capture concernée est identique sur un autre passage.
- **Vrai jeu :** `hill-fort-native-e2e` passe sous Chromium en anglais et sous WebKit en français. Il cherche les contrôles par rôle et par nom.

- **Contrôle complet, premier essai :** le parcours du recrutement envoyait des sorts sans leur position. Le moteur l’envoie toujours, donc la vérification les refusait. Les données de deux parcours sont complétées. Le moteur 0.4.336 est publié avec ce lot, car la correction du test trop lent s’y trouve.

## Publication du moteur 0.4.336, de `mobile.mjs` et des guildes, 25 décembre

- **Contenu :** pull requests 23 à 27, réunies sur `lot/ecrans-reunis`.
- **Preuve :** [contrôle complet](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51740920313) sur `a37b1ebf`.
- **Ensuite :** contrôler Pages, les fichiers servis, un vrai démarrage et le contrôle C++. Publier après le menu du jeu, pull requests 28 à 31, puis les lignes vides des tests, 32 à 36.

## Composants du menu du jeu (25 décembre)

Première étape du menu du jeu en React. Rien de nouveau n’est encore monté à l’écran.

- **Composants :** sept petits composants dans `src/components/menu`, avec leurs types, leurs stories et leurs tests : bouton, retour, réglage à cocher, liste, code de triche, tailles et conseils de stockage.
- **Titre commun :** `DialogHeader` porte le titre et la croix. Les fenêtres de choix du salon l’utilisent déjà.
- **Fenêtre commune :** `GameDialog` peut garder les gestes pour elle, avec `isolated`. Le jeu dessous ne les reçoit plus.
- **Codes de triche :** un lecteur d’écran entend maintenant pourquoi un code est bloqué. Avant, la raison était seulement affichée.
- **Validations locales :** Vitest complet, 88 stories, 983 tests Node, types et linter.
- **Reste à faire :** état et règles du menu, puis montage de l’écran.

## État et écran React du menu du jeu (25 décembre)

Deuxième étape du menu du jeu en React. L’écran est écrit et testé, mais l’ancien menu reste celui du jeu.

- **État vérifié :** `engine/game-menu-schema.mts` décrit ce que le menu lit. Un état inattendu garde le dernier état connu.
- **Règles :** `game-menu-screen.mts` réunit l’état, les demandes et la navigation. Le son, le stockage, les réglages et les parties en ligne ont chacun leur module. Les ordres envoyés au moteur sont les mêmes.
- **Écran :** treize conteneurs dans `src/containers/menu`, assemblés par `GameMenuPage`. Les textes sont dans `fr.json` et `en.json`.
- **Provisoire :** `cheat-codes.mts` et `map-settings.mts` gardent leurs anciens textes, encore lus par l’ancien menu.
- **Validations locales :** Vitest complet, 100 % de couverture, 88 stories, 983 tests Node, types et linter.
- **Reste à faire :** monter l’écran et retirer l’ancien code.

## Menu du jeu en React (25 décembre)

Dernière étape : le menu ouvert pendant une partie passe en entier en React TypeScript et MUI. Huit modules en texte HTML disparaissent.

- **Montage :** `game-menu.mts` crée le bouton ☰ et suit le moteur. `game-menu-screen.mts` ouvre `GameMenuPage`. Les ordres envoyés au moteur sont les mêmes.
- **Focus :** il revient au bouton ☰ ou à la commande qui a ouvert le menu. Si une commande disparaît sous le focus, il passe au titre.
- **Fin du toucher :** le menu s’ouvre au lever du doigt, et le clic que le téléphone envoie ensuite tombe sur une commande du menu. `menu-press.mts` l’arrête pendant 0,9 seconde, comme avant. La première version React l’avait oublié : la matrice d’écrans l’a montré, et un test le couvre.
- **Rendu :** 296 images sur 296 identiques au pixel dans la matrice d’écrans, et 684 sur 688 dans les captures du menu. Les quatre autres ont une ombre qui varie de 2 niveaux sur 255 au plus, invisible.
- **Fermeture :** le menu s’efface en 225 ms, comme les autres fenêtres React.
- **Validations locales :** Vitest complet, stories sous les deux navigateurs, 983 tests Node, types et linter. Dans le vrai jeu, sous Chromium et WebKit : menu et focus, son et codes, réglages gardés après rechargement, seconde aventure, campagne, sorts, partie en ligne créée, rejointe et reprise.
- **Parcours des langues :** `language-matrix-e2e` s’arrête sur les titres de campagne en anglais de ses données d’essai, avant ce lot aussi. Sans ce cas, le menu passe dans les deux langues.
- **Défaut ancien, à traiter à part :** si la guilde des voleurs s’ouvre sous le menu, elle garde le focus du clavier. Le menu reste au-dessus et se ferme au doigt. C’était déjà le cas avant ce lot.
- **Reste à faire :** les pages des parties en ligne (`hosted-*.mts`) restent un écran à part, encore en HTML, affiché dans le menu. Plusieurs parcours manuels, que la CI ne lance pas, cherchent encore les anciens attributs du menu : `storage-e2e`, `autocombat-views-native-e2e`, `battle-loss-settings-e2e`, `mobile-settings-icons-e2e`, `modal-inventory-e2e`, `rotation-targets-e2e` et `goonk-max-projectiles-native-e2e`.

- **Réunion du menu et des guildes :** `MenuSelect` utilise maintenant la liste commune `SelectField`.

## Lignes vides des anciens tests, 25 décembre

- **Partie 1 :** 94 fichiers, de `advanced-classes-details.test.mjs` à `game-storage.dom.test.mjs`. Seules des lignes vides sont ajoutées.
- **Partie 2 :** 94 fichiers, de `generic-cumulative-303.test.mjs` à `mobile-autosave-cancel-selection.dom.test.mjs`. Seules des lignes vides sont ajoutées.
- **Partie 3 :** 94 fichiers, de `mobile-autosave-delete-success.dom.test.mjs` à `qualification-workflow.test.mjs`. Seules des lignes vides sont ajoutées.
- **Partie 4 :** 94 fichiers, de `quality-cli-fixtures.test.mjs` à `src-ui-runtime-detached-slider.dom.test.mjs`. Seules des lignes vides sont ajoutées.
- **Partie 5 :** 91 fichiers, de `src-ui-runtime-dialog-slots.dom.test.mjs` à `writing-rules.test.mjs`. Seules des lignes vides sont ajoutées.

## Composants du marché (25 décembre)

Première étape du marché en React. Rien de nouveau n’est encore monté à l’écran.

- **Composants :** le choix d’une ressource, le total, le nombre de lots et le formulaire de prêt, dans `src/components/market`, avec leurs types, leurs stories et leurs tests.
- **Noms des ressources :** le nom lu par un lecteur d’écran contient maintenant la quantité affichée. La quantité exacte reste dans l’infobulle.
- **En-tête commun :** `RailHeader` accepte une classe et une commande supplémentaire.
- **Reste à faire :** l’état, les règles et le montage de l’écran.

## Marché et banque de prêts en React (25 décembre)

Dernière étape : le marché, l’échange de ressources et la banque de prêts passent en entier en React TypeScript et MUI. Quatre modules en texte HTML disparaissent : `market-view`, `market-loan-bank`, `market-labels` et `market-total`.

- **Montage :** `marketplace.mts` suit le moteur et ouvre `MarketPage`. `market-actions.mts` porte les choix et l’échange en attente. `market-exchange.mts` ne contient plus que les règles. Les ordres envoyés au moteur sont les mêmes.
- **État vérifié :** `engine/market-schema.mts` décrit ce que l’écran lit. Un état inattendu garde le dernier marché connu.
- **« Sans réponse » corrigé :** l’attente commençait après l’envoi de l’ordre. Une réponse reçue pendant l’envoi était ensuite remplacée par « Impossible de confirmer ». L’attente commence maintenant avant l’envoi, et un test le couvre.
- **Fond sombre corrigé :** au retour de la banque, le fond de la fenêtre restait affiché sur le marché.
- **Rendu :** 508 images comparées, sous Chromium et WebKit, dans six tailles et deux langues. La seule différence voulue est ce retour de la banque (28 images). 14 autres images viennent de trois captures instables : survol après un toucher, champ ramené à l’écran, liste ouverte pendant un défilement forcé, toutes sous WebKit. L’ancienne version comparée à elle-même varie sur les trois mêmes captures.
- **Validations locales :** Vitest, 100 % de couverture des fichiers du marché, stories sous les deux navigateurs, 983 tests Node, types et linter. Dans le vrai jeu sous Chromium : échange, prêt et remboursement.
- **WebKit dans le vrai jeu, non prouvé ici :** sur ce Mac, `town-purchases-native-e2e` s’arrête dans la liste des scénarios, avant le marché. L’ancienne version s’y arrête aussi. La CI doit le confirmer.
- **Parcours déjà en échec avant ce lot :** `phone-shared-chrome-e2e` et `purchase-resources-e2e` s’arrêtent à la guilde des mages, et `modal-inventory-e2e` expire. Les données du marché de `phone-shared-chrome-e2e` restent à compléter.
- **Limite connue :** si le moteur refuse un échange sans le dire, ou répond après quatre secondes, l’écran affiche encore « Impossible de confirmer ».

## Délai maximal des stories, 25 décembre

- **Cause :** la première publication des guildes s’est arrêtée sur une story de `ChoicePicker`. Sous WebKit chargé, la fenêtre a mis plus d’une seconde à apparaître.
- **Correction :** les stories attendent jusqu’à dix secondes, et continuent dès que l’élément est visible.
- **Preuve :** un élément affiché après 2,5 secondes échoue sans ce réglage et passe avec, sous Chromium et WebKit.

## Publication du menu du jeu et des lignes vides, 25 décembre

- **Contenu :** pull requests 28 à 36.
- **Preuve :** [contrôle complet](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51744152522) sur `61eaf0c2`, réussi du premier coup.
- **Ensuite :** contrôler Pages, les fichiers servis et un vrai démarrage, puis lancer l’essai iPhone.

## Documents de reprise, 25 décembre

- **Contenu :** le tableau « État courant » décrit de nouveau le chantier réel. Le guide de coordination explique comment passer un lot par des pull requests.
- **Code :** aucun changement.

## Recrues de la semaine en React, 25 décembre

- **Delta :** l'écran « Recrues de la semaine » est en React TypeScript. L'état lu est vérifié par `weekly-recruits-schema`. `mobile.mjs` garde la même interface. Les styles de l'ancien sélecteur sont retirés.
- **Validations :** 336 images comparées à l'ancien écran sous Chromium et WebKit, 330 identiques. Une image diffère de 2 niveaux de couleur au plus. Les cinq autres ne diffèrent que par la position de défilement au moment de la capture, dans un sens comme dans l'autre ; les dimensions du tableau sont égales.
- **Reste :** le bouton du calendrier sera converti avec la barre du haut.

## Réunion de la forge, de la taverne et du fort, 25 décembre

- **Relecture :** code, schémas comparés au C++ et parcours relus en entier. Les achats de la forge ne retirent l’or qu’une fois.
- **Rangement :** le type `Wording` est dans `gameText.types.ts`, car les trois écrans l’utilisent.
- **À simplifier plus tard :** `ScreenHeader`, `DialogHeader`, `PanelHeader` et `RailHeader` se ressemblent. Les réunir demande de comparer les écrans qui les utilisent.

## Réunion du marché avec les écrans de ville, 25 décembre

- **Relecture :** code, schéma comparé au C++, stories et parcours. Une valeur calculée mais jamais lue est retirée.
- **En-tête commun :** `RailHeader` réunit les options de la forge et du marché.

## Salle de recrutement en React, 25 décembre

La salle de recrutement d’une ville, son détail et le recrutement groupé sont en React TypeScript et MUI. Cinq modules en texte HTML disparaissent : `recruitment-families`, `recruitment-hall-detail`, `recruitment-hall-forms`, `recruitment-hall-layout` et `recruitment-hall-markup`.

- **Partage :** `recruitment-hall.mts` suit le moteur et ouvre `RecruitmentHallPage`. `recruitment-hall-choice.mts` porte la forme choisie, `recruitment-hall-purchase.mts` l’achat en attente. `recruitment-batch.mts` ouvre `RecruitmentBatchPage` et `recruitment-batch-answer.mts` attend le stock du moteur.
- **État vérifié :** `engine/recruitment-hall-schema.mts` décrit ce que l’écran lit. Un état inattendu garde la dernière salle connue.
- **Ordres :** 79 gestes rejoués sur l’ancien et le nouvel écran, en deux langues, au doigt et à la souris, sous Chromium et WebKit. Les 31 ordres de chaque série sont les mêmes, avec les mêmes arguments et dans le même ordre.
- **Rendu :** 456 images par version, dans six tailles et deux langues. 413 sont identiques. 24 viennent du bouton « Tout recruter » hors du tour, 17 d’un portrait resté à une ancienne taille dans l’ancienne version, une d’un pixel isolé et une d’une capture arrivée après la fin de l’attente.
- **Fondu d’ouverture :** la salle et la fiche d’une créature sont maintenant deux panneaux. `panel-swap.mts` coupe le fondu quand l’un remplace l’autre, comme avant.
- **Différences voulues :** le portrait d’une créature est redessiné quand sa ligne change de hauteur ; l’ancien pouvait rester étiré ou réduit. Hors du tour du joueur, « Tout recruter » est grisé dès l’ouverture, et non à la mise à jour suivante. Un changement de langue traduit aussi le recrutement groupé déjà ouvert.
- **Reste à faire :** la fiche d’une créature et l’achat dans une habitation gardent leur ancien écran. `purchase-context` reste partagé avec eux.
- **Parcours hors CI à adapter :** `adibou-hall`, `goonk-hd-portraits`, `eighth-portal-cases`, `goonk-third-native`, `mobile-review139-native`, `mobile-upgrade-native`, `recruitment-batch-native`, `recruitment-scroll-native`, `tum-earned-xp-upgrade` et `tum-nine-town-stabilization` cherchent encore d’anciens attributs ou envoient un état incomplet.

## Livre de sorts en React, 25 décembre

- **Règles du livre :** `spellbook-session` porte le sort choisi, les filtres et l’envoi des ordres. `spell-memory` retient le dernier sort payé par héros. `spell-reuse` retrouve ce sort par type, école et page. L’état reçu est vérifié par `spellbook-schema`.
- **Écran :** le livre est en entier en React TypeScript et MUI, en combat, en aventure et en lecture seule. `spellbook-markup` et `spellbook-model` disparaissent. `mobile.mjs` garde la même interface.
- **Ordres :** l’ancien et le nouveau livre ont reçu les mêmes 1 840 actions tirées au hasard, sous Chromium et WebKit, avec des réponses tardives, des doubles appuis et des changements de langue. Les ordres envoyés sont identiques.
- **Rendu :** 480 images comparées dans six tailles et deux langues. Seules des captures instables sous WebKit diffèrent, et l’ancien livre comparé à lui-même diffère sur les mêmes états.
- **Améliorations voulues :** le focus reste sur le sort ou le filtre choisi, et la liste des écoles suit la langue tout de suite.
- **Défauts anciens gardés :** certains noms de sorts restent en anglais. `spellbook-menu-e2e` échoue déjà sous WebKit sur ce Mac.

## Progression en React, 25 décembre

- **Règles du choix :** `progression-session` porte la famille, le choix en attente et l’envoi des ordres 98, 99 et 100. L’état reçu est vérifié par `progression-schema`, comparé au C++.
- **Écran :** la tour, la boutique de bannières et la carrière du commandant sont en entier en React TypeScript et MUI. `progression-page` disparaît. `advanced-classes-details` rend des textes et non plus du HTML pour la carrière.
- **Ordres :** l’ancien et le nouvel écran ont reçu les mêmes actions tirées au hasard, sous Chromium et WebKit, avec des réponses tardives, des refus, des doubles appuis et des changements de langue. Les ordres envoyés sont identiques.
- **Rendu :** 13 états comparés dans six tailles et deux langues. Chromium est identique au pixel près. Sous WebKit, seuls changent le survol du dernier bouton touché et une ouverture de panneau encore en cours.
- **Amélioration voulue :** un changement de langue garde le focus et la position de lecture.
- **Vrai jeu :** sous Chromium, la tour s’ouvre, laisse partir sans payer, puis prend 3 000 or et 3 gemmes. La boutique prend 2 000 or. La carrière du commandant et WebKit restent à essayer dans le vrai jeu.
- **Parcours à réparer :** `goonk-progression-native-e2e` s’arrête avant la tour, sur l’ancien bouton du héros. La CI ne le lance pas.

## Contrôle des cinq écrans de ville réunis, 25 décembre

- **Pull requests :** 39 à 45, à lire dans cet ordre : forge, taverne, prix communs, fort de la colline, composants du marché, marché, recrues.
- **Images :** 192 images de la matrice comparées sous Chromium. La forge change en français, comme voulu : « Buy Chariot » devient « Acheter Chariot » et « 1,000 » devient « 1 000 ». La suite `gameplay` est donc déclarée. Le marché diffère parfois par sa position de défilement ; l'ancienne version varie autant d'un essai à l'autre.
- **Reste :** contrôle complet sur GitHub, puis publication.

## Page de gestion du stockage en React, 25 décembre

- **Delta :** `storage.html` affiche `StoragePage`. La mesure, la confirmation et la suppression sont dans `storage-cleanup.mts`, sans élément de page. Les textes sont dans `fr.json` et `en.json`. `storageGuide` et `storageHelp`, deux textes HTML, sont supprimés.
- **Tests :** `storage-page.dom.test.mts` remplace deux anciens tests JavaScript. Il ajoute l'avancement, le refus d'un autre onglet et le second essai. `react-entry` ouvre aussi les recrues de la semaine et cette page.
- **Images :** 64 comparaisons avec l'ancienne page, Chromium et WebKit, français et anglais, quatre tailles. Aucun pixel ne change.
- **Prochaine action :** réunir ce lot avec le recrutement et le livre de sorts, puis lancer un contrôle complet.

## Publication des écrans de la ville, 25 décembre

- **Delta :** PR 37 à 46, forge, taverne, fort de la colline, marché, recrues et page de stockage en React.
- **Validation :** [contrôle complet vert](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51757046462) sur `149fb948`. Seuls le tableau de suivi, cette fiche et les preuves de couverture changent ensuite.
- **Publication précédente :** `66f712a5` en ligne, 371 fichiers identiques et vrai démarrage réussi.
- **Prochaine action :** vérifier Pages, puis publier la reprise de partie, la campagne et le résultat de combat.

## Anciens fichiers de test retirés, 25 décembre

- **Delta :** 85 anciens fichiers de `work/browser-tests` sont supprimés : parcours d'interface qui ne passent plus et scripts de comparaison à usage unique. Aucun contrôle GitHub ne les lance et aucun fichier conservé ne les nomme.
- **Conservés :** les 60 parcours d'interface qui passent encore, les parcours du moteur et de WoG, et leurs fichiers communs. Certains parcours retirés demandaient un navigateur ouvert à la main : ils n'ont pas été relancés dans ce mode.
- **Gardés comme preuves :** 28 scripts de comparaison restent, car `g2-proofs.json` les cite.
- **Repris :** huit autres parcours figuraient dans la première liste. Les lots du recrutement et du livre de sorts les ont adaptés, ils sont conservés.
- **À adapter :** `setup-choice-fields-e2e` et `mobile-upgrade-e2e` sont gardés mais échouent. Le premier compte quatre revenus alors que l'écran n'en montre que trois après le choix. Le second attend l'ordre 95 sans ses zéros finaux.
- **Limite :** le `README.md` cite encore des parcours retirés dans l'historique des versions. Git les conserve.
- **Prochaine action :** contrôle complet, puis fusion.

## Fenêtre « Reprise de ta partie » en React, 25 décembre

- **Delta :** `recovery-dialog.mts` garde la fenêtre native et `SessionRecoveryPage` affiche son contenu. `recoveryMessage` choisit le texte de chaque étape. `updateScreen` affiche l'étape avant d'ouvrir la fenêtre, comme avant.
- **Tests :** les essais existants de la reprise passent sans modification. De nouveaux essais couvrent le composant, ses messages et l'ordre d'affichage.
- **Images :** 96 comparaisons avec l'ancienne fenêtre, Chromium et WebKit, aucune différence.
- **Prochaine action :** réunir ce lot avec le recrutement et le livre de sorts.

## Préparation d'une campagne en React, 25 décembre

- **Delta :** scénario, bonus, difficulté, introduction et chargement passent dans `CampaignSetupPage`. `campaign-setup-markup` est supprimé. `campaign-pictures` dessine la carte, les bonus et la vidéo. `campaign-setup-actions` envoie les ordres. Les données du moteur sont vérifiées avec Zod.
- **Tests :** 24 essais nouveaux ou adaptés. Le parcours `campaign-setup-e2e` passe avec Chromium et WebKit.
- **Images :** 264 comparaisons, 240 identiques. Les 24 autres montrent le bouton après le lancement : il prend l'aspect normal d'un bouton arrêté, au lieu de garder le reflet du doigt.
- **Prochaine action :** réunir ce lot avec le recrutement et le livre de sorts.

## Résultat d'un combat en React, 25 décembre

- **Delta :** victoire ou défaite, texte, portraits et pertes des deux camps passent dans `BattleResultPage`. Les données du moteur sont vérifiées avec Zod. `TitleHeader` sert aussi à la fenêtre de reprise.
- **Tests :** 9 essais nouveaux ou adaptés, et quatre histoires Storybook. Un essai couvre aussi un écran sans zone d’actions.
- **Images :** 120 comparaisons avec l'ancien écran, toutes identiques, avec Chromium et WebKit.
- **Prochaine action :** contrôle complet de la reprise, de la campagne et du combat, avec le recrutement s’il est prêt.

## Publication de la reprise, de la campagne et du combat, 25 décembre

- **Delta :** PR 47 à 49, fenêtre de reprise, préparation d'une campagne et résultat d'un combat en React.
- **Validation :** [contrôle complet vert](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51764184499) sur `ec6329b0`. Seuls le tableau de suivi, cette fiche et les preuves de couverture changent ensuite.
- **Prochaine action :** vérifier Pages, puis qualifier la connexion en ligne, le mithril, le livre de sorts, la progression et le recrutement.

## Connexion au jeu en ligne en React, 25 décembre

- **Delta :** la saisie du nom, l'attente et le message du serveur passent dans `OnlineLoginPage`. Les données du moteur sont vérifiées avec Zod. La garde du clavier ne change pas.
- **Tests :** 6 essais nouveaux ou adaptés, deux histoires Storybook.
- **Images :** 120 comparaisons avec l'ancien écran, toutes identiques, avec Chromium et WebKit.
- **Prochaine action :** réunir ce lot avec le recrutement et le livre de sorts.

## Panneau du mithril en React, 25 décembre

- **Delta :** tarifs, sites améliorables, terrains de siège et achat passent dans `MithrilPage`. `mithrilView` prépare les textes et `mithril-offers` est supprimé. Les données du moteur sont vérifiées avec Zod.
- **Tests :** 17 essais nouveaux ou adaptés, cinq histoires Storybook.
- **Images :** 168 comparaisons avec l'ancien panneau, toutes identiques, avec Chromium et WebKit.
- **Reste :** le parcours manuel `wog-mithril-enhancements-native-e2e` choisit encore le terrain par l'ancien champ masqué. L'adapter avant de le relancer.
- **Prochaine action :** réunir ce lot avec la connexion, le recrutement et le livre de sorts.

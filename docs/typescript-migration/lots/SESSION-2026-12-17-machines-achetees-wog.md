# Niveaux achetés des machines de guerre

## Suivi de la publication

Le run Pages `50137710928` du Compagnon a été annulé sur demande pour libérer la file. Le run `50144170297` porte le Compagnon et les niveaux achetés. La forge atteignait 98,57 % de couverture des branches. Il manquait le message français de niveau insuffisant. Les trois motifs de blocage en français sont désormais vérifiés. Les six tests de la forge passent et les 70 branches du module sont couvertes. Le correctif porte uniquement sur les tests. La publication du commit corrigé reste à confirmer dans GitHub Actions.

Le run `50146045101` a validé le contrôle qualité. Le test du jeu packagé a échoué sur des empreintes périmées après les trois ajouts WoG. Les rapports natifs historiques, leurs résultats et leurs empreintes sont conservés. Le vérificateur de ces rapports distingue les liaisons historiques des versions revues des fichiers partagés, avec une liste de couples SHA-256 exacte établie à partir des commits du dépôt. Une empreinte inconnue reste bloquante. L’inventaire courant a été régénéré depuis le TUM fourni. Les rapports historiques ne certifient pas une nouvelle campagne sur le moteur 945.

La suite Node du jeu packagé passe localement avec 993 tests réussis et 40 ignorés. Le test d’intégrité rejette une empreinte étrangère à la transition. Le contrôle qualité complet local a aussi passé avec 1 508 tests réussis et 252 fichiers à 100 % de couverture.

Le run `50150428001` a détecté trois dérogations ESLint devenues inutiles dans les tests des compagnons et des sites Mithril. Le fichier des suppressions a été réduit de ces trois entrées. Le lint complet et le contrôle de format passent en local. Chromium a aussi rejoué les scénarios du Compagnon, l’achat des trois machines et le témoin sans l’option sur l’archive 0.4.317.

Lot gameplay WoG 54, partie classique. Les positions des lots TypeScript sont conservées.

Le niveau de la Baliste, de la Tente de premiers secours et du Chariot de munitions s’achète dans le bâtiment qui fournit la machine équipée. Trois améliorations par ville et par jour. Le niveau du héros plafonne le niveau acheté. La fenêtre indique le niveau et le coût. Le serveur vérifie la ville, le propriétaire et l’instance d’artefact avant de dépenser l’or. Les données persistent dans l’état ERA, avec un niveau initial de 1. Le catalogue et la requête d’achat sont versionnés en 945.

Le moteur raccorde points de vie, dégâts et ralentissement de la baliste, soins et retour de créatures dans une troupe survivante, et récupération plafonnée de mana du chariot. L’IA peut améliorer gratuitement les machines à la ville.

Les 1 506 tests Vitest, la sérialisation des options, dont les versions 944 et 945, les deux exécutables de règles C++ et le lint passent. La couverture des règles d’achat est de 96,30 % des lignes et celle des compétences de 100 %. La compilation WebAssembly incrémentale en natif a réussi sous le garde mémoire. Chromium a vérifié trois achats par ville pour chacune des trois machines, le coût de chaque niveau, la forge classique et les points de vie de base obtenus au niveau 4 en combat. Le paquet est `outputs/vcmi-wasm-goonk-0.4.317-wog-war-machine-upgrades-engine.tar.gz`, SHA-256 `8ee615488b3eff5f64d1dbc90478a575c0574f52db1c23129ab5dbf4a364e7ac`. Le site a été généré puis vérifié dans un dossier isolé. Le vérificateur a comparé 11 281 fichiers natifs octet par octet. La tente a également été vérifiée en portrait. Le lot précédent est déjà sur origin/main. Les modifications locales des prototypes et du workflow Pages sont indépendantes.

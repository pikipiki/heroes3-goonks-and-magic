# Démontage du calendrier dans la colonne de recrutement

Lot G4 isolé sur le cumul qualifié `f45adbe3`. Le rendu partagé crée le calendrier uniquement avec un nombre entier positif. Lorsque le rail présente sa croix, qu’il perd le contexte d’achat ou que sa barre disparaît, le propriétaire libère d’abord le rendu MUI puis détache le nœud. Les valeurs natives, le propriétaire de la croix, les styles et les commandes restent ceux du cumul. L’instance du calendrier se conserve lors des rafraîchissements valides.

La qualification doit mesurer les deux fichiers JS à 100 % et vérifier le hook ainsi que le cliquet de lint. Playwright compare la colonne avec calendrier et celle avec la croix sur deux navigateurs et deux formats paysage, en français et en anglais. Le reste de l’inventaire et les captures déjà qualifiées restent réutilisables sous leurs empreintes.

Le dernier témoin source127 couvre les styles et le module d’achat. Le module du rail reste hors de l’inventaire historique direct. Le workflow rejoue uniquement le témoin natif déjà établi et revalide l’empreinte modifiée du module d’achat après avoir comparé ses résultats. Enregistrer le reçu après réussite. Aucune déclaration de changement visuel n’est requise si les comparaisons restent identiques.

Le run 50958495388 a validé le témoin natif source127 sur ces mêmes sources, son job n’est donc pas rejoué. Les deux autres contrôles échouaient à cause des témoins. La page de la sonde restait masquée faute de classe `goonk-mobile`, la barre du royaume recouvrait ensuite le calendrier faute de couche modale, son dialogue est traduit en français et l’attribut vide du calendrier demandait une expression régulière. Le cycle de montage du calendrier a rejoint le test du rail déjà écrit avec des requêtes accessibles, et le test historique garde son contenu de base avec une sélection directe en moins. Contrôle local sur Mac avec 11 tests, quatre mesures à 100 % pour les deux modules et 16 comparaisons à zéro pixel d’écart. La sonde exige aussi que les captures avec et sans calendrier diffèrent. La qualification reste celle du workflow Linux.

Le run 50961991044 a passé le lint puis s’est arrêté sur des espaces en fin de ligne dans le workflow de qualification. Ils sont retirés, sans autre changement.

Le clone du workflow remonte à huit commits pour atteindre la base `f45adbe3`. Le run précédent est annulé, il ne contenait pas cette base.

Le run 50962919102 a refusé une sélection directe déplacée dans le test historique du rail. Le test construit maintenant sa barre du royaume, ce qui retire deux sélections directes. Le hook complet passe en local contre `f45adbe3`.

Le run [50964181289](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50964181289) à `753d2271` a passé le hook, les 11 tests et les 16 comparaisons à zéro pixel. Il s’est arrêté ensuite sur le filtre `jq` qui relit le résumé de couverture, mal écrit et jamais exécuté jusque-là. Le filtre est corrigé. Le reçu source127 du run 50958495388 est enregistré dans `tests/fixtures/era-gameplay/rogue-ambush-frontend-revalidation.json`, archive `f567a3624e03e379be32666784d763930ffd53793eae955dfeb2748ec7e9fee9`, et ses sept empreintes correspondent aux sources du lot.

Reste à faire avant intégration. Relire ce run corrigé, puis requalifier le cumul des 330 modules après la publication du rail et de la vue stratégique.

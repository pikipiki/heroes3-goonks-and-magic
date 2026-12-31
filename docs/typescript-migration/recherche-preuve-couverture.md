# Proposition de recherche automatique de la preuve de couverture Pages

Statut proposé. La publication actuelle reste verrouillée par les références inscrites dans `pages.yml`. Cette proposition ne modifie aucun contrôle.

## Sélectionner la qualification du code à publier

La recherche intervient avant la publication, sur le commit candidat. Un outil TypeScript en lecture seule reçoit son SHA complet et interroge les exécutions GitHub Actions du dépôt. Il recherche une qualification réussie sur ce SHA. Il refuse de prendre la dernière exécution verte d’une autre révision.

1. Vérifier le dépôt source, l’identité du workflow `qualify-lot.yml`, l’événement push, la branche `qualify/**`, le SHA et la réussite du précontrôle sur cette même révision. Refuser les forks, les exécutions incomplètes et celles qui ne disposent pas de preuve.
2. Lire toutes les pages de résultats. Lier la tâche `reconcile` réussie à l’exécution et à sa tentative. Si la tâche provient d’une tentative antérieure réutilisée lors d’une relance partielle, contrôler explicitement sa provenance, son SHA et son archive.
3. Exiger une unique archive non expirée `final-partition-coverage` liée à l’exécution. Vérifier son identifiant et son empreinte SHA-256 dans les journaux du producteur, dans les métadonnées GitHub et sur les octets téléchargés. Rejeter les chemins ambigus, les doublons et les fichiers manquants.
4. Comparer `qualification-sha.txt` au candidat et les deux empreintes du rapport final et du résumé aux journaux. Vérifier le nombre de modules avec `coveredModules`, la couverture intégrale et la réconciliation du périmètre, y compris les mesures natives.
5. Si plusieurs qualifications conviennent, exiger un choix explicite. À la moindre ambiguïté, expiration, erreur API ou preuve incomplète, bloquer la publication.

## Garder une preuve indépendante de la recherche

L’outil propose un diff limité à l’exécution, au commit, à la tâche, à l’archive, aux empreintes et au nombre de modules. Il ne pousse rien. La revue de ce diff garde les preuves visibles dans Git. Ce choix conserve aussi la lecture de la couverture précédente par `qualify-lot.yml`, qui utilise les références de `pages.yml` pour contrôler les mesures reprises.

Pages vérifie à nouveau les preuves à partir des références enregistrées. Conserver intégralement les comparaisons entre le candidat et la publication, le contrôle des sources, des dépendances, de l’inventaire et de chaque module couvert. Interdire toute modification du code entre qualification et publication. Laisser les contrôles visuels, la référence du dernier déploiement réussi et Safari inchangés.

## Essais à prévoir avant toute activation

Reproduire les références d’une publication réussie, puis tester séparément chaque refus avec des données synthétiques. Couvrir un SHA voisin, une tâche d’un autre dépôt, un précontrôle absent, une exécution annulée, une relance partielle, plusieurs archives, une archive expirée, une pagination tronquée, un ZIP altéré, un rapport remplacé, une empreinte manquante, un module absent, un seuil non atteint et une modification après qualification. Vérifier que les refus ne produisent aucun changement dans le dépôt.

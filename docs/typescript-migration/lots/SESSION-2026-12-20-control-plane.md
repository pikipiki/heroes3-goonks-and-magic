# Préqualification du contrôle de migration

Base : `e04a46e8b5d590566922052f26256538948a45c0`. Pas de publication ni de conversion applicative.

G0 : garde de rapprochement construite et quatre assertions Node synthétiques réussies; 24 classifications initiales documentées, le reste demeure à reviewer. Exécuter Vitest puis rapport G0 informatif, non bloquant car backlog connu; garder les seuils existants. G1 : la sélection de 256 modules est à 100 % au run 50638115226 (job qualité), mais mesure élargie historique de 263 : six déficitaires, 169 branches manquantes. G2/G4/G5 restent à clôturer; G3 à maintenir.

H00–H03 : module de politique générique testé (12 tests stdlib). Pas de transport réel, persistance atomique ni application de patch; aucune clé ni dépense API. Démarrer avec quatre sessions, budget maximal proposé 0,25 USD pour le batch; aucun retry automatique après rejet politique/infra. H04–H05 restent à faire après validation du contrôleur.

Graphify : exécution distante sans LLM, version 0.9.111; graph et SHA en artefact (pas de réindexation locale lourde). Rust : NO-GO provisoire sans profilage; conserver TS/C++; évaluer seulement un utilitaire générique et si gain total >=20 % ou facteur 2 du goulot avec rentabilité démontrée.

Rapprochement G0 50641306120 : tests du garde et du harness verts; rapport ok=false, 552 entrées sans classe, sept modules actifs absents de la sélection, trois sélectionnés à revoir. Classer automatiquement 335 tests dont le chemin exact appartient à une sélection explicite Vitest ou Node, avec preuve de configuration, pas une preuve d’exécution. Le garde nouvellement ajouté est un outil actif à couvrir séparément. Rejouer le rapport, conserver toutes les autres entrées non résolues. Le graphe du premier run reste applicable aux sources inchangées; ne pas relancer l’indexation pour ce registre documentaire.

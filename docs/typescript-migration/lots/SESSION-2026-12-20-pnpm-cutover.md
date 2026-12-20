# Candidat de basculement pnpm

Base : `e04a46e8b5d590566922052f26256538948a45c0`. Qualification distante, aucune publication depuis la branche candidate.

- Probes 50639815521 et 50640601541 : versions directes identiques (38), ensembles transitifs identiques (145 racine, 458 qualité, 34 navigateur), cinq résolutions qualité vérifiées, lockfile qualité stable, smoke ESLint réussi.
- pnpm 12.3.4, trois racines indépendantes, nodeLinker hoisted. Les références visuelles historiques continuent à installer avec le gestionnaire de leur SHA.
- Les lockfiles npm sont retirés uniquement de cette branche candidate. La branche main reste en npm jusqu'à qualification complète.
- La CI Pages de la branche candidate ne déploie pas. Contrôles complets à lire avant intégration main.
- G0/G1 restent ouvertes (560 ajouts à classer, six modules de couverture élargie incomplets). Pas de migration applicative ni portage Rust/C++.

Revue complémentaire : instructions actives ajustées au nouveau gestionnaire, format des deux runners, séparation de la concurrence par branche (pas de déploiement candidat). La passe complète reste requise.

Run 50641483469 : échec reproductible à l’installation racine pour esbuild@0.28.2 (ERR_PNPM_IGNORED_BUILDS), aucun test exécuté et aucun déploiement. Reprendre le mode --ignore-scripts des trois probes précédemment réussis, sans autoriser de scripts tiers; le build réel confirmera que le binaire optionnel esbuild fonctionne sur Linux. Si non, revoir l’autorisation exacte d’esbuild, sans permission globale.

Run 50641933601 : qualité 256 modules à 100 %, cinq échecs du paquet dus au lien historique npm (package.json, package-lock.json). Correction candidate : deux snapshots historiques exacts, lien vers artefact pnpm qualifié, validation des empreintes des trois fichiers actifs et équivalence du manifest hors gestionnaire. Aucun hash d'une preuve native réécrit; aucune assertion de jeu changée. La validation complète du paquet demeure requise.

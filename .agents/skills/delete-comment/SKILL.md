---
name: delete-comment
description: Auditer et réduire les commentaires narratifs du code, supprimer les tautologies ou informations périmées, convertir les décisions en ADR et suivre les contournements par issues. À utiliser pour un audit ou nettoyage de commentaires demandé, pas pour effacer mécaniquement des licences ou directives.
---

# Delete comment

Lire les instructions applicables, `MIGRATION_TYPESCRIPT.md` et la politique [commentaires](../../../docs/typescript-migration/comment-policy.md). Conserver le relais et les seuils de tokens du dépôt. La création du skill ou l’ajout de son plan n’est pas une demande de nettoyer tout le dépôt.

## Périmètre et estimation

Prendre le périmètre explicitement demandé ; sans précision, viser le périmètre JS/TS de la migration et l’annoncer. Consulter Graphify avant les lectures de code selon AGENTS. Ne pas traiter les tiers, binaires, XML Qt, générés et preuves historiques comme des sources applicatives ordinaires. Pour le C++, CSS ou HTML, établir un inventaire adapté séparé ; le contrôleur JS ne les couvre pas.

Exécuter depuis la racine `node scripts/check-comments.mjs inventory` et ne lire que les résultats pertinents. Le contrôleur utilise le parser Babel verrouillé par les dépendances du projet ; si absent, employer l’installation reproductible du dépôt, pas une expression régulière de remplacement. Une erreur de parsing rend le relevé incomplet.

Estimer séparément les lignes entières sans code et les commentaires mixtes. Les licences et directives candidates requièrent une revue. Ne pas annoncer les lignes déplacées en ADR comme une réduction équivalente du nombre de lignes total du dépôt.

## Classification et action

Inspecter chaque commentaire du lot, son code, ses consommateurs et les preuves liées. Enregistrer chemin, symbole, empreinte du commentaire et catégorie ; une classification sémantique ne se déduit pas de la longueur ou du mot TODO.

- **Tautology** : répète ce que le code exprime déjà ; supprimer sans modifier son comportement.
- **Stale** : décrit une implémentation qui n’existe plus ; vérifier l’histoire et les appelants, puis supprimer.
- **Excuse** : justifie un contournement encore présent ; décrire le défaut et son impact, puis supprimer le commentaire après création ou rapprochement d’une issue de correction.
- **Decision Record** : explique une décision importante et non évidente ; vérifier les faits et créer ou compléter un ADR dans `docs/adr/` avant de retirer le commentaire. Conserver une correspondance fichier/symbole/ADR dans l’index d’audit.

Une licence, obligation de provenance, directive de compilation/lint/couverture, annotation de pureté ou JSDoc utilisé par le contrôle de types est signalée comme **exception technique à examiner**, pas forcée dans une de ces quatre catégories. Ne pas supprimer un avis légal, affaiblir un contrôle ou casser le chargement pour atteindre zéro commentaire. L’exception porte sur une empreinte et un emplacement précis.

## Issues et ADR

Pour un nettoyage explicitement demandé, rechercher les issues existantes du dépôt avant d’en créer pour les Excuses. Utiliser un outil GitHub connecté ou `gh` selon les capacités disponibles. L’issue précise déclencheur, comportement actuel/attendu, emplacement, risque et critère de validation. N’inventer aucune vulnérabilité ou panne à partir d’un commentaire seul.

Si la publication de l’issue est impossible, conserver un brouillon local nommé et signaler son statut non publié ; ne pas prétendre avoir créé l’issue. Ne pas corriger le contournement dans le même lot sauf demande correspondante.

Un ADR conserve contexte, décision, alternatives et conséquences, contraintes de compatibilité, liens vers symboles/tests et statut. La disparition du commentaire ne doit pas faire perdre une justification non évidente ou une limite connue.

## Nettoyage progressif et vérification

Respecter les portes G0 à G5 avant tout nettoyage de sources du chantier. Auditer et préparer les fiches est possible avant ; les suppressions restent dans un lot caractérisé et vérifié. Vérifier les liens de preuves et empreintes figées avant toute suppression, même si le JavaScript émis paraît identique.

Le dépôt applique un ratchet : `node scripts/check-comments.mjs check` refuse un commentaire nouveau/modifié/dupliqué et exige de retirer aussi les entrées supprimées de la référence. Après un nettoyage validé, exécuter `node scripts/check-comments.mjs shrink`, puis `check`. Ne jamais relancer `init` pour accepter des commentaires ajoutés ni grossir la référence. La CI compare aussi la référence au commit précédant le push.

Ne pas supprimer par recherche/remplacement ; ne pas confondre URLs, expressions régulières ou code embarqué en chaînes avec des commentaires. Exécuter les contrôles du lot, la suite et les obligations UI/natives pertinentes. Un déplacement d’ADR n’est pas une preuve de non-régression.

Conclure avec le nombre audité par catégorie, exceptions, lignes de code retirées, issues/ADR réels ou brouillons, contrôles et limites. Actualiser le relais courant et la prochaine tâche ; commit/push et publication suivent AGENTS pour les modifications vérifiées.

Pour le C++ ERA (`work/vcmi-wasm/lib/era`, `server/era`, `test/era`), appliquer la même méthode avec `node scripts/check-cpp-comments.mjs inventory`, puis `shrink` après un nettoyage validé et `check`. Le cliquet C++ suit les mêmes règles : aucun ajout, référence décroissante, jamais de `init` pour accepter un ajout.

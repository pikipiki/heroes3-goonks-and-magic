# Protocole de relais entre assistants

Le relais repose sur le dépôt et sur [MIGRATION_TYPESCRIPT.md](../../MIGRATION_TYPESCRIPT.md), jamais sur une mémoire partagée supposée entre ChatGPT, Claude, Gemini, Antigravity et Cursor. Le code est la source de vérité sur son comportement ; les résultats de tests portent sur une révision et un environnement précis.

## Relais obligatoires à 10 pour cent 5 pour cent et 3 pour cent

Cette règle s’applique à tous les assistants qui travaillent dans ce dépôt, quel que soit le fournisseur ou le modèle : ChatGPT/Codex, Claude, Gemini, Antigravity et Cursor. Elle vaut aussi après changement de modèle, compaction ou transfert de contexte. Les pourcentages désignent le **budget de tokens restant avant épuisement du contexte ou de la session**, pas le pourcentage d’avancement du chantier.

| Seuil restant | Action obligatoire avant de poursuivre |
| --- | --- |
| Au plus 10 % | Écrire un premier relais durable complet : inventaire de tous les changements depuis la base de session, commits, fichiers locaux, décisions, tests et reste à faire. Mettre à jour le point d’entrée. Ne plus ouvrir de nouveau lot ou d’exploration large. |
| Au plus 5 % | Actualiser ce relais avec tous les changements depuis le premier point. Figer les modifications fonctionnelles ; terminer seulement une vérification courte déjà engagée si le budget le permet. Énumérer précisément les opérations interrompues, erreurs, artefacts et commandes de reprise. |
| Au plus 3 % | Sauvegarder et relire le relais final, confirmer son lien depuis le point d’entrée, relever l’état Git puis rendre la main avec le chemin du fichier et la prochaine action. Aucun nouveau code, nouvelle dépendance, audit large, build long ou déploiement n’est lancé. |

Le relais est **écrit sur disque**, pas seulement envoyé dans le chat ou conservé dans une todo interne. Utiliser la fiche courante `lots/<lot>.md` ; pour une session sans lot de migration, créer une fiche `lots/SESSION-<date>-<objet>.md` et la référencer depuis le point d’entrée sans changer les phases de migration. La fiche conserve un journal daté des points 10/5/3 et une synthèse courante complète ; le passage suivant ne remplace pas l’historique des validations précédentes.

Si le compteur franchit plusieurs seuils pendant un appel ou si la première mesure est déjà sous 3 %, appliquer immédiatement le niveau le plus urgent et noter quels points n’ont pas pu être observés séparément. Ne pas lancer trois opérations artificielles pour prétendre avoir respecté les instants manqués. Une compaction ou un arrêt annoncé par l’outil déclenche également un relais immédiat, même avant 10 %.

### Compteur disponible et repli obligatoire

À l’ouverture de session, relever le type de compteur réellement fourni par l’outil : tokens utilisés/restants, fenêtre de contexte et éventuelle limite de session. Si plusieurs budgets pertinents sont mesurables, retenir la première limite atteinte. Noter la source et la mesure dans la fiche ; un avertissement de contexte n’est pas un nombre précis. Vérifier la marge avant un gros résultat d’outil et après chaque groupe de travail.

Les produits n’exposent pas tous un compteur exploitable ni le même mécanisme de hooks. Ces fichiers ne créent pas un détecteur universel de tokens : ne pas promettre un déclenchement automatique mesuré dans un client qui ne fournit pas la donnée. Dans ce cas, inscrire **compteur non exposé** et tenir le relais à jour de façon préventive : dès les premiers changements, à chaque sous-lot ou série de validations, au plus tard tous les cinq appels d’outil produisant des changements ou résultats significatifs, et toujours avant une grosse lecture, une compaction, un changement d’assistant ou la fin du tour. Ces checkpoints plus précoces remplacent l’attente risquée d’un pourcentage inconnu, sans inventer des valeurs 10/5/3.

P01 doit vérifier le chargement de cette règle dans chaque client et, lorsqu’il fournit réellement les métriques et hooks nécessaires, configurer un déclencheur du relais. Un contrôle de présence des fichiers prouve la configuration déposée, pas l’exécution des seuils dans tous les LLM. Cette limite d’observation ne dispense jamais l’assistant d’écrire le relais préventif.

### Contenu minimal à chaque point

- Base de session, SHA courant, branche, produit/modèle connu, date et compteur réel ou mention de son absence.
- Tous les changements terminés depuis la base, avec chemins et commits ; modifications en cours, non indexées et indexées ; travaux d’autrui à préserver.
- Décisions actées, contraintes du propriétaire et messages de précision reçus pendant la session.
- Chaque commande ou scénario exécuté avec résultat, révision et preuve ; distinguer non exécuté, ignoré, bloqué et réussi. Ne pas perdre les erreurs connues ni les opérations en cours.
- Liste complète du reste à faire et des blocages, puis **une prochaine action concrète** avec fichiers et critères de sortie.
- Déploiements en cours ou terminés avec SHA et URL, artefacts seulement locaux, dépendances entre dépôts et méthode de transfert du diff si nécessaire.

Écrire d’abord le relais et le relire avant les dernières opérations Git. L’exigence de commit/push s’applique aux changements vérifiés ; le seuil de tokens n’autorise pas à publier du code incomplet. Si l’écriture est impossible, signaler le blocage et fournir immédiatement un relais copiable dans le chat, sans le présenter comme enregistré. Après reprise, lire ce relais depuis les fichiers avant de réexécuter des actions.

## Prendre en charge un lot

1. Lire les instructions et le point d’entrée depuis le checkout courant. Vérifier que les fichiers fournis dans un chat web correspondent à cette révision.
2. Relever branche, SHA de départ, statut Git et modifications d’autres travaux. Mettre à jour depuis le distant seulement sans écraser un travail local ; ne pas lancer de reset ou de nettoyage global.
3. Vérifier le dernier relais et les résultats de publication. En cas de divergence, réconcilier les commits et preuves avant de continuer. Ne pas rejouer tout l’historique si les preuves pertinentes sont toujours valides.
4. Confirmer le responsable actif. Dans le protocole normal, un seul assistant écrit sur le lot ; une fiche n’est pas un verrou distribué. Si une autre session est active, coordonner le transfert au lieu de prendre sa place.
5. Créer `lots/<identifiant>.md` depuis le modèle ci-dessous. Renseigner le lot et le responsable dans le point d’entrée. Donner une liste restreinte de sources, consommateurs et validations ; ne pas modifier la portée en silence.
6. Avant toute conversion ou refonte, vérifier G0 à G5 dans `quality-gates.md` : ne pas se fier à un nombre de tests réussis sans rapport de couverture à 100 % et baselines visuelles. Relever les SHA séparés du frontend et du backend si les deux sont concernés.
7. Exécuter le lot. Garder les notes locales utiles à une interruption, puis écrire les décisions et preuves pérennes dans sa fiche.

Une relecture ou une préparation de plan n’autorise pas à démarrer une migration non demandée. Tous les assistants appliquent les instructions du propriétaire, les règles du dépôt et les limites de leurs outils.

## Laisser un relais exploitable

Avant un changement d’assistant, une fin de session ou un arrêt lié à une limite d’outil :

- Décrire le résultat concret, les fichiers touchés et ce qui reste à faire ; inclure les noms exacts des fonctions ou tests pertinents.
- Donner les commandes exécutées, leur statut, les résultats et la révision testée. Signaler chaque test ignoré, indisponible ou non exécuté.
- Conserver les preuves lisibles sur un autre poste : commandes, versions, scénarios, empreintes et synthèse textuelle. Des captures dans `/tmp` sont des aides locales, pas des preuves disponibles universellement.
- Conserver les captures et rapports volumineux hors de Git et du jeu publié. Si des artefacts CI sont utilisés, indiquer l’URL, leur durée de disponibilité si connue et la méthode de régénération. N’archiver aucun secret ni sauvegarde personnelle.
- Donner une prochaine action unique, faisable, et ses critères de sortie. Lister les blocages réels et les tentatives utiles pour éviter de les répéter.
- Actualiser le point d’entrée : état du lot, responsable, dernier relais et prochaine tâche. Ne pas mettre un lot à « terminé » parce qu’une session se termine.

Si le code est incomplet, garder le lot « en cours » ou « bloqué », relever le diff local et préciser qu’il n’est pas publié. Pour changer de machine sans commit sûr, utiliser un transfert privé de patch relu, sans données personnelles ; un chat sans le patch n’a pas reçu le travail. Ne pas pousser du code cassé sur `main` pour matérialiser le relais.

## Commit et publication

Avant chaque commit, relire son diff et actualiser les deux documents que tous les assistants consultent : `MIGRATION_TYPESCRIPT.md` et la fiche « Dernier relais » qu’il référence. Dans la fiche, ajouter le delta de ce commit, les validations avec leurs résultats, tout ce qui reste à faire et la prochaine action concrète. Pour une modification hors migration, utiliser une fiche de session et conserver l’état des phases. Ajouter les deux documents à l’index avec les fichiers du commit. Le contrôle `node scripts/check-migration-handover.mjs` vérifie que les deux fichiers changent dans l’index et que le lien indexé correspond à la fiche indexée. La relecture vérifie le contenu.

Sur chaque checkout de travail, installer le hook avec `node scripts/install-ui-hook.mjs`. Il contrôle le suivi et les composants UI. Pour un lot vérifié, relire le diff indexé et pousser le commit vers `origin/main`. Relever le SHA obtenu et suivre le workflow `pages.yml` de ce SHA jusqu’à sa conclusion. Une erreur de workflow laisse la publication en échec, même si les tests locaux étaient verts.

La fiche commitée contient la base, les validations locales, les fichiers et la méthode de vérification distante. Son propre SHA et le résultat futur d’un workflow ne peuvent pas être connus à l’avance : les retrouver avec `git log -- <fiche>` et GitHub Actions. Au prochain relais, inscrire les SHA et résultats alors connus dans la fiche suivante et dans le point d’entrée. Cela évite de fabriquer une preuve ou de provoquer une boucle de commits uniquement pour auto-référencer le dernier commit.

Exemple de contrôle distant, avec le dépôt et le SHA réels de la session :

```sh
gh run list --repo pikipiki/heroes3-goonks-and-magic --workflow pages.yml --commit <SHA> --json databaseId,headSha,status,conclusion,url
gh run watch <RUN_ID> --repo pikipiki/heroes3-goonks-and-magic --exit-status
```

Si `gh` ou le réseau est indisponible, noter la limite et consulter le workflow par un autre accès disponible ; ne pas déclarer la mise en ligne réussie sans résultat observé.

## Modèle de fiche de lot

```markdown
# Pxx yy Objet du lot

## État et responsabilité

- État : prévu / en cours / bloqué / validé localement / publié / terminé / annulé.
- Assistant et environnement : produit, version si disponible, poste et date.
- Base Git : SHA, branche ; travail tiers présent à la prise en charge.
- Dépendances validées et lien vers le relais précédent.
- Périmètre exact et résultat attendu.
- Compteur de contexte/session : source, mesure réelle ou compteur non exposé.
- Checkpoints : date, seuil 10/5/3 observé ou relais préventif, fichiers mis à jour.

## Sources et décisions

- Sources, consommateurs, tests et sorties générées touchés.
- Correspondance source typée vers module exécuté.
- Décisions, raison et alternatives uniquement si elles changent la suite.
- Exceptions de types : emplacement, justification, condition de suppression.
- Preuves historiques concernées et stratégie de revalidation.

## Validation

| Commande ou scénario | Révision ou base plus diff identifié | Environnement | Résultat et preuve |
| --- | --- | --- | --- |
| À renseigner réellement | À renseigner | À renseigner | Non exécuté tant que non observé |

- Comptes des tests, échecs préexistants, tests ignorés et écarts nouveaux.
- Couverture : lignes/instructions/fonctions/branches, par fichier et périmètre, inclusions, exclusions et artefact LCOV ; ne pas recopier une valeur historique.
- Lint/architecture : règles sans useEffect, retrait DOM, dépendances DDD et cas négatifs du contrôleur ; état G0 à G5.
- Modern Web Guidance : révision du skill, guides pertinents utilisés, compatibilité et arbitrages avec les règles du dépôt.
- UI : langues, dimensions, navigateurs, données et capture de référence.
- Natif : empreinte moteur, scénario, fixtures publiques et formats concernés.
- Performance ou génération : comparaison à la base si nécessaire.

## Publication et reprise

- Commit de code et commit de relais connus ; sinon méthode de découverte.
- Push : non effectué / effectué ; workflow du SHA : non observé / en cours / succès / échec.
- URL du workflow connu et résultat réellement observé.
- Risques, travail local non commité, artefacts seulement locaux et blocages.
- Prochaine action précise et critères de sortie.
- Retour arrière : commits et dépendances à examiner, tests à rejouer.
```

## Vérifier la lecture dans chaque outil

| Outil | Pointeur déposé | Vérification à la première reprise |
| --- | --- | --- |
| ChatGPT avec Codex et dépôt ouvert | `AGENTS.md` | Demander le lot et la base lus depuis `MIGRATION_TYPESCRIPT.md` |
| Claude Code | `CLAUDE.md` importe les deux fichiers racine | Vérifier les instructions chargées et le bon état courant |
| OpenCode avec DeepSeek | `AGENTS.md` à la racine, puis lecture explicite de `MIGRATION_TYPESCRIPT.md` | Vérifier le SHA, le lot, les chemins autorisés et le rôle de lecture ou d’écriture selon la [coordination](coordination.md) |
| Gemini CLI | `GEMINI.md` importe les deux fichiers racine | Vérifier le contexte chargé et le bon état courant |
| Antigravity | `.agents/rules/session-handover.md`, `trigger: always_on`, plus les fichiers racine | Vérifier les règles chargées, la lecture du suivi et le mécanisme de budget disponible |
| Cursor Agent | `.cursor/rules/typescript-migration.mdc`, `alwaysApply: true` | Vérifier la règle active et les fichiers réellement lus |
| Chat web sans dépôt | Phrase de reprise commune et pièces jointes à jour | Fournir les fichiers ; ne pas supposer l’accès au disque ou à Git |

Les applications évoluent et peuvent avoir des règles utilisateur ou d’organisation supplémentaires. Si le pointeur n’est pas chargé, utiliser la phrase commune et faire ouvrir les fichiers avant toute modification. Ne pas dupliquer le plan dans quatre formats pour contourner ce problème.

La configuration Antigravity suit la [documentation officielle des règles](https://antigravity.google/docs/rules/). Les seuils de tokens sont une exigence de ce dépôt ; ils ne sont pas une fonction universelle garantie par ce format de fichier.

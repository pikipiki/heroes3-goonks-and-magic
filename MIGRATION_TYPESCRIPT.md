# Migration TypeScript et relais entre assistants

Ce fichier est le point d’entrée commun à lire à chaque nouvelle session et après toute reprise de contexte. Il porte l’état courant de la migration de Heroes Goonk. Les conversations et mémoires propres aux outils ne remplacent pas cet état versionné.

## État courant

| Champ | Valeur |
| --- | --- |
| Mise à jour | 2026-12-03 |
| État | Plan préparé ; migration du code non démarrée |
| Périmètre réalisé | P00 : plan, inventaire initial et points d’entrée des assistants |
| Lot en cours | Aucun |
| Responsable actif | Aucun ; relais disponible |
| Prochain lot | P01 : établir la référence reproductible et qualifier l’inventaire |
| Base de code inventoriée | `af811174e73b743e8b777da37162331223c3673f` |
| Dernier relais | [P00](docs/typescript-migration/lots/P00.md) |
| Avancement du code | 0 fichier migré par ce chantier ; aucun contrôle TypeScript installé |

Le statut de publication du dernier commit se lit dans GitHub Actions : un push ne prouve pas qu’un déploiement a réussi. Le relais indique ce qui a réellement été exécuté et distingue les résultats historiques des validations courantes.

## Lecture et reprise obligatoires

1. Lire ce fichier depuis le checkout courant, même s’il figurait déjà dans une conversation.
2. Lire `AGENTS.md`, puis les éventuels `AGENTS.md` du périmètre touché. Les règles UI, données privées et publication s’appliquent à tous les assistants.
3. Vérifier la branche, `git status --short`, `git log -5 --oneline` et les différences locales. Ne pas effacer ni embarquer les modifications d’un autre travail.
4. Lire le [plan complet](docs/typescript-migration/plan.md), puis le dernier relais et la fiche du lot à reprendre. Ne pas charger tout l’inventaire si quelques chemins suffisent.
5. Réconcilier le statut avec les fichiers et commits présents. Un résultat de test n’est valable que pour la révision et l’environnement indiqués.
6. Pour une demande de migration, annoncer le lot, les fichiers prévus et les validations ; renseigner ici le responsable et le lot en cours avant de modifier le code. Pour toute autre demande, conserver le chantier en l’état.
7. Consulter Graphify avant les recherches dans le code, selon `AGENTS.md`. Si l’outil manque sur ce poste, consigner cette limite et utiliser des recherches ciblées ; ne pas inventer un résultat du graphe.

Un seul assistant écrit sur un même lot à la fois. Un nom dans cette fiche est une réservation documentaire, pas un verrou informatique. Ne jamais reprendre le lot d’un autre assistant actif sur la seule base du temps écoulé ; établir le relais ou obtenir l’arrêt explicite de l’autre session.

## Ordre des phases

| Phase | Objet | Dépendances | État |
| --- | --- | --- | --- |
| P00 | Préparer plan, inventaire et relais commun | Aucune | Préparé |
| P01 | Mesurer la référence, classer les sources et choisir les parcours de contrôle | P00 | À faire en premier |
| P02 | Ajouter la chaîne TypeScript et un pilote sans changer les URL publiques | P01 | À faire |
| P03 | Typer les contrats moteur, événements, identifiants et données externes | P02 | À faire |
| P04 | Migrer les fonctions pures et modèles métier par petites grappes | P03 | À faire |
| P05 | Migrer la bibliothèque UI et ses adaptateurs MUI | P04 | À faire |
| P06 | Migrer les écrans et leurs interactions, par groupe de parcours | P05 | À faire |
| P07 | Migrer démarrage, stockage, workers et multijoueur | P03, P06 | À faire |
| P08 | Migrer générateurs et scripts actifs de construction et d’audit | P02 ; coordination avec P04 à P07 | À faire |
| P09 | Migrer tests, outils navigateur et prototypes actifs | Outillage P02 ; au fil de P04 à P08 | À faire |
| P10 | Fermer la dette de typage et valider la version complète | P03 à P09 | À faire |

Chaque phase devient plusieurs lots, par exemple `P06-01`. Les dépendances sont des portes de validation ; le temps passé et le nombre de fichiers renommés ne prouvent pas l’achèvement d’une phase.

## Documents de référence

- [Plan complet et critères de sortie](docs/typescript-migration/plan.md) : stratégie, lots, tests, risques, retour arrière.
- [Inventaire initial](docs/typescript-migration/inventory-baseline.csv) : tous les `.mjs` et `.jsx` suivis à la base indiquée, avec empreintes ; les catégories restent à qualifier en P01.
- [Protocole de relais](docs/typescript-migration/handover.md) : prise en charge, arrêt, preuve, publication et modèle de fiche.
- [P00](docs/typescript-migration/lots/P00.md) : travail de préparation et limites connues.

Ne pas dupliquer l’état courant dans `CLAUDE.md`, `GEMINI.md` ou les règles Cursor. Ces fichiers restent des pointeurs vers cette page. Les fiches de lots sont des historiques de preuves ; seul ce fichier choisit le prochain travail.

## Règles à préserver pendant la migration

- Préserver les règles de jeu, identifiants, commandes du moteur, sauvegardes, animations et apparence. Un correctif fonctionnel découvert est traité séparément et explicitement.
- Les navigateurs continuent à recevoir du JavaScript ESM. Une source TypeScript n’est pas un module directement publiable.
- Ne pas renommer globalement les `.mjs` en `.ts`. Les URL `.mjs`, leurs chemins relatifs, les workers, le cache hors ligne et les empreintes des preuves ont des consommateurs existants.
- Privilégier les contrats précis et les contrôles aux frontières. Interdire les échappatoires globales `any`, `@ts-nocheck`, `declare module '*'` ou les exclusions destinées seulement à faire passer le contrôle.
- Les 54 fichiers `.ts` de `work/vcmi-wasm/launcher/translation/` sont des catalogues XML Qt : les exclure du compilateur TypeScript et les conserver intacts.
- Générés, tiers et preuves historiques sont classés et justifiés, pas convertis mécaniquement. Un généré `.mjs` peut rester `.mjs` si sa source typée et sa reproduction sont identifiées.
- Tout lot de code terminé exige des contrôles pertinents, une fiche de relais, un commit et un push vers `origin/main`, puis la vérification de GitHub Pages, conformément à `AGENTS.md`.
- Un test non exécuté, ignoré ou bloqué reste explicitement tel quel. « Aucune régression observée dans les contrôles exécutés » ne signifie pas une garantie universelle.

## Phrase de reprise commune

À coller dans ChatGPT, Claude, Gemini ou Cursor si la lecture automatique n’est pas disponible :

> Dans le dépôt Heroes Goonk à jour, lis d’abord AGENTS.md et MIGRATION_TYPESCRIPT.md, puis les documents et le dernier relais qu’il indique. Résume le lot actuel, sa dernière validation et la prochaine action concrète. Si je te demande de poursuivre la migration, reprends uniquement le prochain lot autorisé, préserve le comportement, exécute ses validations et actualise le même point d’entrée avec un relais complet. Ne marque jamais un test non exécuté comme réussi.

Les agents qui ouvrent le dépôt peuvent lire ces fichiers. Dans un chat web sans accès au dépôt, fournir ces documents à jour et les sources nécessaires ; le chat ne peut pas découvrir les changements Git tout seul. Une configuration de lecture est une instruction, pas une garantie que tous les produits ou toutes les versions l’exécuteront : vérifier à la reprise que l’assistant cite le bon lot et la bonne base.

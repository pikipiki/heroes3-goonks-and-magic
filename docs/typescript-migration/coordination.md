# Coordonner la migration sans multiplier les lectures

Le [point d’entrée](../../MIGRATION_TYPESCRIPT.md) choisit le lot. Le [protocole de relais](handover.md) définit les preuves. Ce guide propose une répartition du travail, sans modifier les abonnements, les autorisations ni les outils installés.

## Un seul rédacteur

1. **Le pilote cadre le lot.** Relire le suivi depuis le disque, relever le SHA, vérifier le dernier déploiement et préciser les fichiers autorisés, les comportements observables et les commandes de validation.
2. **Choisir le rédacteur selon la difficulté.** DeepSeek rédige les lots simples et leurs corrections. Codex, Claude Code ou Antigravity prend les tâches complexes et transversales. Un seul rédacteur intervient sur un lot à la fois.
3. **Vérifier sur le même diff.** Codex, Claude Code ou Antigravity relit la proposition via son abonnement et vérifie les preuves des contrôles requis par le [plan](plan.md#matrice-de-validation). En cas d’échec, le pilote identifie la cause et transmet le diagnostic exact à DeepSeek quand le défaut relève du lot délégué.
4. **Intégrer une seule fois.** Après restitution, le pilote compare le SHA et le diff, vérifie les preuves et actualise le point d’entrée et le dernier relais. Il conserve les hooks et vérifie GitHub Pages sur le SHA publié. Tout contrôle bloquant doit passer avant clôture.

## Corrections DeepSeek après un contrôle

1. Associer la première proposition au module, au SHA de base et au contrat. Pour une erreur attribuable au candidat, transmettre à DeepSeek ce candidat et le diagnostic exact du contrôle, limité aux extraits autorisés.
2. Compter au plus deux corrections pour ce même module. Un changement de branche ou de numéro de run ne remet pas le compteur à zéro. Réserver et journaliser chaque envoi séparément sous le même plafond financier et de concurrence.
3. Relire la réponse dans Codex, Claude Code ou Antigravity. Rejouer les mêmes contrôles dans un environnement sans identifiants. Dans la PR, montrer le code exact de chaque réponse DeepSeek, avec son empreinte et son artefact, puis la vérification du pilote.
4. Un incident d’infrastructure demande un diagnostic de la CI. Un refus de politique, une autorisation manquante ou une facturation incertaine garde sa condition d’arrêt. Après deux corrections infructueuses, documenter le défaut restant et confier la suite au pilote seulement si elle relève d’un travail complexe.

## Réglages de départ

| Besoin | Premier choix | Point de vigilance |
| --- | --- | --- |
| Délimiter le lot, examiner le diff, suivre la CI | Codex avec 6.3 Astra, effort moyen | Vérifier ensemble les chemins qui dépendent du même contrat |
| Tests de cas connus, tableaux de données et erreurs répétitives | OpenCode avec DeepSeek Flash `low` si disponible | `high` si les branches ont des effets différents. En cas d’ambiguïté sur le comportement attendu, rendre la main |
| Registre de couverture, dépendances de build et pilote ESM | Codex avec 6.3 Astra, effort moyen | Isoler le problème transversal avant de modifier le contrat |
| Revue indépendante de contrats natifs, OPFS, reprise et état React | Claude Code avec Opus 5.6 `high` | `medium` suffit pour un diff local. `xhigh` seulement sur un cas réduit encore inexpliqué |
| Après G0 à G5, fonctions pures déjà caractérisées | DeepSeek Flash ou Codex avec 6.3 Astra, effort moyen, un seul des deux | Changer d’outil si les corrections coûtent plus que la première passe |

Commencer avec les abonnements disponibles. Une tâche déjà terminée dans un quota inclus ne justifie pas un second appel payant. Pour le pilote P08/P09 autorisé le 29 décembre, le registre compte les usages sans plafond de dépenses ni nombre global d’envois. Il limite les envois simultanés à huit et les corrections à deux par fichier. Les appels s’arrêtent sur indisponibilité du fournisseur et le chantier se poursuit directement.

## Brancher OpenCode si le propriétaire choisit l’API

Depuis la racine, lancer `opencode`, sélectionner le fournisseur direct DeepSeek avec `/connect` et entrer la clé dans la saisie prévue par le client. Choisir Flash dans `/models`. Au 19 décembre 2026, `deepseek-flash` sert V4.1-Flash-1214. L’alias historique `deepseek-v4-flash` est également documenté. Vérifier le fournisseur et la variante effectivement disponibles avant de payer. Ne pas rediriger Claude Code vers cette API si l’objectif est de consommer son forfait Claude.

OpenCode lit [AGENTS.md](../../AGENTS.md) dans sa configuration normale. Exiger une lecture explicite du suivi après chaque reprise. Vérifier les permissions de lecture, d’édition et de shell de la version installée avant de confier un lot. Limiter le périmètre à ses fichiers et commandes. Ne pas déléguer la publication au rédacteur externe. Une consigne en langage naturel seule ne restreint pas les permissions.

Les extraits envoyés au modèle distant quittent la machine. Ne transmettre ni secrets, ni sauvegardes, ni données du jeu, ni archives, ni rapports complets. Conserver les clés dans le client concerné, jamais dans Git ou la fiche. Si l’isolation ou l’autorisation des données est incertaine, rester avec les outils déjà autorisés. DeepSeek Harness, en préversion à cette date, est une autre interface à évaluer séparément si un besoin précis apparaît.

## Réduire les tokens par les appels d’outils

Faire exécuter les calculs par le terminal. Utiliser Graphify avant les lectures ciblées, puis filtrer les résultats intermédiaires localement. Un script peut comparer deux listes de chemins, lire le JSON de couverture ou agréger plusieurs journaux. Ne renvoyer que les écarts, les totaux, le code de sortie et le chemin de la preuve. Conserver la sortie complète hors Git. Une erreur de commande doit rester visible après filtrage.

```sh
graphify query "artifact-swap-return.mjs" --budget 450
graphify path "hill-fort-bridge.mjs" "hill-fort.mjs"
git status --short --branch
git diff --stat
git diff --cached --stat
```

Utiliser le [diagnostic G0](g0-scope-registry.md#diagnostic-court-depuis-la-racine) pour calculer les écarts sans charger tout le CSV. Relire le dernier relais et les sections utiles des historiques. Garder les consignes communes stables et placer les entrées variables en fin de demande pour favoriser la réutilisation du préfixe. La mise en cache reste à mesurer.

## Messages de passage de main

**Cadrage dans Codex**

> Depuis le checkout courant, applique AGENTS.md et Graphify, relis MIGRATION_TYPESCRIPT.md et le dernier relais. Indique le SHA, le prochain lot autorisé, ses fichiers, ses tests et ce qui bloque encore P02. Donne une mission courte à un seul rédacteur. Aucun changement de comportement.

**Rédaction de tests dans OpenCode**

> Reprends uniquement la mission réservée dans le relais. Vérifie le SHA et les chemins avant d’écrire. Pour chaque branche demandée, prouve le comportement observable avec une assertion. Ne modifie ni source applicative, ni seuil, ni référence. Exécute les tests ciblés. Rends le diff, les résultats et les cas manquants au coordinateur, sans commit ni push. Arrête-toi si le périmètre doit changer.

**Revue dans Claude Code**

> Revue en lecture seule du diff confié. Cherche un cas oublié, une assertion qui passerait après une régression ou une rupture du contrat natif. Donne fichier, ligne, scénario et résultat attendu pour chaque problème confirmé. Distingue les hypothèses. Ne répète pas le plan.

## Serveur Hyperstack pour accélérer

Le propriétaire autorise l’assistant à créer un serveur Hyperstack dès qu’il fait gagner du temps, sans redemander.

**Quand l’utiliser**

- Répéter un parcours navigateur pour trouver un échec rare.
- Lancer plusieurs parcours ou agents en parallèle quand le Mac est chargé.
- Compiler le serveur natif ou mesurer une charge.

Avant de lancer un agent ou une suite entière, lire la charge du Mac avec `uptime`. Si la moyenne sur cinq minutes dépasse deux fois le nombre de processeurs (`sysctl -n hw.ncpu`), ou si plus de deux agents doivent tester en même temps, démarrer le serveur d’abord.

Un contrôle court, une lecture de code ou une vérification déjà lancée sur GitHub ne justifient pas un serveur. Un résultat obtenu sur ce serveur aide au diagnostic. La qualification reste celle de GitHub Actions.

**Règles**

1. Choisir une machine d’environ 1 $ de l’heure, avec 8 $ au maximum par serveur.
2. Programmer la suppression automatique dès la création. Supprimer plus tôt quand les essais sont finis, puis vérifier que la machine n’existe plus.
3. Annoncer au propriétaire le prix et l’heure de suppression, puis le coût final.
4. Ne jamais toucher aux autres machines du compte. Elles servent à d’autres projets.
5. Ne copier ni clé, ni jeton, ni sauvegarde ou donnée de joueur. Ne jamais afficher la clé d’accès au service.
6. Ne pas en faire un exécuteur GitHub.
7. Donner à chaque agent son dossier et ses ports. Garder environ quatre cœurs par parcours : une machine saturée crée de faux échecs.

## Avancer en parallèle sans régression

Le but est de finir vite sans casser le jeu (décision de Franky, 24 décembre 2026).

| Travail | Qui | En parallèle |
| --- | --- | --- |
| Modules difficiles : états multiples, minuteries, réseau, moteur | L’assistant actif et ses agents | Oui, un clone et une liste de fichiers par agent |
| Petits fichiers simples | DeepSeek, trois par envoi au plus | Oui, pendant le travail des agents |
| Tests longs | Serveur Hyperstack | Oui. Ouvrir un second serveur si le premier dépasse deux fois son nombre de processeurs |
| Réunion des lots et publication | L’assistant actif seul | Non, un lot à la fois |

Avant chaque réunion :

1. Comparer l’ancien et le nouveau module sur les cas de `docs/typescript-migration/evidence/browser-modules`.
2. Lire en entier chaque réponse de DeepSeek, puis passer les types, le lint et toute la série Vitest.
3. Rejouer sur un serveur libre les échecs obtenus sur une machine surchargée avant de les classer.
4. Lancer un seul contrôle complet pour les lots réunis, puis publier. Ne retirer aucun test pour gagner du temps.

### Passer un lot par des pull requests

1. **Découper.** Viser 500 lignes de code par pull request, hors tests. L’ordre habituel est : composants, logique, écran, puis passage à React. Chaque branche part de la précédente.
2. **Nommer.** Le titre commence par `[critique]` ou `[non critique]`. La description dit ce qui change, par quel fichier commencer et ce qui est prouvé.
3. **Vérifier l’affichage.** Ouvrir l’onglet des fichiers sur GitHub. Seuls les fichiers supprimés ou produits par un outil peuvent être repliés.
4. **Contrôler une seule fois.** Pousser la dernière branche de la pile sur `qualify/<nom>`. Ce contrôle vaut pour toutes les pull requests qu’elle contient. Respecter [l’ordre des contrôles](#garder-la-file-des-contrôles-courte).
5. **Fusionner ensemble.** Après un contrôle vert, donner `main` comme base à chaque pull request, puis pousser la dernière branche sur `main`. GitHub les marque toutes comme fusionnées.
6. **Limiter l’écart.** Le commit publié ne diffère du commit contrôlé que par le suivi, la fiche et les numéros de preuve de `pages.yml`.
7. **Attendre la publication précédente.** Les comparaisons d’images prennent pour référence la dernière version en ligne.

### Garder la file des contrôles courte

Le 26 décembre 2026 à 2 h 46, treize contrôles complets se partageaient les machines de GitHub. Onze avaient déjà au moins un échec. Un contrôle complet occupe environ 40 tâches et 6 heures à 7 h 30 de calcul. Seul, il prend 35 à 40 minutes ([exemple](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51815494006/attempts/2), 1 h 06 au total car deux tâches bloquées ont été relancées). Avec d’autres, il a pris plus de trois heures ([exemple](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51837304570)).

1. **Contrôles rapides d’abord.** Avant de pousser une branche `qualify/`, passer les types, le lint, les références qui ne peuvent que baisser et les tests du lot. Si un contrôle rapide échoue, ne pas lancer le contrôle complet.
2. **Grouper.** Empiler trois à six pull requests prêtes, puis pousser seulement la dernière branche sur `qualify/<nom>`. Chaque pull request garde sa taille de 500 lignes, sa description et ses commits. Isoler dans son propre groupe un lot du moteur, des sauvegardes ou du réseau.
3. **Un seul contrôle complet à la fois.** Pendant qu’il tourne, écrire et relire les lots suivants sans pousser d’autre branche `qualify/`.
4. **Arrêter ce qui ne peut plus réussir.** Si un échec vient du code, relever tous les diagnostics utiles, annuler ce contrôle et corriger. Si l’échec vient de l’infrastructure, relancer seulement les tâches échouées. N’annuler que ses propres contrôles.
5. **Isoler un lot fautif.** Retirer du groupe la pull request en cause et contrôler les autres. Elle rejoint le groupe suivant après correction.

La règle de non-régression ne change pas : rien n’est fusionné sans un contrôle complet vert sur le code exact du groupe.

### Raccourcir un contrôle complet

Durées relevées le 26 décembre 2026 sur deux contrôles verts, puis simulées avec 20 machines. Appliquer dans cet ordre, une petite pull request par ligne, sans retirer de test ni relever de seuil.

| Changement | Constat | Effet attendu |
| --- | --- | --- |
| Couper « Play the publication journeys » en trois tâches | C’est la tâche la plus longue, 28 à 30 minutes. Tout le contrôle l’attend | Environ 32 à 20 minutes, avec la ligne suivante |
| Ne pas télécharger `outputs/` | Ce dossier pèse 2,9 Go sur 3,8 Go. Chaque tâche passe environ une minute à récupérer le dépôt. Garder l’archive du moteur choisi là où elle sert | Environ 30 minutes de calcul en moins |
| Lancer `suites` avant les tâches longues | Elle échoue en trois à quatre minutes | Quatre minutes de plus sur un contrôle vert, presque tout le calcul évité sur un contrôle rouge |
| Capturer Chromium et WebKit en même temps | `material-screen-matrix-e2e.mjs` les traite l’un après l’autre et accepte déjà `UI_ENGINE` | Environ 40 minutes de calcul en moins. À garder seulement si les images restent identiques sur trois essais |

Ces quatre changements mènent vers 20 minutes. Pour descendre plus bas, deux autres viennent ensuite :

- **Découper toutes les tâches de plus de 7 minutes**, Vitest avec couverture et jeu empaqueté compris. La simulation donne 16 à 20 minutes avec 20 machines et 10 à 13 minutes avec 40. Le forfait GitHub Pro, qui passe de 20 à 40 tâches, ne devient utile qu’après ce découpage. Son achat revient à Franky.
- **Ne pas rejouer les écrans quand le jeu servi est identique.** Sur 55 pull requests ouvertes, une dizaine ne change que des documents, des tests ou des scripts. Comparer le contenu construit de `web/`, l’archive du moteur, les données et les outils de capture avec un contrôle vert. Si tout est identique, garder seulement `suites` et la couverture. Au moindre doute, tout rejouer. Le contrôle complet reste obligatoire avant chaque publication.

Choisir les écrans un par un ne fait presque rien gagner aujourd’hui. Le jeu charge tous ses modules au démarrage : sur ces 55 pull requests, un module modifié fait rejouer 132 ou 133 écrans sur les 133 étudiés. Ce choix deviendra utile quand les écrans React seront chargés à la demande.

Les images de référence sont déjà réutilisées quand rien ne les a changées. Le premier contrôle après un changement large les reprend toutes : il double le temps des comparaisons.

## Essayer le jeu sur un iPhone simulé

Playwright couvre Chromium et WebKit. L’iPhone simulé montre en plus l’encoche, les barres de Safari, la rotation et le vrai toucher. Il ne sert pas à refaire tous les tests.

- **Où :** `.github/workflows/iphone-simulator.yml`, sur un Mac de GitHub, après une publication réussie. Il ne la retarde pas.
- **Quoi :** `work/browser-tests/iphone-simulator.mjs`. Il pilote Safari avec `safaridriver`, sans script dans la page.
- **État :** l’essai passe depuis le 24 décembre 2026. Il lance une partie, ouvre la ville et le menu, finit un tour et tourne l’écran. Il ne joue pas encore de combat.
- **Sur le Mac du propriétaire :** aucun son. Servir une copie du jeu dont la sortie audio reste suspendue, vérifier le silence, puis éteindre le simulateur. Les boutons de volume ne suffisent pas.
- **Limite :** un simulateur ne remplace pas un vrai iPhone pour la vitesse et la mémoire.

## Mesurer trois lots avant de changer de forfait

Comparer un petit test de branche, un contrat DOM et un parcours avec le vrai moteur. Les durées de CI et les attentes de quota se comptent séparément. Noter les valeurs absentes comme inconnues. Garder les dépenses privées hors du dépôt partagé.

| Mesure par lot accepté | Utilité |
| --- | --- |
| SHA, effort, modèle, outil, cas ajoutés et validation finale | Comparer des travaux de difficulté voisine |
| Temps de rédaction, correction, revue, CI et attente de quota | Déterminer ce qui allonge réellement le calendrier |
| Entrées hors cache, entrées en cache, sorties, coût réellement débité | Comparer le coût complet, reprises comprises |
| Rejets, retours en correction et écarts découverts après validation | Décider si la délégation vaut le temps de revue |

Coût API en USD = somme, par tranche horaire, des trois volumes en millions multipliés par leurs tarifs respectifs. Le coût par lot accepté inclut tous les essais. Comparer le surcoût d’un changement de forfait au temps perdu faute de quota. Une attente de CI ne se résout pas en achetant davantage de tokens.

## Documentation des outils

[Modèles Codex](https://learn.chatgpt.com/docs/models) · [Quotas Codex](https://learn.chatgpt.com/docs/pricing) · [Effort Claude Code](https://code.claude.com/docs/en/model-config) · [Intégration DeepSeek dans OpenCode](https://api-docs.deepseek.com/quick_start/agent_integrations/opencode/) · [Sélection du modèle](https://opencode.ai/docs/models/) · [Permissions OpenCode](https://opencode.ai/docs/permissions/) · [DeepSeek Harness](https://www.deepseek.com/en/harness/) · [Tarifs DeepSeek](https://api-docs.deepseek.com/quick_start/pricing/) · [Effort DeepSeek](https://api-docs.deepseek.com/guides/thinking_mode/) · [Cache](https://api-docs.deepseek.com/guides/kv_cache/)

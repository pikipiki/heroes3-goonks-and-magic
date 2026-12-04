# Audit progressif des commentaires et contrôle de nouveaux ajouts

Cette exigence complète le [plan](plan.md) et les [portes qualité](quality-gates.md). La décision est consignée dans [ADR 0001](../adr/0001-comment-policy.md). Le skill canonique du dépôt est [delete-comment](../../.agents/skills/delete-comment/SKILL.md), avec points d’entrée Claude et Cursor. Dans les clients qui découvrent les skills, employer `/delete-comment` ou `$delete-comment` selon leur syntaxe ; sinon faire lire explicitement ce fichier canonique. Le chargement effectif des commandes natives de chaque client reste à vérifier.

## Classification et traitement

| Catégorie | Critère à vérifier | Action du lot |
| --- | --- | --- |
| Tautology | Répète ce qui est déjà visible dans le code | Supprimer le commentaire |
| Excuse | Justifie un contournement encore présent | Créer ou rapprocher une issue de correction, puis supprimer le commentaire |
| Stale | Décrit des faits ou une implémentation devenus faux | Vérifier les sources et l’histoire, puis supprimer |
| Decision Record | Justifie une décision importante et non évidente | Vérifier et transférer dans un ADR, maintenir un lien fichier/symbole dans l’index d’audit, puis supprimer |

Un commentaire doit être lu dans son contexte avant classement. Les licences et directives d’outils ne deviennent pas des tautologies par défaut ; les annotations JSDoc de sources JS peuvent intervenir dans le contrôle de types. Les préserver tant que leur retrait n’est pas démontré sûr. Une exception est motivée par emplacement et empreinte, pas par un dossier entier.

Le code de compatibilité n’est pas nécessairement un hack. Une Excuse n’est retenue qu’après examen de son implémentation, du risque et des alternatives. L’issue donne un défaut vérifiable et un critère d’acceptation ; si GitHub est inaccessible, le brouillon reste signalé comme non publié. Aucun défaut ni résultat de test n’est inventé pour justifier une suppression.

## Réduction progressive et lint

`scripts/check-comments.mjs` est un contrôleur de lint autonome, déjà raccordé à GitHub Pages par ce lot. Il utilise le parseur `@babel/parser` présent dans le lockfile, sans ajout de dépendance ni modification des sources existantes. Une erreur de parsing échoue au lieu d’exclure silencieusement le fichier.

Le périmètre inclut les sources JS/JSX/TS/MTS/CTS suivies dans `web`, `src`, `scripts`, `tests`, `test`, `work/browser-tests`, `docs`, et les scripts à la racine. Les fichiers non suivis, ignorés, le moteur natif, les XML Qt et les artefacts `outputs` ne sont pas analysés. Leur statut est explicite et ne valide pas leur absence de commentaires. La même commande d’inventaire peut lire un autre dépôt avec `--root` sans y écrire.

La référence [comment-baseline.json](comment-baseline.json) autorise les commentaires déjà présents, par chemin et empreinte exacte du contenu avec multiplicité. Le contrôle refuse un ajout, une modification, une duplication ou le déplacement d’un commentaire vers un nouveau fichier. Une suppression exige également la réduction de la référence pour ne pas permettre sa réintroduction ultérieure. La CI compare la référence au commit avant le push ; seul le premier ajout de ce contrôle est une initialisation explicite.

```sh
node scripts/check-comments.mjs inventory
node scripts/check-comments.mjs check
node scripts/check-comments.mjs shrink
node scripts/check-comments.mjs check --base <SHA_COMPLET_AVANT_LE_LOT>
node --test tests/comment-ratchet.test.mjs
```

`shrink` réduit la référence seulement si aucun ajout n’est détecté. `init` sert au premier enregistrement, échoue si une référence existe et ne doit pas servir à remettre le compteur à zéro. L’intégration comme règle nommée dans le futur ESLint de P01 réutilisera ce contrat ; elle ne remplace pas le contrôle autonome déjà actif en CI.

Ce contrôle n’efface rien et ne valide pas la qualité sémantique d’un commentaire conservé. Le premier nettoyage reste soumis aux portes G0 à G5. Les workflows de génération, empreintes des preuves, licences et annotations de types sont examinés avant tout changement. Ne pas désactiver le contrôle pour accepter un commentaire nouveau, même si le total global baisse.

## Commentaires C++ du code ERA

La même politique s'applique au C++ propre au projet : `work/vcmi-wasm/lib/era`, `server/era` et `test/era` (`.h`, `.hpp`, `.cpp`, `.cc`). Le code VCMI amont reste hors périmètre. On y applique les mêmes catégories Tautology, Excuse, Stale et Decision Record, le même passage par un ADR ou une issue, et le même nettoyage progressif sous tests.

`scripts/check-cpp-comments.mjs` reprend le cliquet JS. Son analyseur lexical (`scripts/cpp-comment-scan.mjs`) ignore les marqueurs placés dans les chaînes, les caractères, les chaînes brutes `R"(...)"` et les séparateurs de chiffres `16'777'216`. Il prend en compte les commentaires `//` prolongés par `\`. La référence [cpp-comment-baseline.json](cpp-comment-baseline.json) autorise les commentaires existants, par chemin et empreinte avec multiplicité : 1 474 commentaires dans 311 fichiers, sur 347 sources au 4 décembre 2026. Un ajout, une modification ou un doublon est refusé. Une suppression doit aussi retirer l'entrée de la référence avec `shrink`. Les directives d'outils (`NOLINT`, `clang-format off`, `cppcheck-suppress`, licences) sont comptées à part dans `toolingLines` et ne deviennent pas des tautologies par défaut.

```sh
node scripts/check-cpp-comments.mjs inventory
node scripts/check-cpp-comments.mjs check
node scripts/check-cpp-comments.mjs shrink
node scripts/check-cpp-comments.mjs check --base <SHA_COMPLET_AVANT_LE_LOT>
```

Le hook pré-commit exécute `check`. Le workflow `C++ Quality Gate` exécute `check --base` avec le commit précédant le push, et refuse toute référence qui grossit.

## Estimation de lignes

Les chiffres mesurés et leur périmètre sont consignés dans le relais P00-03. Le script distingue : nombre de commentaires, lignes distinctes concernées, lignes entières sans code et lignes mixtes. Les chaînes de texte, URLs et expressions régulières ne sont pas comptées comme commentaires.

Les lignes entières constituent un plafond brut de réduction des sources après revue ; les commentaires mixtes retirent du texte mais pas forcément une ligne. Les décisions déplacées dans des ADR ne sont pas une économie équivalente de lignes du dépôt. Les candidats techniques repérés par motifs sont des indications à confirmer, pas des classifications sémantiques validées.

## Lots prévus

- P01-07 : audit détaillé du périmètre et correspondances commentaire/catégorie/symbole, licences et directives ; aucune suppression avant caractérisation.
- C01 : tautologies et commentaires périmés par petit groupe vérifié ; référence réduite dans le même commit.
- C02 : contournements examinés, issues dédupliquées, défauts et résultats explicités ; corrections fonctionnelles séparées.
- C03 : décisions transférées en ADR et index par fichier/symbole maintenu ; justifications de compatibilité préservées.
- C04 : fermeture du reliquat narratif, exceptions techniques explicites, extension éventuelle du contrôle à d’autres langages après inventaire adapté.

À chaque lot, documenter le nombre audité par catégorie, les lignes réellement retirées, les ADR et issues créés, les contrôles exécutés et les commentaires restant à examiner. Aucun audit de tous les commentaires n’est annoncé comme accompli par le seul inventaire automatique.

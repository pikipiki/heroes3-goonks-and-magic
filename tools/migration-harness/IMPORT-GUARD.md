# Garde indépendante d'import et de périmètre (candidat générique)

Ce contrôle s'exécute dans le runner de validation **sans clé API**, jamais dans le processus qui effectue une requête DeepSeek. Il utilise l'AST du compilateur TypeScript 5.9.3 déjà épinglé par `tests/quality/package.json`. Il ne charge, n'évalue ni n'exécute aucune source candidate, ne résout aucun package via `require` et ne contacte aucun réseau. Le seul `require` du CLI charge le compilateur de confiance, installé dans le checkout de validation.

## Intégration proposée

Copier les fichiers `import-guard*.mts` et `import-guard*.mjs` dans `tools/migration-harness/` avec leur dépendance `src/browser/required-value.mts` au même chemin relatif depuis la racine du lot candidat. Installer uniquement les dépendances épinglées du checkout qualité sur le runner, puis exécuter ces commandes depuis la racine du dépôt avec Node 22.18 ou plus récent.

```sh
node tests/quality/node_modules/vitest/vitest.mjs run --config tests/quality/vitest.config.mts --project node --maxWorkers=1 tests/quality/import-guard.test.mts tests/quality/import-guard-cli.test.mts tests/quality/import-guard-envelope.test.mts
node tools/migration-harness/import-guard-cli.mts < "$RUNNER_TEMP/envelope.json"
```

L'enveloppe JSON **est construite par un contrôleur de confiance**, après validation stricte de la réponse du modèle et contrôle SHA du checkout. Le modèle ne fournit ni `manifest`, ni `tracked`, ni aucune permission. Schéma :

```json
{
  "manifest": {
    "tracked": ["src/source.mjs", "src/support.ts"],
    "writes": [
      {
        "path": "src/source.mts",
        "baseline": {
          "path": "src/source.mjs",
          "sha256": "<empreinte SHA-256 exacte des octets UTF-8 d'origine>",
          "text": "import { value } from 'pkg'; export const result = value;"
        },
        "allow": [{"kind": "type", "specifier": "pkg/types"}]
      }
    ]
  },
  "candidates": [{"path": "src/source.mts", "text": "<sortie exacte du modèle>"}]
}
```

- `tracked` est l'ensemble **des seuls fichiers pertinents, réguliers, sans symlinks** du SHA de départ, et non l'intégralité des noms de données/assets du dépôt. Le constructeur de confiance doit vérifier l'arbre Git et fournir le périmètre de résolution voulu. Chemins ASCII canoniques, pas d'alias `#`, ni URL, ni query/hash, ni segments système, ni casse ambiguë.
- `writes` doit être exactement le write set déjà approuvé du lot durable. Pour un nouveau fichier, `baseline: null` est un acte explicite du contrôleur et exige toutes les permissions d'import requises ; impossible de le choisir pour masquer un fichier déjà suivi. Un fichier suivi ne peut être écrasé par une autre baseline.
- `allow` ajoute seulement une permission exacte `(kind, specifier)` (`type`, `static` ou `dynamic`). Le contrôleur ne les construit pas depuis la sortie IA. Les entrées type-only supplémentaires doivent être relues et provenir de dépendances déjà autorisées et installées. Les imports de runtime de la baseline ne sont pas supprimés, renommés ni convertis en import type ou import dynamique. Un déplacement qui modifie leur destination réelle est bloqué et nécessite un lot explicitement requalifié.
- `import type` / `export type` au niveau de la déclaration, `import()` en position de type et références JSDoc sont type-only. Une clause `import { type X }` ou `export { type X }` sans `type` au niveau de la déclaration reste **runtime par prudence**, car certains réglages TypeScript peuvent conserver un `import {}`/`export {}` et donc un effet de bord. Aucun changement de sémantique silencieux.
- Imports relatifs canoniques : `../` autorisé uniquement tant qu'il reste dans le périmètre du dépôt ; une destination doit correspondre à un unique chemin suivi ou écrit. Les remplacements d'extensions usuels (`.js` → `.ts`, `.mjs` → `.mts`, etc.) ne s'acceptent qu'en l'absence d'ambiguïté. Les modules bare sont liés aux permissions exactes de la baseline ou du contrôleur ; les modules Node `node:` sont aussi vérifiés sur la liste des built-ins du runtime.
- Le parseur refuse les import equals/CommonJS, import/export avec attributs non revus, imports dynamiques non littéraux, références triple slash, module ambient externe, certains loaders usuels (`require`, `eval`, `Function`, `createRequire`, Worker, `importScripts`, modules `node:module`/`node:vm`, etc.). Il bloque aussi plusieurs formes d'accès indirect explicites. Une partie de ces refus est volontairement conservatrice et ne justifie jamais une escalade du modèle ; faire qualifier les cas de politique avant relance.
- Sortie succès : `{"ok":true,"files":[{"path":"...","sha256":"...","imports":2}]}`. Échec : code non nul, stderr fixe sans contenu candidat. Le contrôleur doit comparer les empreintes des fichiers exacts au candidat reçu, puis attacher cette preuve au SHA, aux hashes des entrées, à l'empreinte du manifeste et à la réservation. Le rapport n'est pas auto-authentifiant.

## Limites importantes

La conservation des imports compare des ensembles `(kind, specifier, cible)`, pas l'ordre, le nombre d'occurrences ni les noms de symboles ; les tests doivent établir ces comportements. Ce n'est **pas** un sandbox, un détecteur de malware, un resolveur de packages TypeScript/Node complet ni une preuve sémantique. Les alias, appels indirects/obfusqués, effets de bord, écritures réseau/FS ou mécanismes non reconnus restent possibles. Les noms de modules bare autorisés ne prouvent pas la présence d'un package compatible. Le contrôleur doit vérifier le lock et le périmètre des dépendances autorisées, l'intégrité de la base, la régularité des chemins à l'ouverture, les collisions et symlinks réels, la résolution TypeScript stricte, les diagnostics et les tests. Les tests exécutent du code candidat uniquement dans un runner isolé sans secrets ni droit d'écriture sur la branche principale, avec permissions réseau et fichiers restrictives. Ne jamais ignorer une mesure manquante ou assimiler un refus de politique à une erreur sémantique du modèle. La preuve de write set ne couvre pas une mutation lors de l'exécution des tests : comparer le checkout propre avant/après et borner les écritures. Les JSON en entrée doivent provenir du contrôleur après son décodage strict (dont clés dupliquées), pas du modèle brut.

## Mesure

8 tests Node synthétiques, couvrant de multiples constructions (type-only, side-effects, dynamique, JSDoc, unknown/escape/ambiguous, loader, colliding writes, baseline tamper, création et déplacement). Résultat local ciblé : 8/8, moins d’une seconde, aucun appel API, aucun test lourd ou fichier de dépôt modifié. Une nouvelle qualification distante reste requise après intégration du candidat.

Le contrôle de la commande TypeScript combine les processus Node réels et
la mesure directe par Vitest avec entrée découpée. Les 12 cas de la commande
donnent 58 assertions identiques sur les deux versions. La couverture locale
de la commande atteint 100 % des lignes, instructions, fonctions et branches.
Les chemins .mjs du jeu de données synthétique de child-coverage-merge restent
réservés aux scripts JavaScript sans transformation. Une qualification
distante reste nécessaire.

# ADR 0003 : données du moteur vérifiées avec Zod

Statut : pilote sur l’état du combat, 24 décembre 2026.

## Décision

- Un schéma Zod décrit chaque donnée reçue du moteur, dans `src/browser/engine/`. Le type TypeScript s’en déduit. Il n’est pas écrit une seconde fois.
- `schema-runtime.d.mts` liste les seules fonctions de `zod/mini` servies au navigateur. `build:ui` en fait `web/engine/schema-runtime.mjs`, comme les paquets de MUI. Ce fichier n’est pas suivi par Git.
- `schema.mjs` coupe la compilation de code (`jitless`) avant le premier schéma. Un schéma importe ses outils depuis ce module, jamais depuis `schema-runtime`.
- Un champ inconnu est accepté. Une valeur inattendue est signalée une fois par `reportError`. La partie continue. Les parcours Playwright échouent, car ils refusent les erreurs de page.
- L’état reçu n’est ni copié ni modifié : le résultat de Zod ne sert qu’au contrôle.
- `sendState`, dans les tests, transmet l’état en JSON comme le moteur. Un champ `undefined` y devient absent.

## Mesures

| Mesure | Résultat |
| --- | --- |
| Poids servi | 5,5 Ko compressés pour Zod et 1,1 Ko pour le schéma |
| État de combat de 37 Ko, 14 troupes, 165 cases | 0,09 ms dans Chromium et 0,11 ms dans WebKit sur le Mac |
| Même état, processeur ralenti six fois | 0,55 ms, à comparer aux 16 ms d’une image |
| États réels enregistrés dans le dépôt | 2 011 vérifiés, aucun refusé |

Le pilote a trouvé un champ jamais envoyé, `canHealOrBuff`, et huit tests fondés sur un état impossible.

## Suite

Décrire l’état écran par écran au moment de sa conversion, puis les sauvegardes, les réglages et les messages du réseau. Retirer alors les contrôles écrits à la main.

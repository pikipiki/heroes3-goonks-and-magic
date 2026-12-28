# Lot 2 — migration de la bibliothèque UI

Codex, 28 décembre 2026. Préparation sur `migration/p05-ui-261228`, base
`19956cb87261929763a57fc0d79934d1294828c5`. Aucun nouvel appel DeepSeek.
Checkpoint préventif, compteur de contexte non exposé. 26 fichiers restent
sur 35 dans cette branche et 28 dans la publication du lot 1.

## Lot 1

Le [relais précédent](SESSION-2026-12-28-conversion-35.md) consigne la
[qualification exacte](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52350997457).
Le [workflow Pages](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52358120600)
vérifie le commit poussé sur `main`. L’essai Safari automatique reste à
suivre avant clôture. Corriger ou annuler une éventuelle régression de
publication dès sa détection.

## Dock et façade

- Réutilisation des ports DeepSeek relus dans `fe057887` et `cecdf8c9`.
  Les blobs JavaScript d’origine sont identiques à ceux de ces candidats.
- `src/browser/ui/action-dock.mts` et `src/browser/ui/components.mts`
  produisent les modules servis aux deux URL `web/ui/` d’origine. Les
  déclarations remplacées sont retirées.
- La façade sans instruction exécutable relève du contrôle structurel.
  L’analyseur repris de `6c309025c` contrôle les AST de la source et de la
  sortie. L’identité des exports reste vérifiée dans Vitest.
- `pnpm --dir tests/quality run check:types` passe, émission comprise.
  69 tests ciblés passent. Le dock, l’analyseur de façades et le registre
  atteignent 100 % aux quatre mesures. Comparaisons visuelles, qualification
  complète, Pages et Safari du lot 2 restent à exécuter.

## Suite

Confirmer Pages et Safari pour le lot 1. Préparer `material-components.mjs`,
`render.mjs` et `screen.mjs`, puis `src/ui`, par fichier. DeepSeek écrit
avec les usages et les types dans le plafond de 5 USD. Codex garde
`services.jsx` et `runtime.mjs` et relit chaque diff. Restent 21 des 23
fichiers UI, puis les lots mobile et démarrage. Supprimer `src/ui` après
migration de ses consommateurs.

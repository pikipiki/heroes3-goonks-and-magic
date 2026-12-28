# Lot 2 — migration de la bibliothèque UI

Codex, 28 décembre 2026. Préparation sur `migration/p05-ui-261228`, base
`19956cb87261929763a57fc0d79934d1294828c5`. Checkpoint préventif, compteur de contexte non exposé. 25 fichiers restent
sur 35 dans la branche empilée et 28 dans la publication du lot 1.
Un nouvel appel DeepSeek, 0,002216568 USD au tarif plafond, réglé.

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

## Façade Material UI native

- La [première exécution](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52359680518)
  a refusé la lecture du blob du registre avant toute réservation. La
  [relance](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52359919910)
  a utilisé la lecture Git éprouvée et réglé une seule requête.
- Les réexports de valeurs du candidat sont conservés. Le contrôle
  d’imports refusait la forme des réexports de types seuls. Codex a
  corrigé ces imports, vérifié le même contrôle et complété les
  déclarations des signatures existantes. Le contrôle structurel accepte
  les réexports locaux de types dans la source TypeScript. Les réexports
  publics émis conservent exactement leurs noms, sources et ordre.
  Aucun appel de correction.
- Le résolveur de test conserve l’URL d’amorçage et résout la sortie
  générée. Le code de scène exige les nœuds déjà requis par le montage.
- Types stricts, 40 tests ciblés et 45 tests de registre et façade.
  100 % aux quatre mesures pour le résolveur, les contrôles de scène et
  l’analyseur de façades. Qualification commune du lot 2
  et publication à venir.

## Suite

Confirmer Pages et Safari pour le lot 1. Préparer
`render.mjs` et `screen.mjs`, puis `src/ui`, par fichier. DeepSeek écrit
avec les usages et les types dans le plafond de 5 USD. Codex garde
`services.jsx` et `runtime.mjs` et relit chaque diff. Restent 20 des 23
fichiers UI, puis les lots mobile et démarrage. Supprimer `src/ui` après
migration de ses consommateurs.

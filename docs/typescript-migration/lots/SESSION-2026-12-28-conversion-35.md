# Conversion des 35 fichiers P04, P05 et P07

Codex, 28 décembre 2026. Lot 1 prêt pour la qualification. 28 fichiers restent sur 35 sur la branche de travail.
Checkpoint préventif, compteur de contexte non exposé. Aucun appel DeepSeek.

## Base et vérifications

- Branche `migration/p04-p05-p07-261228` créée dans un checkout séparé depuis
  `origin/main` à `6605728774a13db24b905759b63ad4397ebfb043`.
- `essai/deepseek-harness` conservée. Les 91 fichiers ont été archivés dans
  `backup/essai-deepseek-261228` au commit `c382b904`, après audit Gitleaks
  sans alerte. Le contrôle UI refuse une story héritée dans cette archive.
- [Relais Circuit A](https://github.com/pikipiki/heroes3-goonks-and-magic/blob/a5eeaf28ab4d2d3f40042b2a83dcecaeafff3327/docs/typescript-migration/lots/SESSION-circuit-a.md).
  [Qualification de la base](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52332330812),
  [Pages](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52336144737)
  et [Safari](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52339605535).
- Les portes G0 à G5 sont documentées dans
  [le relais commun](PORTES-validation-commune-2026-12-23.md).

## Lot 1 — catalogues

Les sept générateurs existants écrivent désormais sous `generated/web`. Les
sept sorties sont identiques octet pour octet à celles de `66057287`. Les
déclarations TypeScript et les URL publiques existantes restent utilisables.
Le registre de couverture suit les chemins de stockage, celui des parcours
conserve les URL. Le linter reconnaît uniquement ces sept catalogues en plus
des sorties du compilateur TypeScript et refuse un doublon dans `web`.

- `pnpm --dir tests/quality run check:types` passe.
- 28 tests Vitest ciblés et 23 tests Node passent.
- `bash tests/quality/preflight-lot.sh run coverage` passe : 7 tests, 100 %
  aux quatre mesures. Trois modules à export de données seul ont zéro
  instruction instrumentable selon V8. Le contrôle charge leurs exports.
- `node tests/quality/scope-reconcile.mjs` valide le registre sans rapport.
- Les générateurs des portraits de héros et des icônes de sorts reproduisent
  à l’identique leurs sorties. Les cinq autres n’ont pas été relancés ici.
- La copie de préparation publique sert les sept fichiers sous leurs noms
  antérieurs, octet pour octet.
- [PR 236](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/236),
  candidat `ccf625606e8c011d2ee362b2e3a69b2ba9652013`.
- [Précontrôle GitHub](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52349643379)
  vert, y compris les quatre tâches de couverture et le rapprochement.
- [Qualification complète](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52350997457)
  verte au troisième passage sur le même SHA, après relance de deux tâches
  seulement. Storybook WebKit a d’abord échoué sur la visibilité du menu
  puis est passé. Le parcours de revanche locale est d’abord resté sur la
  carte après l’ordre de déplacement puis a passé sur la relance moteur.
  La story ciblée passe aussi en local (2 tests).
- L’artefact authentifié recense 1 017 fichiers mesurés à 100 % aux quatre
  mesures. Les comparaisons sont vertes, dont les médias de campagne.
- Ce commit épingle l’artefact de couverture de la qualification pour Pages.
  Le [workflow Pages](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52358120600)
  a publié et vérifié `19956cb8`. Les sept catalogues publics correspondent
  chacun octet pour octet à la sortie suivie. L’[essai Safari automatique](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52361778284)
  reste en cours.

## Suite

Suivre Pages et son essai Safari automatique sur le commit publié.
Consigner les résultats avant le lot 2. Le point d’entrée conserve le plan des quatre lots.

## Préparation du lot 2

Les blobs de départ de `web/ui/action-dock.mjs` et `web/ui/components.mjs`
correspondent exactement aux entrées des ports DeepSeek déjà relus, commits
`fe057887` et `cecdf8c9`. Vérifier leurs usages et contrôles sur la base
courante pour réutiliser ces ports sans nouvel appel. Le rendu a changé
depuis le port partiel `2bc28308` et exige un contrat à jour.

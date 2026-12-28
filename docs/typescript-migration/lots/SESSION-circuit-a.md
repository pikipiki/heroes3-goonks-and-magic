# Circuit A nocturne, P04, P05 et P07

## Groupe proposé

Modules spell-picker-filter, skill-tree-children, evolution-display-tier, recruitment-roster-columns. Les sources Flash, les verdicts de comportement et les reçus sont dans [le rapport authentifié](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52270385279). Les diffs ont été relus. Prochaine action, précontrôle avec ces écrans, qualification complète sur le code exact, publication Pages et vérification Safari. Compteur Codex non exposé ici.

Le premier précontrôle a signalé quatre modules sans parcours associé, un identifiant trop court et une référence de lisibilité à diminuer. Le groupe rattache chacun à ses parcours, renomme le paramètre sans changer son usage et réduit la référence de 2 à 1. Le code de cet arbre ne change pas de comportement.

Le registre des parcours conserve sa mise en forme d’origine. Les données de la fiche sont identiques au contrôle ciblé à dix tests.

## Qualification complète

La [qualification](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52277748281) passe sur le code exact `9a81b4facc031075f4a4c794552d5e272905a4df`. La preuve de couverture est épinglée. Pages et Safari doivent confirmer la publication.

## Groupe proposé

Modules building-prerequisite-key, upgrade-confirmation-disabled, battle-initiative-chip, market-trade-options, kingdom-ranking-player. Les sources Flash, les verdicts de comportement et les reçus sont dans [le rapport authentifié](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52270385279). Les diffs ont été relus. Prochaine action, précontrôle avec ces écrans, qualification complète sur le code exact, publication Pages et vérification Safari. Compteur Codex non exposé ici.

Les cinq extractions sont rattachées aux parcours de construction, évolution,
combat, marché et classement. Le [rapport Pro du marché](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52271734524)
valide le code exact. Le séparateur demeure la constante de l’appel existant.
Cette PR prend la première comme base en attendant sa publication. Le
précontrôle puis la qualification suivront sur le commit intégré à main.

Les 14 tests ciblés de comportement et de rattachement passent. Le rapprochement du registre des fichiers passe aussi.

Le deuxième groupe est intégré à la base publiée du premier. Les contrôles portent sur ce commit.

## Qualification complète

La [qualification](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52282312923) passe sur le code exact `ed4b81ec0aa60ace4372f4c527257fd6d9ae71df`. La preuve de couverture est épinglée. Pages et Safari doivent confirmer la publication.

## Référence visuelle et publication en parallèle

La qualification 52282312923 a choisi 13fa7dc5f, tandis que Pages
52287766466 a choisi aea8b127a. Les deux utilisent la dernière publication
réussie à leur démarrage. La qualification attend maintenant une
publication Pages déjà active avant de déterminer seulement sa référence
visuelle. Les autres contrôles continuent. Si cette publication échoue ou
dépasse l’attente, la sélection garde la dernière publication réussie.
Les comparaisons et les seuils restent identiques.

La qualification 52293118264 a attendu jusqu’au succès de Pages. Deux
secondes après ce succès, la liste filtrée renvoyait encore l’ancien
déploiement. La tâche vérifie désormais que la liste des déploiements
réussis a enregistré la publication observée avant de choisir la
référence dynamique. Aucun SHA de référence n’est épinglé.

## Ouverture de session Safari vérifiée sur l’iPhone GitHub

Le témoin 52295532429 a demandé une deuxième session après une coupure
locale, pendant que la première préparait encore WebDriverAgent.
La variante 52300241130 a terminé toutes les vérifications avec une
seule demande. La tâche est passée de 25 min 42 s à 21 min 20 s.
Le temps avant le bouton New adventure reste de l’ordre de huit minutes.
La simulation locale confirme un seul lancement en cas de coupure et
quatre tentatives possibles après refus HTTP explicite.

## Qualification complète

La [qualification](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52307628576) passe sur le code exact `5acfbd0ddf4c3ba8bb44c193927ea1f812527cea`. La preuve de couverture est épinglée. Pages et Safari doivent confirmer la publication.

## Groupe P05 intégré pour qualification

Modules building-prerequisites-visible, building-prerequisite-variant, building-construction-disabled, evolution-card-disabled. Diffs relus et résultats des contrôles ciblés et de la relecture dans [Circuit A](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52327116793). La branche d’intégration reçoit un précontrôle et une qualification commune avant publication et vérification Safari.

## Inventaire de la série 20

Sur le commit publié `b808b326a`, le périmètre simple contient vingt
expressions à propriétaire unique en P05. P04 et P07 n’ont pas de candidat
simple sur cette base. Les candidats déjà en ligne sont exclus du compte.

| Phase | Candidats au départ | Fichiers mis à part |
| --- | ---: | ---: |
| P04 | 0 | 9 |
| P05 | 20 | 23 |
| P07 | 0 | 3 |

P04 conserve à part `web/mobile.mjs` et `web/mobile-viewport.mjs` qui
touchent plusieurs écrans. Les sept fichiers de catalogues et ressources
concernent les médias et films de campagne, profils de combat, portraits
HD et héros, icônes de sorts et graphismes de ville.

P05 conserve la partie commune ou restante des 18 fichiers manuels de
`src/ui`. Cela comprend le thème, les contrôles partagés, les composants
de plusieurs écrans et, dans `game/services.jsx`, le stockage et les
sauvegardes. Les cinq fichiers manuels de `web/ui` restent à part
(`action-dock`, `components`, `material-components`, `render`, `screen`).

P07 conserve `web/engine-startup.mjs` (moteur et réseau),
`web/coi-serviceworker.js` (code tiers et réseau), et
`web/temporary-startup.mjs` (données de démarrage du moteur).

## Lot réel et décisions de relecture

[Rapport Circuit A et reçus](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52327116793).
Six vagues de trois, une de deux. Aucune panne de transport. Les 42 appels
ont des reçus, dont 24 Flash et 18 Pro. Coût confirmé 0,072757892 USD
pour 33 562 jetons d’entrée et 52 263 de sortie. Dix-sept candidats ont
passé la relecture du circuit. Seize passent à l’intégration.

- `skill-tree-known-ids` et `kingdom-ranking-metric` sont arrêtés après
  deux corrections chacun. La validation de pureté a rejeté leurs
  expressions, avec le même diagnostic à trois reprises.
- `kingdom-ranking-metric-tab` reste à relire. Pro a fourni un exemple
  sans différence de résultat. Le contrôle automatique est passé.
- `battle-unit-subtitle` est écarté à la relecture du diff. Il ignore
  le séparateur reçu et imprime toujours le séparateur historique.

Aucun nouvel envoi après la série. La répétition du même blocage atteint
la limite. Le dépôt privé conserve le guide et la reprise du lot.

## Groupe P05 intégré pour qualification

Modules market-exchange-disabled, market-quantity-disabled, market-trade-selection, kingdom-ranking-player-options, kingdom-ranking-rank-label. Diffs relus et résultats des contrôles ciblés et de la relecture dans [Circuit A](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52327116793). La branche d’intégration reçoit un précontrôle et une qualification commune avant publication et vérification Safari.

## Groupe P05 intégré pour qualification

Modules creature-ability-key, recruitment-creature-disabled, hero-hire-disabled, hero-hire-inspection-tab. Diffs relus et résultats des contrôles ciblés et de la relecture dans [Circuit A](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52327116793). La branche d’intégration reçoit un précontrôle et une qualification commune avant publication et vérification Safari.

## Groupe P05 intégré pour qualification

Modules skill-tree-subtitle, battle-action-disabled, battle-result-stats-label. Diffs relus et résultats des contrôles ciblés et de la relecture dans [Circuit A](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52327116793). La branche d’intégration reçoit un précontrôle et une qualification commune avant publication et vérification Safari.

Le premier précontrôle a couvert les seize modules et les écrans. La tâche suites a demandé deux lignes vides, une condition nommée et la réduction de 7 à 6 dans la référence de lisibilité historique. Ces corrections préservent les mêmes résultats. Le précontrôle reprend sur ce commit.

## Qualification commune du lot P05

[Contrôle complet](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52332330812) vert sur `cad21a2b596f3a2b831c0c1d5abd98912c3a65ae`. La preuve de couverture est épinglée. Pages et Safari doivent confirmer le lot.

## Publication vérifiée

Les PR [#232](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/232), [#233](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/233), [#234](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/234), [#235](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/235) ont été réunies dans une qualification exacte. 16 modules en ligne sur `6605728774a13db24b905759b63ad4397ebfb043`. Le rapport Safari authentifié couvre le portrait et le paysage.

Lors du premier essai, le pilote du simulateur a renvoyé une erreur XCTest de démarrage de Safari avant le parcours. La tâche seule a été rejouée sur le même commit publié.

- [preflight](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52330985079) : 7 min 17 s.
- [qualification](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52332330812) : 19 min 57 s.
- [pages](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52336144737) : 19 min 13 s.
- [safari](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52339605535) : 33 min 10 s.
- [Circuit A](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52327116793) : 14 min 03 s.

Modules en ligne : `building-prerequisites-visible`, `building-prerequisite-variant`, `building-construction-disabled`, `evolution-card-disabled`, `market-exchange-disabled`, `market-quantity-disabled`, `market-trade-selection`, `kingdom-ranking-player-options`, `kingdom-ranking-rank-label`, `creature-ability-key`, `recruitment-creature-disabled`, `hero-hire-disabled`, `hero-hire-inspection-tab`, `skill-tree-subtitle`, `battle-action-disabled`, `battle-result-stats-label`.

Les quatre candidats différés restent listés ci-dessus. Aucun nouveau lot après le même blocage répété. Le contrôle de pureté et les seuils restent actifs. Les fichiers de travail du propriétaire restent dans leur branche.

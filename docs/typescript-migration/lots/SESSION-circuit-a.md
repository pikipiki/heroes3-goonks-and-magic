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

## Bilan publié de la reprise

Les PR 229 et 230 sont fusionnées. Les neuf modules P05 sont publiés.

| Groupe | Qualification | Pages et Safari |
| --- | --- | --- |
| `aea8b127ad35834b790271ca6e32dfe9bc6f5eec` | [102 tâches réussies](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52277748281) | [Pages](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52280982398) et [Safari](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52284155234) |
| `592a210951a02ae028fd32530a14eaae8127f203` | [102 tâches réussies](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52282312923) | [Pages](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52287766466) et [Safari](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52295532429) |

Le circuit conserve Pro en streaming et la limite de dix
minutes, sans réflexion, avec 8 192 jetons. [Le diagnostic confirmé](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52271734524)
a reçu HTTP 200 à 0,502 s, un premier fragment à 0,512 s et un verdict stop
à 1,305 s. DeepSeek a mesuré 323 jetons d’entrée et 8 de sortie. Le
premier essai, avant ce réglage, a renvoyé HTTP 400 à 0,357 s sans reçu.

Les [relectures Flash et les cinq générations](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52270385279)
sont authentifiées. Le filtre de sorts a donné 48 résultats identiques
sur les données des deux appels du catalogue. Le signalement Flash sur le
séparateur du marché ne se reproduit pas avec l’unique argument du projet.
Pro a accepté le candidat exact. Aucun vrai défaut refusé. Les cinq
générations sont passées au premier envoi. Un renommage de paramètre et les
rattachements des parcours ont corrigé le précontrôle du premier lot.

Les 15 reçus de reprise totalisent 110 099 jetons et 0,037648464 USD.
Un premier essai sans reçu réserve encore 1,392230400 USD. Les trois
anciennes réservations de 4,201021440 USD restent ouvertes en l’absence
de relevé par appel. La prochaine migration part de la version Pages
et Safari indiquée dans la dernière ligne ci-dessus.

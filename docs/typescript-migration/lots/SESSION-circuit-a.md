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

## Mesure du démarrage Safari

Le témoin 52284155234 redémarre le simulateur lorsque sa fenêtre n’est pas
visible. Le journal relève 103 secondes pour ce second démarrage et 198
secondes entre la commande Xcode et la disponibilité de WebDriverAgent.
La branche d’essai ouvre la fenêtre au premier démarrage. Aucun changement de
parcours, de preuves ou de délais. Mesurer la durée du démarrage et vérifier
les mêmes contrôles sur le même jeu publié.

## Mesure du cache WebDriverAgent

La seconde variante garde le simulateur visible et réutilise la compilation
WebDriverAgent seulement si le cache correspond à l’architecture, à l’image
GitHub, au runtime, à Xcode et à la version épinglée de XCUITest. Exécuter
une fois sans cache puis avec cache sur le même site publié. Le téléchargement
du jeu et les assertions restent identiques. Aucun déploiement de cette branche.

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

## Clôture de la boucle de performance

La PR 231 est qualifiée dans [le contrôle complet](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52307628576), publiée par [Pages](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52315033529) et vérifiée par [Safari](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52319786810) sur `b808b326afe72d79525ebd7eb2df6eefdb6d8670`.

Pages a réutilisé les résultats du jeu empaqueté, des parcours moteur et
du gameplay classique du contrôle complet. La tâche du jeu empaqueté a
terminé en 5 min 44 s, contre environ 31 min à la publication précédente.
Les dix tâches Pages ont réussi.

La mesure GitHub du registre passe de 28,313 s à froid à 0,257 s à chaud
sur 1 098 événements. Le circuit peut lancer trois relectures Pro ou huit
Flash suivant les places et la marge. Une seule validation utilise la copie de
contrôle à la fois. Les réservations sont vérifiées avant les appels. La
preuve de parallélisme est simulée et ne facture aucun appel de modèle. Le
formulaire des cinq générations passe de 328 019 à 23 649 octets hors ligne.

Sur le jeu `592a21095`, le [témoin Safari](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52295532429)
a pris 25 min 42 s. L’[ouverture de session corrigée](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52300241130)
a pris 21 min 20 s avec les deux orientations vérifiées. Ouvrir la fenêtre
plus tôt a pris 33 min 33 s. Le cache chaud a échoué au bouton Build.
Les captures directes ont passé les assertions en 51 min 12 s. Ces trois
variantes restent en branches d’essai. Le chargement initial reste d’environ
huit à dix minutes selon les mesures réussies. Les neuf modules du lot
précédent restent publiés et ses preuves sont conservées dans le
[relais de reprise](https://github.com/pikipiki/heroes3-goonks-and-magic/blob/relay/circuit-a-reprise-261228/docs/typescript-migration/lots/SESSION-circuit-a.md).

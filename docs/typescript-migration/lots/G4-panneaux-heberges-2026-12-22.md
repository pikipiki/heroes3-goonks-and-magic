# G4, panneaux des parties hébergées, 22 décembre 2026

## Delta

- Un seul panneau hébergé est monté à la fois (accueil, création, liste, partie enregistrée, code). La création monte le formulaire ou les codes, puis le chrono et les joueurs seulement quand le serveur les fournit.
- `src/ui/detached-panels.mjs` retire un panneau de la page sans détruire ses contrôles React. Le panneau est libéré avec son propriétaire. `web/ui/modal-boundary.mjs` conserve de la même façon les dialogues qu’il contient.
- Les 12 masquages natifs de `hosted-match-create.mjs` et `hosted-turn-notifications.mjs` sont supprimés, ainsi que leurs exceptions ESLint. Il en reste 53 dans 11 fichiers.
- La saisie d’un code ne relance plus la recherche d’alertes : ce champ n’est jamais affiché avec une partie enregistrée.
- `qualify-lot.yml` mesure la suite complète sur la révision du lot et sur la révision déjà prouvée. Une ancienne mesure n’est reprise que pour un module inchangé que Vitest ne mesurait déjà pas complètement.

## Validations locales

Contrats du dépôt : 980 réussis, 55 ignorés, aucun échec. Vitest ciblé : 296 réussis, modules modifiés à 100 %. Lint complet vert.

## Qualification sur GitHub

[Exécution 51022344795](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51022344795) verte sur `cc7ccbd0`. Les 331 modules sont à 100 % sur les quatre mesures. Les comparaisons `hosted-flow`, `hosted-delete`, `hosted-alerts` et `hosted-library` passent sans changement visuel déclaré. `pages.yml` utilise cette preuve.

## Reste à faire

Vérifier la publication, puis traiter les 53 masquages restants. Le gel intermittent de WebKit sur tablette reste ouvert. P02 reste bloquée.

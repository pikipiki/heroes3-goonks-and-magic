# Pilotes adaptatifs et qualification pnpm — 20 décembre 2026

P01 en préparation, P02 bloqué par G0–G5. C++ intact, aucune conversion applicative. Le propriétaire autorise les publications vérifiées sur main et demande le pilotage économique des efforts et le remplacement de npm par pnpm. Séparer ce changement d'outillage des conversions et garder le Mac libre.

## Pilotes A/B à distance

[Premier lancement](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50638924404) échoué à l'installation npm (`edgesOut`) avant tout appel API. [Second lancement 50639139276](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50639139276) réussi, 1 min 48 s sur runner Ubuntu, deux lots en parallèle et cinq appels. Le contrat de typage a été précisé dans le superviseur ; le niveau High du modèle Codex de cette conversation ne peut pas être forcé. DeepSeek Flash a utilisé une véritable escalade automatique de l'effort sur diagnostic statique, sans Max.

| Lot | Sans raisonnement | Low | High | Validation isolée |
| --- | --- | --- | --- | --- |
| A | 973 tokens, assertion non nulle interdite | 9 821 tokens, accepté | Non utilisé | TypeScript strict, 4/4 Node + 11/11 cas Vitest adaptés au runner Node |
| B | 514 tokens, import hors liste | 8 292 tokens, import hors liste | 15 705 tokens, accepté | TypeScript strict, 1/1 fixture MUI/JSDOM |

Coût estimé total de la passe : 0,0216885 USD, cinq appels. Attention : les escalades de B sont déclenchées par une liste d'imports du validateur ; High n'est donc pas prouvé nécessaire sémantiquement. Réduire les faux refus d'imports type-only vérifiés avant une nouvelle escalade ; distinguer un diagnostic métier d'un rejet de harness. C reste accepté sur ses quatre tests Node lors du pilote précédent. Aucun candidat intégré, pas de preuve G0–G5 ni de couverture globale. En l'état seuls les métriques sont conservés comme artefacts, pas les candidats.

## Nouveau sous-lot d'outillage : pnpm

Trois racines distinctes : dépôt, `tests/quality`, `work/browser-tests`. pnpm 12.3.4 installé sur le Mac (lecture de version uniquement). La [documentation pnpm import](https://pnpm.io/cli/import) précise qu'une conversion peut produire une résolution différente : ne pas considérer l'import comme une preuve d'identité du graphe.

- Qualifier la version exacte sur runner distant, importer chacun des `package-lock.json`, installer en mode `--frozen-lockfile --ignore-scripts`, vérifier l'empreinte du lockfile, les versions directes et le démarrage des outils. Le linker hoisted est un premier choix de compatibilité des chemins `node_modules` historiques ; l'isolation stricte sera une décision séparée. Aucun script d'installation non approuvé.
- Après réussite, comparer les dépendances transitives et les binaires esbuild/sharp/Playwright ; basculer les scripts, pré-commit, workflows Pages, outils qualité et documentation. Conserver npm uniquement pour construire une révision historique qui possède encore un lockfile npm ou pour amorcer le gestionnaire dans un runner jetable si nécessaire. Déclarer `packageManager` et supprimer les lockfiles npm du périmètre actuel seulement après qualification. Ne pas modifier le C++ ni introduire un mono-repo implicite.
- Valider les builds et les gates à distance, en particulier le dernier déploiement réussi utilisé comme référence dynamique ; ne pas lancer d'installation massive sur le Mac. Aucun appel DeepSeek pour ce lot mécanique.

Le pilote pnpm est indépendant, sa branche ne déploie pas Pages. P01-09 demeure la prochaine étape de production, puis G0–G5 avant P02.

[Premier lancement pnpm](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50639601149) arrêté avant installation : empreinte de l’action d’artefacts mal saisie. Correction avec l’empreinte déjà qualifiée.

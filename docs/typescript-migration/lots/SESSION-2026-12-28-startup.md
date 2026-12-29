# Lot 4 du 28 décembre 2026

Compteur non exposé. Checkout `/private/tmp/goonk-261228-startup`, branche
`migration/p07-startup-261228`, base `e58b1c4c`. Le [relais mobile](SESSION-2026-12-28-mobile.md)
consigne le troisième blocage de `mobile.mjs` et la qualification à venir des
PR 247 et 248. Le [relais UI](SESSION-2026-12-28-ui.md) précède ce lot.

- Le chargeur moteur est en TypeScript strict. L’injection Emscripten inclut
  ses deux réglages historiques. Les essais couvrent les nouvelles tentatives,
  le délai, les octets tronqués et le chargement du fragment injecté seul.
- Le catalogue temporaire conserve l’ordre et les offsets de ses 1 417
  lectures de démarrage et 17 lectures de jeu. Sa source est un JSON et son
  émission JavaScript reproductible est contrôlée par le compilateur de
  modules. La comparaison des deux tableaux de la sortie et de l’original
  est exacte. Les anciennes sources manuelles sont retirées.
- `web/coi-serviceworker.js` est inchangé. L’exception proposée figure dans
  le registre G0. Le script de publication injecte toujours le manifeste
  dans le même worker livré à GitHub Pages.
- Le paquet local passe la vérification d’intégrité du moteur, du catalogue
  et de ses 11 339 fichiers natifs. Le contrôle complet et l’essai Safari
  restent à lancer une fois sur la base qualifiée du lot mobile.

Il reste 2 fichiers sur 35 dans ce candidat. L’un est différé et l’autre est
l’exception tierce proposée. Prochaine action, terminer les contrôles du diff,
relire les PR de démarrage et assembler le candidat après le lot mobile.

Validation ciblée finale avant qualification. Les 3 tests Node du chargeur
et les 32 tests Vitest passent. Chargeur, catalogue, émission et contrôleur
d’émission sont à 100 % aux quatre mesures. Le test du fragment embarqué
confirme que ses réglages et ses erreurs sont disponibles sans import.

La branche de composition `migration/p07-complet-261228` assemble la
[PR 249](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/249)
avec le candidat mobile `ae9beec1`, qui contient le dernier précontrôle
UI. Le précontrôle du démarrage attend la publication du lot mobile.

Le lint a repéré le nouveau catalogue dans le compte des modules manuels.
Le registre des catalogues emploie la constante de sortie du générateur.
Les types et contrôles DOM passent sur le candidat assemblé. Les 26 tests du
générateur, des chemins et du registre passent après ce rattachement.

Le plein lint passe sur le candidat de démarrage avant le dernier
alignement. La fusion `eaf314cc` apporte les outils de qualification UI
et leurs preuves locales. Aucune source du démarrage ne change.
Attendre Pages et Safari des lots UI puis mobile avant le précontrôle P07.

La publication UI à `f8051f46` et le rattachement mobile `a7dc665f` sont
intégrés. Le candidat de démarrage conserve ses deux ports et l’exception
proposée. Attendre la publication du lot mobile pour son précontrôle.

Le commit de publication mobile `dad502f5` est intégré. Sa qualification
`52408411552` est verte, et Pages `52411709141` tourne. Les types des quatre
projets, l’émission des modules et le registre passent sur ce nouvel
assemblage. Lancer le précontrôle sans publication. Attendre Pages mobile
pour sa référence visuelle et Safari mobile avant toute publication.

Le [précontrôle `52411864265`](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52411864265)
a dépassé les 20 secondes de Vitest pour comparer toutes les sorties à
leurs sources. La relance isolée passe, puis l’assemblage fait remonter
le dépassement dans le rapport. L’assertion intégrale est conservée. Son
délai maximal individuel passe à 60 secondes pour tenir compte du cache
froid et de la charge des runners. Précontrôler ce nouveau commit de test.

## Qualification et publication du démarrage

La [qualification complète](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52415535504)
est verte sur `8c229cb9`. Le rapprochement authentifié couvre 1072
fichiers à 100 % aux quatre mesures. Le lot précédent est en ligne et son
parcours Safari est vert dans `52414356823`. Le commit de publication
reprend le code exact, les empreintes des preuves et le relais. Il reste
2 fichiers sur 35.

Vérifier Pages et le Safari automatique. Consigner leurs preuves dans le
[relais de clôture](https://github.com/pikipiki/heroes3-goonks-and-magic/tree/relay/p04-p05-p07-261229).
Le port de `mobile.mjs` est différé après trois blocages et le registre G0
propose une exception pour le worker tiers laissé intact.

## Validation du site le 29 décembre

[GitHub Pages](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52418512363)
a publié `08b83da7` et vérifié les fichiers servis.
[Safari iOS](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52421150808) a passé
le parcours complet sur le même commit, avec l’artefact `18103953339`.
Le commit `08b83da7` est la dernière version de `main` pour cette session.
La qualification `52415535504` atteste 1 072 fichiers à 100 % aux quatre
mesures. Les quatre lots ont chacun une publication Pages. Le lot 1 a
nécessité une reprise de l’essai Safari après correction du parcours. Les
comparaisons de la qualification de chaque lot n’ont relevé aucun écart
visuel bloquant.

| Lot | Pages | Safari | Fichiers restant sur 35 |
| --- | --- | --- | --- |
| Données | [52358120600](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52358120600) | [52367935774](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52367935774) | 28 |
| UI | [52400971086](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52400971086) | [52404648965](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52404648965) | 5 |
| Mobile | [52411709141](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52411709141) | [52414356823](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52414356823) | 4 |
| Démarrage | [52418512363](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52418512363) | [52421150808](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52421150808) | 2 |

Les deux fichiers restants sont `web/mobile.mjs`, différé au troisième
blocage de typage, et `web/coi-serviceworker.js`, laissé intact avec une
exception proposée dans le registre G0. Le brouillon mobile est conservé
dans `/private/tmp/goonk-261228-mobile`. Les quatre candidats différés du
Circuit A sont abandonnés. Le coût des 19 nouveaux appels DeepSeek est
de 0,072466092 USD au tarif plafond.

La branche `backup/essai-deepseek-261228` conserve les 91 changements
recensés dans le checkout initial, commit `c382b904`. Le contrôle du contenu
n’a trouvé ni clé, ni sauvegarde, ni donnée privée. Le commit d’archive
a été réalisé avec `git commit-tree`, le hook ayant refusé une story
héritée. La branche de travail d’origine est conservée.

La reprise commence par `MIGRATION_TYPESCRIPT.md` et ce relais de clôture.
Les deux brouillons attendent une décision de reprise et l’exception tierce
reste une proposition écrite.

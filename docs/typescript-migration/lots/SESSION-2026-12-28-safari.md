# Correction du parcours Safari du lot 1

Codex, 28 décembre 2026. Checkpoint préventif, compteur non exposé.
`iphone/261228-town-open` part de `19956cb8`, commit publié du lot 1.
Le [relais du lot 1](SESSION-2026-12-28-conversion-35.md) décrit les sept
catalogues générés. Il reste 28 fichiers sur 35 sur `main`.

## Diagnostic

- L’[essai initial](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52361778284)
  a atteint la carte sous iOS 26.2. L’appui natif sur Towns a été acquitté.
  L’écran est resté sur la carte et Build n’est jamais apparu.
- Les archives Pages `18065694087` (`66057287`) et `18076342662`
  (`19956cb8`) ont été authentifiées par leurs empreintes ZIP. La comparaison
  de 79 686 entrées par chemin, type, taille, cible de lien et SHA-256 du
  contenu ne trouve aucune différence. Les sept catalogues ont aussi été
  comparés aux fichiers servis.
- Le rapport Appium `18071801050` de l’[essai précédent réussi](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52339605535)
  et `18078733613` de l’échec rapportent les mêmes coordonnées native et
  web de l’appui Towns. Les deux utilisent iOS 26.2. Au premier, Build a
  été atteint en 3 s. Au second, l’appui a duré 7,2 s et la capture montre
  encore le bouton Towns en surbrillance sur la carte.

## Correction et validation

- `work/browser-tests/iphone-simulator.mjs` attend l’ouverture après l’appui
  natif. Si Build reste absent et que Towns reste visible, il retente une
  fois le même appui natif. Le test doit toujours atteindre Build puis
  terminer le parcours original dans les deux orientations.
- `node --check`, formatage, vérification du diff et quatre scénarios
  simulés passent. Ils couvrent l’ouverture immédiate, l’ouverture avant
  reprise, l’appui manqué et l’absence persistante des deux boutons.
- Le workflow Safari sur `iphone/261228-town-open` doit jouer sur le site
  public `19956cb8`. Cette branche ne déclenche pas de déploiement Pages.
  Le [résultat](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52367935774)
  est vert. Towns et Build sont ouverts au premier appui et la partie se
  poursuit en portrait et paysage. Le lot UI a repris et son candidat
  inclut ce correctif.
- Les branches des PR 237 à 240 et `46ea0d4d` gardent les conversions UI
  commises. Le worktree `/private/tmp/goonk-migration-261228` conserve aussi
  les ports non commis de la façade, des panneaux détachés et du thème.

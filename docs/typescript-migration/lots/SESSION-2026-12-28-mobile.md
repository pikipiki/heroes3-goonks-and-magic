# Lot 3 du 28 décembre 2026

Compteur non exposé. Checkout `/private/tmp/goonk-261228-mobile`, branche
`migration/p04-mobile-viewport-261228`, base intégrée UI `238b7aed`.
La branche de qualification UI avance indépendamment. Relire le [relais UI](SESSION-2026-12-28-ui.md)
avant d’assembler les lots.

## Viewport et geste de plein écran

- La source `web/mobile-viewport.mjs` passe en TypeScript strict sous
  `src/browser`. Les sorties gardent les URL publiques et les exports.
  Mesure, position, abonnement, récupération et plein écran sont isolés.
- Les événements et les instants historiques des reprises de mesure sont
  conservés. Une cadence bornée de vérification reprend la file des échéances
  de réveil ou de rotation et se nettoie au démontage. La sonde de mesure
  `dvw`/`dvh` prend sa géométrie dans `web/mobile.css`. Les mesures
  appliquées au viewport continuent de changer seulement si la valeur diffère.
- Les 18 tests Node et 19 tests DOM passent. Les huit sorties de viewport
  mesurées passent à 100 % aux quatre mesures. Le parcours de même géométrie
  sur le vrai iPhone reste groupé avec le lot 3.

## Suite

Rejouer les contrôles du diff et préparer la PR viewport. Scinder le montage
et les orchestration d’écran de `web/mobile.mjs` par responsabilité avant le
contrôle complet du lot. Reste 4 fichiers sur 35 sur ce checkout, dont
`mobile.mjs`, deux démarrages et l’exception tierce proposée. Les 28 fichiers
sur `main` attendent encore la qualification et la publication du lot UI.


## Cycle de mise en page de mobile.mjs

- La [PR 247](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/247)
  contient le viewport `a49444bc`. La branche `migration/p04-mobile-layout-261228`
  en extrait ensuite le cycle de réveil, rotation et redimensionnement de
  `mobile.mjs`. La géométrie, le défilement et la sélection de combat
  conservent leurs événements et l’ordre des opérations.
- 46 tests ciblés passent et le nouveau module couvre 100 % des lignes,
  instructions, fonctions et branches. Le registre de couverture le suit.
- `mobile.mjs` reste l’un des 4 fichiers sur 35 du checkout. Prochaine
  action, typer le montage restant et isoler la projection et les gestes.
  Les liaisons historiques de `mobile.mjs` seront vérifiées sur le lot complet.

## Port complet mis de côté au troisième blocage

- La [PR 248](https://github.com/pikipiki/heroes3-goonks-and-magic/pull/248)
  contient le cycle de mise en page (`255e1d6e`). Sur
  `migration/p04-mobile-runtime-261228`, les trois compilations strictes
  du port complet ont signalé 308, puis 193, puis 137 diagnostics. La
  dernière vague concerne le format des événements natifs, les options
  de combat, les bornes du canvas et les propriétés optionnelles des écrans.
- Les brouillons `src/browser/mobile.mts` et
  `src/browser/engine/mobile-state-schema.mts` restent dans le checkout
  `/private/tmp/goonk-261228-mobile`. Ils sont hors de l’index. Le journal
  `/private/tmp/goonk-261228-mobile-runtime-types-attempt3.log` donne les
  erreurs restantes. `web/mobile.mjs` reste la source de l’orchestrateur.
- La prochaine action sur ce fichier sera de fixer ensemble les contrats
  des événements moteur et de la projection de combat avant de reprendre
  le montage. Le lot 3 qualifie les deux PR vérifiées ensemble après le
  lot UI. Le lot 4 est préparé dans un autre checkout.
- Il reste 4 fichiers sur 35 dans le candidat du lot 3, dont ce fichier
  différé. Il reste 28 fichiers sur la version actuellement publiée.

## Assemblage des deux PR

Les PR 247 et 248 sont assemblées sur `7ad4fade` dans
`/private/tmp/goonk-261228-safari-worktree`, branche
`migration/p04-complet-261228`. Le site assemblé passe sa vérification
locale et le témoin natif source127 produit exactement le rapport
`7f2da6f3055c3ecda9d78d69e79bd8454b8b0653526fdcfee8170eb84cef2745`.
Les trois tests de liaison de source127 et des bannières passent après
actualisation des seules empreintes de `web/mobile.mjs` et `web/mobile.css`.
Le registre ne signale aucun fichier manquant. La qualification du lot
attend la publication et Safari du lot UI. Il reste 4 fichiers sur 35.

La sonde est un élément vide à géométrie dynamique et n’a pas besoin de
règle de masquage. Cette correction passe le contrôle DOM. Les 49 tests
assemblés et les neuf modules ciblés sont à 100 % aux quatre mesures. Le
rapport natif rejoué ensuite est identique octet pour octet au précédent.

L’assemblage reprend aussi la configuration Storybook qualifiée en préparation
sur `42d2ac17`. Cette fusion ne change aucune source du jeu. La prochaine
étape distante reste le précontrôle après Pages et Safari du lot UI.

Le lint complet du candidat assemblé passe. Les 688 interactions de la
suite Storybook complète passent dans les deux navigateurs après le
préchargement des trois imports supplémentaires révélés en qualification
UI. Le précontrôle mobile attend toujours Pages et Safari du lot UI.

Le candidat intègre `4b72ffbf`, correctif des deux outils de qualification UI.
Le parcours du lecteur corrigé passe dans Chromium et WebKit. Cette fusion
ne modifie aucun fichier du jeu. Le candidat mobile doit encore reprendre
le commit de publication UI et passer son précontrôle propre.

Le précontrôle UI `52395224145` est vert et sa qualification exacte
`52396860977` est en cours. Le périmètre mobile inclut les PR 247 et 248.
Le brouillon restant de `mobile.mjs` est conservé dans son checkout séparé.

Pages a validé le lot UI `f8051f46` dans `52400971086`. Le candidat mobile
reprend ce commit et ses preuves. Les types des quatre projets, l’émission
JavaScript et le registre du code actif passent sur cet assemblage.
Le précontrôle exact peut démarrer. Attendre le Safari UI `52404648965`
avant la qualification complète du lot mobile. Le candidat ramène le
compte à 4 fichiers sur 35, contre 5 pour le site UI en ligne.

Le précontrôle `52404786405` refuse uniquement, dans les tests de la
matrice de parcours, le rattachement manquant de `web/mobile-fullscreen.mjs`.
Ce module suit désormais le parcours « Tourner l’écran et jouer en plein
écran », dont le test existant vérifie le déclenchement et ses gardes.
Aucun fichier du jeu ne change. Rejouer le précontrôle exact avant de qualifier.

## Qualification et publication mobile

Le [précontrôle](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52405621645) est vert sur le code exact. Le parcours
Safari UI a passé dans `52404648965`. La [qualification complète](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52408411552)
sur `a7dc665f` est verte et son rapport vérifié couvre 1071 sources à 100 %
aux quatre mesures. Le code du jeu est celui du commit qualifié. Ce commit
ajoute les empreintes des preuves et le relais. Il reste 4 fichiers sur 35.

Vérifier Pages et Safari de ce commit. Le lot démarrage part ensuite de ce
socle. Les deux brouillons conservés de `mobile.mjs` restent différés et
le worker tiers attend la décision sur l’exception proposée.

## Validation du site le 29 décembre

[GitHub Pages](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52411709141)
a publié `dad502f5` et vérifié les fichiers servis. [Safari iOS 26.2](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52414356823)
a passé le parcours complet en portrait et paysage, artefact `18101386157`.
Il reste 4 fichiers sur 35. Le prochain lot est en qualification dans
`52415535504` sur `8c229cb9`, branche `migration/p07-complet-261228`.
Ce relais est publié sur `relay/p04-mobile-261229` sans nouvelle publication Pages.

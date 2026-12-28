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

import { battleFocus, fitNativeBattle } from './battle-scene.mjs'
import { fitRegion, fitTown } from './mobile-layout.mjs'
import { followTarget, mapZoom } from './scene-camera.mjs'
import { sceneRegion } from './scene-region.mjs'

import type {
  MobileSceneLayout,
  MobileSceneLayoutOptions,
} from './mobile-scene-layout.types.mjs'

export function fitMobileScene(
  options: MobileSceneLayoutOptions,
): MobileSceneLayout {
  const { size, state, camera, tracking, focus, still, view, dualBattle } =
    options
  const { width, height } = size
  if (state.mode === 'battle') {
    const detailed = dualBattle || view === 'close'
    const trackingActor = detailed || tracking.kind
    const target = trackingActor
      ? tracking.focus
      : battleFocus(state, focus, camera)
    const nextCamera = followTarget(camera, target, still)
    const layout = detailed
      ? options.frameDetail(size, nextCamera, tracking.points, still)
      : fitNativeBattle(width, height, nextCamera, view)

    return { layout, camera: nextCamera }
  }

  if (state.mode === 'town') {
    const layout = fitTown(width, height, focus, options.townWhole)

    return { layout, camera }
  }

  const region = sceneRegion(state)
  const zoom =
    state.mode === 'map'
      ? mapZoom(size, region, options.zoom, options.landscape)
      : options.zoom
  const layout = fitRegion(width, height, region, zoom, focus)

  return { layout, camera }
}

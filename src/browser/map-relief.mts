import {
  canSendMapPackets,
  startMapPackets,
  stopMapPackets,
} from './engine/engine-map.mjs'
import { createMapReadings } from './map-relief-reading.mjs'
import { createMapTouches } from './map-relief-taps.mjs'
import {
  RELIEF_PREFERENCE_EVENT,
  reliefPreferences,
  reliefQualityIn,
} from './relief-preferences.mjs'
import { createReliefHost } from './relief-host.mjs'
import type {
  MapRelief,
  MapReliefModule,
  MapReliefRequest,
} from './map-relief.types.mjs'
import type { MapTouchScene } from './map-relief-touch.types.mjs'
import type { FittedLayout } from './mobile-layout.mjs'
import type { ReliefHostPlace } from './relief-host.types.mjs'
import type { ReliefMap } from './relief/contracts/map.types.mjs'

const HOST_NAME = 'map'
const LONGEST_WAIT = 1500

function loadMaps(): Promise<MapReliefModule> {
  return import('./relief/map/relief-map.mjs')
}

function createOpening(
  load: () => Promise<MapReliefModule>,
): (
  request: MapReliefRequest,
  place: ReliefHostPlace,
) => Promise<ReliefMap | undefined> {
  return async (request, { isWanted, ...place }) => {
    const { openReliefMap } = await load()

    return isWanted() ? openReliefMap({ ...request, ...place }) : undefined
  }
}

export function createMapRelief(load = loadMaps): MapRelief {
  let quality = reliefQualityIn(reliefPreferences(), 'map')
  let shownLayout: FittedLayout | undefined
  let waitingSince: number | undefined
  let isShown = false
  const readings = createMapReadings(rest)
  const { learn, attach, read } = readings
  const touches = createMapTouches(sceneNow)
  const { tapAt, drag } = touches

  function onFailure(): void {
    quality = undefined
    isShown = false
    stopMapPackets()
  }

  function onView(): void {
    waitingSince = undefined
  }

  const open = createOpening(load)
  const className = 'map-relief'
  const host = createReliefHost({ className, attach, open, onView, onFailure })

  function rest(): void {
    isShown = false
    host.rest()
  }

  function changePreference(): void {
    quality = reliefQualityIn(reliefPreferences(), 'map')
    isShown = false
    host.close()
    stopMapPackets()
  }

  globalThis.window?.addEventListener(RELIEF_PREFERENCE_EVENT, changePreference)

  function isStillOpening(): boolean {
    const moment = performance.now()

    waitingSince ??= moment

    return moment - waitingSince < LONGEST_WAIT
  }

  function sceneNow(): MapTouchScene | undefined {
    const shownMap = isShown ? host.shownView() : undefined
    const layout = shownLayout
    const region = readings.region()
    const centre = shownMap?.centre()

    if (!shownMap || !layout) {
      return undefined
    }

    const size = readings.size()

    return region && centre && { map: shownMap, layout, region, centre, size }
  }

  function follow(
    scene: HTMLCanvasElement,
    layout: FittedLayout,
  ): 'relief' | 'flat' {
    const canShow = readings.region() && canSendMapPackets()

    if (!quality || !canShow) {
      rest()

      return 'flat'
    }

    readings.showIn(scene)
    shownLayout = layout
    host.prepare(HOST_NAME, { quality, start: startMapPackets, read })
    host.show(scene.clientWidth, scene.clientHeight)

    const view = host.shownView()?.view() ?? 'loading'

    isShown = view === 'relief'

    if (isShown) {
      touches.finish()
    }

    const isOpening = view === 'loading' && isStillOpening()

    const isRelief = isShown || isOpening

    return isRelief ? 'relief' : 'flat'
  }

  function zoomFor(scale: number, least: number): number {
    readings.scaleTo(scale)

    return isShown ? 1 : scale / least
  }

  return { learn, follow, zoomFor, tapAt, drag }
}

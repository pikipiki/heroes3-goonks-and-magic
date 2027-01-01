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
const HOST_NAME = 'map'
const LONGEST_WAIT = 1500
function loadMaps() {
  return import('./relief/map/relief-map.mjs')
}
function createOpening(load) {
  return async (request, { isWanted, ...place }) => {
    const { openReliefMap } = await load()
    return isWanted() ? openReliefMap({ ...request, ...place }) : undefined
  }
}
function createOpeningWait() {
  let since
  function forget() {
    since = undefined
  }
  function isStillOpening() {
    const moment = performance.now()
    since ??= moment
    return moment - since < LONGEST_WAIT
  }
  return { forget, isStillOpening }
}
export function createMapRelief(load = loadMaps) {
  let quality = reliefQualityIn(reliefPreferences(), 'map')
  let shownLayout
  let isShown = false
  const wait = createOpeningWait()
  const readings = createMapReadings(rest)
  const { learn, attach, read } = readings
  const touches = createMapTouches(sceneNow)
  const { tapAt, drag } = touches
  function onFailure() {
    quality = undefined
    isShown = false
    stopMapPackets()
  }
  const open = createOpening(load)
  const className = 'map-relief'
  const host = createReliefHost({
    className,
    attach,
    open,
    onView: wait.forget,
    onFailure,
  })
  function rest() {
    isShown = false
    host.rest()
  }
  function changePreference() {
    quality = reliefQualityIn(reliefPreferences(), 'map')
    isShown = false
    host.close()
    stopMapPackets()
  }
  globalThis.window?.addEventListener(RELIEF_PREFERENCE_EVENT, changePreference)
  function openEarly() {
    if (!quality || !canSendMapPackets()) {
      return true
    }
    return host.prepare(HOST_NAME, { quality, start: startMapPackets, read })
  }
  function sceneNow() {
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
  function follow(scene, layout) {
    const canShow = readings.region() && canSendMapPackets()
    if (!quality || !canShow) {
      rest()
      return 'flat'
    }
    readings.showIn(scene)
    shownLayout = layout
    openEarly()
    host.show(scene.clientWidth, scene.clientHeight)
    const view = host.shownView()?.view() ?? 'loading'
    isShown = view === 'relief'
    if (isShown) {
      touches.finish()
    }
    const isOpening = view === 'loading' && wait.isStillOpening()
    const isRelief = isShown || isOpening
    return isRelief ? 'relief' : 'flat'
  }
  function zoomFor(scale, least) {
    readings.scaleTo(scale)
    return isShown ? 1 : scale / least
  }
  return { learn, openEarly, follow, zoomFor, tapAt, drag }
}

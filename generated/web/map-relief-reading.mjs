import { takeMapPackets } from './engine/engine-map.mjs'
import { gameDate } from './game-calendar.mjs'
import { mapViewPreferences } from './map-view-preferences.mjs'
const MIDWEEK = 3
const FORGOTTEN_AFTER = 20
function regionOf(state) {
  const isMap = state?.mode === 'map' && !state.worldView
  return isMap ? state.mapOverview?.view : undefined
}
export function createMapReadings(onForgotten) {
  let shownRegion
  let weekday = MIDWEEK
  let scene
  let scale = 1
  let unseen = 0
  function learn(state) {
    shownRegion = regionOf(state)
    weekday = gameDate(state?.day)?.weekday ?? MIDWEEK
  }
  function region() {
    return shownRegion
  }
  function size() {
    const width = scene?.clientWidth ?? 0
    const height = scene?.clientHeight ?? 0
    return { width, height }
  }
  function showIn(next) {
    scene = next
    unseen = 0
  }
  function scaleTo(next) {
    scale = next
  }
  function attach(host) {
    scene?.before(host)
  }
  function read() {
    unseen += 1
    if (unseen > FORGOTTEN_AFTER) {
      queueMicrotask(onForgotten)
      return undefined
    }
    const { width, height } = size()
    const packets = takeMapPackets()
    const span = width / scale
    const isWide = width > height
    const { mist, tilt } = mapViewPreferences()
    return { packets, span, isWide, weekday, mist, tilt }
  }
  return { learn, region, size, showIn, scaleTo, attach, read }
}

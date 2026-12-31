export const MAP_VIEW_EVENT = 'goonk-map-view'
const MIST_KEY = 'heroes-goonk.map-fog'
const TILT_KEY = 'heroes-goonk.map-tilt'
export function mapMistOf(value) {
  if (value === 'black' || value === 'starfield') {
    return value
  }
  return 'clouds'
}
export function mapTiltOf(value) {
  if (value === 'middle' || value === 'high') {
    return value
  }
  return 'low'
}
export function mapViewPreferences(storage) {
  try {
    const source = storage ?? globalThis.localStorage
    const mist = mapMistOf(source.getItem(MIST_KEY))
    const tilt = mapTiltOf(source.getItem(TILT_KEY))
    return { mist, tilt }
  } catch {
    return { mist: 'clouds', tilt: 'low' }
  }
}
export function saveMapView({ mist, tilt }, storage) {
  try {
    const target = storage ?? globalThis.localStorage
    target.setItem(MIST_KEY, mist)
    target.setItem(TILT_KEY, tilt)
  } catch {
    return
  }
  globalThis.dispatchEvent(new Event(MAP_VIEW_EVENT))
}

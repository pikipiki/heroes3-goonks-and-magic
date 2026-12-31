import { reliefPreferences, reliefQualityIn } from './relief-preferences.mjs'
const key = 'heroes-goonk.map-two-clicks'
let fallback = false
function isMapInRelief() {
  return reliefQualityIn(reliefPreferences(), 'map') !== undefined
}
export function mapTwoClicks(storage) {
  try {
    const saved = (storage ?? globalThis.localStorage)?.getItem(key)
    return saved ? saved === 'true' : isMapInRelief()
  } catch {
    return fallback
  }
}
export function setMapTwoClicks(value, storage) {
  fallback = !!value
  try {
    ;(storage ?? globalThis.localStorage)?.setItem(key, String(fallback))
  } catch {}
  const target = globalThis
  target.dispatchEvent?.(new Event('goonk-map-click-preference'))
  return fallback
}

import { reliefPreferences, reliefQualityIn } from './relief-preferences.mjs'

const key = 'heroes-goonk.map-two-clicks'
let fallback = false

function isMapInRelief(): boolean {
  return reliefQualityIn(reliefPreferences(), 'map') !== undefined
}

export function mapTwoClicks(
  storage?: Pick<Storage, 'getItem' | 'setItem'> | null,
): boolean {
  try {
    const saved = (storage ?? globalThis.localStorage)?.getItem(key)

    return saved ? saved === 'true' : isMapInRelief()
  } catch {
    return fallback
  }
}

export function setMapTwoClicks(
  value: unknown,
  storage?: Pick<Storage, 'getItem' | 'setItem'> | null,
): boolean {
  fallback = !!value
  try {
    ;(storage ?? globalThis.localStorage)?.setItem(key, String(fallback))
  } catch {}

  const target: { dispatchEvent?: (evt: Event) => boolean } = globalThis
  target.dispatchEvent?.(new Event('goonk-map-click-preference'))

  return fallback
}

import type { MapViewPreferences } from './map-view-preferences.types.mjs'
import type {
  MapMist,
  MapTilt,
  MapWaves,
} from './relief/contracts/map.types.mjs'
import type {
  PreferenceReader,
  PreferenceStorage,
} from './storage-platform.mjs'

export const MAP_VIEW_EVENT = 'goonk-map-view'

const MIST_KEY = 'heroes-goonk.map-fog'
const TILT_KEY = 'heroes-goonk.map-tilt'
const WAVES_KEY = 'heroes-goonk.map-waves'

export const USUAL_MAP_VIEW: MapViewPreferences = {
  mist: 'clouds',
  tilt: 'low',
  waves: 'gentle',
}

export function mapMistOf(value: unknown): MapMist {
  if (value === 'black' || value === 'starfield') {
    return value
  }

  return 'clouds'
}

export function mapTiltOf(value: unknown): MapTilt {
  if (value === 'middle' || value === 'high') {
    return value
  }

  return 'low'
}

export function mapWavesOf(value: unknown): MapWaves {
  if (value === 'calm' || value === 'strong') {
    return value
  }

  return 'gentle'
}

export function mapViewPreferences(
  storage?: PreferenceReader,
): MapViewPreferences {
  try {
    const source = storage ?? globalThis.localStorage
    const mist = mapMistOf(source.getItem(MIST_KEY))
    const tilt = mapTiltOf(source.getItem(TILT_KEY))
    const waves = mapWavesOf(source.getItem(WAVES_KEY))

    return { mist, tilt, waves }
  } catch {
    return USUAL_MAP_VIEW
  }
}

export function saveMapView(
  { mist, tilt, waves }: MapViewPreferences,
  storage?: PreferenceStorage,
): void {
  try {
    const target = storage ?? globalThis.localStorage

    target.setItem(MIST_KEY, mist)
    target.setItem(TILT_KEY, tilt)
    target.setItem(WAVES_KEY, waves)
  } catch {
    return
  }

  globalThis.dispatchEvent(new Event(MAP_VIEW_EVENT))
}

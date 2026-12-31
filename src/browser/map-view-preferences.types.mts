import type { MapMist, MapTilt } from './relief/contracts/map.types.mjs'

export interface MapViewPreferences {
  readonly mist: MapMist
  readonly tilt: MapTilt
}

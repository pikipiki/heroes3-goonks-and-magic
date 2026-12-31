import type {
  MapMist,
  MapTilt,
  MapWaves,
} from './relief/contracts/map.types.mjs'

export interface MapViewPreferences {
  readonly mist: MapMist
  readonly tilt: MapTilt
  readonly waves: MapWaves
}

import type {
  MapMist,
  MapTilt,
  MapWaves,
  MapWeather,
} from './relief/contracts/map.types.mjs'

export interface MapViewPreferences {
  readonly mist: MapMist
  readonly tilt: MapTilt
  readonly waves: MapWaves
  readonly weather: MapWeather
}

import type { MapView } from '../contracts/map.types.mjs'
import type { ScreenPoint } from '../contracts/relief.types.mjs'
import type { MapPictures } from './map-passes.types.mjs'
import type { MapThings } from './map-world.types.mjs'

export interface ShownWorld {
  readonly view: MapView
  readonly level: number
  readonly centre: ScreenPoint
  readonly corner: ScreenPoint
  readonly things: MapThings
}

export interface MapWorld {
  readonly pictures: MapPictures
  readonly receive: (packet: ArrayBuffer) => void
  readonly read: () => ShownWorld
}

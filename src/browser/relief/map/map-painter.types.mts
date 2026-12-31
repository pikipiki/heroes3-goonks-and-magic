import type {
  FinishTargets,
  RenderTarget,
} from '../contracts/graphics.types.mjs'
import type { MapReading, MapView } from '../contracts/map.types.mjs'
import type { CameraFrame, ScreenPoint } from '../contracts/relief.types.mjs'
import type { PlacedThing } from './map-world.types.mjs'

export interface MapPicture {
  readonly view: MapView
  readonly centre: ScreenPoint
  readonly camera: CameraFrame
  readonly standing: readonly PlacedThing[]
  readonly opacities: ReadonlyMap<number, number>
}

export interface MapPainterOptions {
  readonly read: () => MapReading | undefined
  readonly onPicture: (picture: MapPicture) => void
}

export interface MapSurfaces {
  readonly targets: FinishTargets
  readonly shade: RenderTarget
}

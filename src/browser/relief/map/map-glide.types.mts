import type { ScreenPoint } from '../contracts/relief.types.mjs'
import type { PlacedThing } from './map-world.types.mjs'

export interface HeroWalk {
  readonly from: ScreenPoint
  readonly shown: ScreenPoint
}

export interface MapGlide {
  readonly advance: (elapsed: number) => void
  readonly follow: (name: number | string, target: ScreenPoint) => ScreenPoint
  readonly move: (things: readonly PlacedThing[]) => readonly PlacedThing[]
  readonly forget: () => void
}

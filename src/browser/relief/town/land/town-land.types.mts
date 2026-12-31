import type { Flora, LandMesh, LandPen } from '../../nature/nature.types.mjs'
import type { Colour, Vector } from '../../contracts/relief.types.mjs'

export interface LandPlace {
  readonly across: number
  readonly along: number
}

export type LandForm = (place: LandPlace) => number

export type TownPlant =
  | 'oak'
  | 'bareOak'
  | 'willow'
  | 'fir'
  | 'palm'
  | 'bush'
  | 'grass'
  | 'reeds'
  | 'cactus'
  | 'mushroom'
  | 'boulder'
  | 'crag'
  | 'spire'
  | 'crystals'
  | 'grave'

export interface TownStand {
  readonly plant: TownPlant
  readonly count: number
  readonly height: { readonly least: number; readonly most: number }
  readonly nearest?: number
  readonly farthest?: number
  readonly edge?: number
  readonly room?: number
  readonly hangs?: { readonly least: number; readonly most: number }
}

export interface TownIslet extends LandPlace {
  readonly rise: number
  readonly breadth: number
}

export interface LandSlopes {
  readonly size: number
  readonly height: number
  readonly sides: number
  readonly seed: number
}

export interface TownCover {
  readonly colour: Colour
  readonly share: number
}

export interface TownLand {
  readonly cover: TownCover
  readonly slopes: LandSlopes
  readonly flora: Flora
  readonly stands: readonly TownStand[]
  readonly islets?: readonly TownIslet[]
}

export interface SiteBox extends LandPlace {
  readonly rise: number
  readonly foot: number
  readonly half: number
  readonly height: number
}

export interface ShownPlant extends LandPlace {
  readonly plant: TownPlant
  readonly rise: number
  readonly shown: number
  readonly stretch?: number
}

export interface TakenPlace extends LandPlace {
  readonly room: number
}

export type DrawPlant = (brush: LandPen, flora: Flora) => void

export interface PlantForm {
  readonly height: number
  readonly breadth: number
  readonly draw: DrawPlant
}

export interface StandingPlant {
  readonly plant: TownPlant
  readonly variant: number
  readonly place: Vector
  readonly scale: number
  readonly stretch: number
  readonly turn: number
  readonly tint: number
}

export interface PlantGroup {
  readonly mesh: LandMesh
  readonly stands: Float32Array
}

export interface TownVolumes {
  readonly ground: LandMesh
  readonly groups: readonly PlantGroup[]
}

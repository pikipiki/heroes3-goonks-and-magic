import type { Flora, LandMesh, LandPen } from '../../nature/nature.types.mjs'
import type { Colour, Vector } from '../../contracts/relief.types.mjs'

export interface LandPlace {
  readonly across: number
  readonly along: number
}

export type LandForm = (place: LandPlace) => number

export type LiquidKind = 'water' | 'lava' | 'cloud'

export interface TownLiquid {
  readonly kind: LiquidKind
  readonly rise: number
  readonly colour: Colour
}

export interface GroundPaint {
  readonly lower: Colour
  readonly upper: Colour
  readonly cliff: Colour
  readonly crest: Colour
  readonly path: Colour
  readonly crestFrom: number
  readonly bands: number
  readonly cracks: number
}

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
  readonly isWet?: boolean
  readonly hangs?: { readonly least: number; readonly most: number }
}

export interface TownIslet extends LandPlace {
  readonly rise: number
  readonly breadth: number
}

export interface TownGround {
  readonly form: LandForm
  readonly paint: GroundPaint
  readonly liquid?: TownLiquid
  readonly paths: readonly (readonly [string, string])[]
}

export interface TownCover {
  readonly colour: Colour
  readonly share: number
}

export interface TownLand {
  readonly cover: TownCover
  readonly ground: TownGround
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

export interface TownLane {
  readonly start: LandPlace
  readonly finish: LandPlace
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

export interface GroundPoint {
  readonly rise: number
  readonly depth: number
  readonly pathway: number
}

export type GroundAt = (place: LandPlace) => GroundPoint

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

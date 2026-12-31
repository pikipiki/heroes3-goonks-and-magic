import type { Colour, Vector } from '../contracts/relief.types.mjs'

export type LandMaterial =
  | 'leaves'
  | 'needles'
  | 'palm'
  | 'bark'
  | 'rock'
  | 'grass'
  | 'reed'
  | 'plain'
  | 'bricks'
  | 'tiles'
  | 'planks'
  | 'window'
  | 'cobbles'
  | 'water'

export type Chance = (least?: number, most?: number) => number

export interface LandInk {
  readonly material: LandMaterial
  readonly colour: Colour
  readonly wind?: number
  readonly glow?: number
  readonly cover?: number
}

export interface LandPoint {
  readonly place: Vector
  readonly facing: Vector
  readonly across: number
  readonly down: number
  readonly shade?: number
  readonly wind?: number
}

export type LandQuad = readonly [LandPoint, LandPoint, LandPoint, LandPoint]

export type CardCorners = readonly [Vector, Vector, Vector, Vector]

export interface LandCard {
  readonly corners: CardCorners
  readonly facing: Vector
  readonly shades: readonly [lower: number, upper: number]
  readonly winds: readonly [lower: number, upper: number]
}

export interface LandTube {
  readonly line: readonly Vector[]
  readonly widths: readonly number[]
  readonly sides: number
  readonly wind?: number
}

export interface LandShape {
  readonly around: number
  readonly along: number
  readonly placeAt: (turn: number, descent: number) => Vector
  readonly repeat: readonly [across: number, down: number]
}

export interface LandMesh {
  readonly points: ArrayBuffer
  readonly triangles: Uint32Array
}

export interface LandPen {
  readonly chance: Chance
  readonly useInk: (paint: LandInk) => void
  readonly quad: (corners: LandQuad) => void
  readonly card: (card: LandCard) => void
  readonly tube: (tube: LandTube) => void
  readonly shape: (shape: LandShape) => void
  readonly numbers: readonly number[]
  readonly triangles: readonly number[]
}

export interface LandSpot {
  readonly across: number
  readonly away: number
}

export interface Flora {
  readonly trunk: Colour
  readonly leaves: readonly Colour[]
  readonly needles: Colour
  readonly palm: Colour
  readonly cactus: Colour
  readonly rock: Colour
  readonly crystal: Colour
  readonly cap: Colour
  readonly grass: Colour
  readonly reed: Colour
}

export interface OakForm {
  readonly isBare?: boolean
  readonly isWeeping?: boolean
}

export interface PlantCounts {
  readonly oaks?: number
  readonly bareOaks?: number
  readonly willows?: number
  readonly firs?: number
  readonly palms?: number
  readonly cliffs?: number
  readonly peaks?: number
  readonly crystals?: number
  readonly mushrooms?: number
  readonly cacti?: number
  readonly boulders?: number
  readonly bushes?: number
  readonly grass?: number
  readonly reeds?: number
}

import type { LandSpot } from '../nature/nature.types.mjs'
import type { Colour, Vector } from '../contracts/relief.types.mjs'
import type { SiegeStrengths } from '../contracts/siege.types.mjs'

export interface CastleStyle {
  readonly stone: Colour
  readonly roof: Colour
  readonly wood: Colour
  readonly water: Colour
  readonly spire: number
  readonly isWooden?: boolean
  readonly isBurning?: boolean
}

export type CastlePart = 'grounds' | keyof SiegeStrengths
export type WallPart = 'upperWall' | 'aboveGate' | 'belowGate' | 'lowerWall'
export type TowerPart = 'upperTower' | 'lowerTower' | 'keep'

export interface CastlePlan {
  readonly style: CastleStyle
  readonly strengths: SiegeStrengths
  readonly hasMoat: boolean
  readonly isGateOpen: boolean
}

export type FaceCorners = readonly [Vector, Vector, Vector, Vector]

export interface CastleBox extends LandSpot {
  readonly turn?: number
  readonly halfAcross: number
  readonly halfAway: number
  readonly lower: number
  readonly upper: number
  readonly flare?: number
  readonly isOpen?: boolean
}

export interface TurnedRing {
  readonly radius: number
  readonly height: number
}

export interface TurnedForm extends LandSpot {
  readonly rings: readonly TurnedRing[]
  readonly sides: number
  readonly crestAt?: (turn: number) => number
}

export interface CastleWindow {
  readonly turn: number
  readonly height: number
  readonly halfWidth: number
  readonly rise: number
}

export interface CastleTower extends LandSpot {
  readonly radius: number
  readonly height: number
  readonly roof?: number
  readonly isPlain?: boolean
  readonly hasFlag?: boolean
  readonly isBroken?: boolean
  readonly windows: readonly CastleWindow[]
}

export interface CastleHouse extends LandSpot {
  readonly turn: number
  readonly halfAcross: number
  readonly halfAway: number
  readonly height: number
  readonly roof: number
}

export interface WallSpan {
  readonly start: number
  readonly finish: number
  readonly strength: number
}

export interface MoatBand {
  readonly near: number
  readonly distant: number
  readonly height: number
  readonly shade: number
}

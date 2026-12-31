import type { LandSpot } from '../nature/nature.types.mjs'

export type CrownName = 'plain' | 'battlements' | 'timber' | 'claws' | 'gallery'
export type CapName = 'none' | 'spire' | 'hip' | 'dome'
export type CastleInk = 'stone' | 'timber' | 'roof' | 'trim'
export type CrestName = 'merlons' | 'timber' | 'claws' | 'coping'
export type MoatName =
  'water' | 'swamp' | 'bones' | 'brambles' | 'stakes' | 'none'
export type HouseName = 'gable' | 'hip' | 'terrace' | 'dome' | 'spire'

export interface TowerForm {
  readonly isSquare?: boolean
  readonly slope: number
  readonly crown: CrownName
  readonly cap: CapName
  readonly capInk: CastleInk
  readonly rise: number
}

export type TowerRole = 'tower' | 'turret' | 'gate'

export interface TowerSize {
  readonly radius: number
  readonly height: number
}

export type Pair = readonly [first: number, second: number]

export interface KeepBlock extends LandSpot {
  readonly halfAcross: number
  readonly halfAway: number
  readonly lower: number
  readonly upper: number
  readonly flare?: number
  readonly paint?: CastleInk
  readonly hasCrest?: boolean
  readonly columns?: number
  readonly openings?: readonly number[]
}

export interface KeepGable extends LandSpot {
  readonly halfAcross: number
  readonly halfAway: number
  readonly lower: number
  readonly rise: number
}

export interface KeepTower extends LandSpot, TowerSize {
  readonly role: TowerRole
  readonly hasFlag?: boolean
}

export interface KeepShape {
  readonly blocks: readonly KeepBlock[]
  readonly gables?: readonly KeepGable[]
  readonly towers: readonly KeepTower[]
  readonly tusks?: readonly LandSpot[]
}

export interface CastleShape {
  readonly forms: Readonly<Record<TowerRole, TowerForm>>
  readonly crest: CrestName
  readonly moat: MoatName
  readonly house: HouseName
  readonly keep: KeepShape
  readonly great: TowerSize
  readonly gate: TowerSize
}

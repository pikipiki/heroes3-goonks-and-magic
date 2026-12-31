import type { ScreenPoint } from './relief.types.mjs'

export type CastleName =
  | 'castle'
  | 'rampart'
  | 'tower'
  | 'inferno'
  | 'necropolis'
  | 'dungeon'
  | 'stronghold'
  | 'fortress'
  | 'conflux'

export interface SiegeCell extends ScreenPoint {
  readonly part: number
  readonly strength: number
  readonly isOpen: boolean
}

export interface SiegeStrengths {
  readonly keep: number
  readonly lowerTower: number
  readonly lowerWall: number
  readonly belowGate: number
  readonly aboveGate: number
  readonly upperWall: number
  readonly upperTower: number
  readonly gate: number
}

export interface SiegeReading {
  readonly castle: CastleName
  readonly strengths: SiegeStrengths
  readonly hasMoat: boolean
  readonly isGateOpen: boolean
}

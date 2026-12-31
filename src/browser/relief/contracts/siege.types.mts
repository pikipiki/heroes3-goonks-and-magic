import type { LivePicture } from './battle.types.mjs'
import type { PictureArea, ScreenPoint } from './relief.types.mjs'

export interface SiegeCell extends ScreenPoint {
  readonly part: number
  readonly strength: number
  readonly isOpen: boolean
}

export interface DrawnPiece {
  readonly index: number
  readonly x?: number
  readonly y?: number
  readonly w: number
  readonly h: number
}

export interface SiegeReading {
  readonly cells: readonly SiegeCell[]
  readonly picture: LivePicture
  readonly drawn: readonly DrawnPiece[] | undefined
}

export type SiegeKind = 'wall' | 'tower' | 'door' | 'bridge' | 'drawn'

export interface SiegePiece {
  readonly name: string
  readonly kind: SiegeKind
  readonly origin: ScreenPoint
  readonly finish: ScreenPoint
  readonly height: number
  readonly standing: number
  readonly tile: PictureArea
}

export interface ShownPiece {
  readonly piece: SiegePiece
  readonly opacity: number
}

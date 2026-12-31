import type { ReliefQuality } from '../contracts/relief.types.mjs'
import type { TownModel, TownReading } from '../contracts/town.types.mjs'
import type { TownFiles } from './town-pictures.types.mjs'

export interface TownPainterOptions {
  readonly files: TownFiles
  readonly model: TownModel
  readonly read: () => TownReading
  readonly isCalm: boolean
  readonly quality: ReliefQuality
}

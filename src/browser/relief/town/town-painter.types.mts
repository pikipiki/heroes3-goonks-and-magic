import type { TownReading, TownScenery } from '../contracts/town.types.mjs'
import type { TownFiles } from './town-pictures.types.mjs'

export interface TownPainterOptions {
  readonly files: TownFiles
  readonly scenery: TownScenery
  readonly read: () => TownReading
  readonly isCalm: boolean
}

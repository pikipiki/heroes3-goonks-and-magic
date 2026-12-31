import type { BattleReading } from '../contracts/battle.types.mjs'
import type { LiveTexture } from './battle-drawing.types.mjs'

export interface BattlePictures {
  readonly landscape: LiveTexture
  readonly obstacles: LiveTexture
  readonly marks: LiveTexture
  readonly creatures: LiveTexture
  readonly effects: LiveTexture
  readonly scenery: LiveTexture
  readonly send: (reading: BattleReading) => void
}

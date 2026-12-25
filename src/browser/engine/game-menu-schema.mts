import { boolean, exactOptional, number, object, string } from './schema.mjs'
import type { infer as Infer } from './schema.mjs'

const movementSchema = object({
  moveTime: number(),
  enemyMoveTime: number(),
})

export const gameMenuSchema = object({
  mode: exactOptional(string()),
  day: exactOptional(number()),
  turn: exactOptional(boolean()),
  onlineGame: exactOptional(boolean()),
  autosaveAllowed: exactOptional(boolean()),
  heroMoving: exactOptional(boolean()),
  cheatReady: exactOptional(boolean()),
  cheatsAllowed: exactOptional(boolean()),
  heroName: exactOptional(string()),
  townName: exactOptional(string()),
  selectedTownName: exactOptional(string()),
  audioMuted: exactOptional(boolean()),
  soundVolume: exactOptional(number()),
  musicVolume: exactOptional(number()),
  mapSettings: exactOptional(movementSchema),
})

export type GameMenuState = Infer<typeof gameMenuSchema>

import {
  array,
  boolean,
  exactOptional,
  number,
  object,
  string,
} from './schema.mjs'
import type { infer as Infer } from './schema.mjs'

const factionSchema = object({
  id: number(),
  name: string(),
  key: exactOptional(string()),
})

const scenarioSchema = object({
  index: number(),
  name: string(),
  path: exactOptional(string()),
  width: exactOptional(number()),
  height: exactOptional(number()),
  players: exactOptional(number()),
  humanSeats: exactOptional(number()),
  castleChoice: exactOptional(boolean()),
  humanCastleChoices: exactOptional(number()),
})

const playerSchema = object({
  color: number(),
  name: string(),
  faction: number(),
  factions: exactOptional(array(factionSchema)),
  incomePercent: exactOptional(number()),
})

const randomMapSchema = object({
  players: number(),
  humans: number(),
  size: number(),
  levels: number(),
})

export const lobbySchema = object({
  lobbyReady: exactOptional(boolean()),
  lobbyHumanCount: exactOptional(number()),
  maps: exactOptional(array(scenarioSchema)),
  mapsLoading: exactOptional(boolean()),
  selectedMap: exactOptional(string()),
  customMap: exactOptional(boolean()),
  customMapOptions: exactOptional(randomMapSchema),
  difficulty: exactOptional(number()),
  selectedFaction: exactOptional(number()),
  allowRandomFaction: exactOptional(boolean()),
  factions: exactOptional(array(factionSchema)),
  players: exactOptional(array(playerSchema)),
  wogOptions: exactOptional(array(number())),
  wogOptionsEditable: exactOptional(boolean()),
})

export type LobbyFaction = Infer<typeof factionSchema>
export type LobbyScenario = Infer<typeof scenarioSchema>
export type LobbyPlayer = Infer<typeof playerSchema>
export type LobbyState = Infer<typeof lobbySchema>

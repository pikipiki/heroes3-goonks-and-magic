import {
  array,
  boolean,
  exactOptional,
  number,
  object,
  string,
} from './schema.mjs'
const savedGameSchema = object({
  index: number(),
  name: string(),
  file: exactOptional(string()),
  scenario: exactOptional(string()),
})
export const savedGamesSchema = object({
  lobbyReady: exactOptional(boolean()),
  maps: exactOptional(array(savedGameSchema)),
  mapsLoading: exactOptional(boolean()),
  selectedIndex: exactOptional(number()),
  selectedMap: exactOptional(string()),
})

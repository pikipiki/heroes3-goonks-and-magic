import {
  array,
  exactOptional,
  number,
  object,
  record,
  string,
} from './schema.mjs'
const guildPlayerSchema = object({
  color: number(),
  hero: exactOptional(string()),
  heroPortrait: exactOptional(number()),
  primarySkills: exactOptional(array(number())),
  creature: exactOptional(string()),
  creatureId: exactOptional(number()),
  personality: exactOptional(string()),
})
const guildRowSchema = object({
  label: string(),
  ranks: exactOptional(record(string(), number())),
})
export const thievesGuildSchema = object({
  primaryIcons: exactOptional(array(number())),
  players: exactOptional(array(guildPlayerSchema)),
  rows: exactOptional(array(guildRowSchema)),
})

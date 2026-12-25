import {
  array,
  boolean,
  exactOptional,
  number,
  object,
  string,
} from './schema.mjs'
import type { infer as Infer } from './schema.mjs'

const guildPointSchema = object({ x: number(), y: number() })

const guildSpellSchema = object({
  id: number(),
  name: string(),
  description: exactOptional(string()),
  level: number(),
  x: number(),
  y: number(),
})

export const mageGuildSchema = object({
  town: number(),
  faction: exactOptional(string()),
  canResearch: exactOptional(boolean()),
  levels: number(),
  built: number(),
  spells: exactOptional(array(guildSpellSchema)),
  allSpells: exactOptional(guildPointSchema),
})

export type GuildPoint = Infer<typeof guildPointSchema>
export type GuildSpell = Infer<typeof guildSpellSchema>
export type MageGuildState = Infer<typeof mageGuildSchema>

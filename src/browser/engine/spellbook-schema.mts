import {
  array,
  boolean,
  exactOptional,
  nullable,
  number,
  object,
  string,
} from './schema.mjs'
import type { infer as Infer } from './schema.mjs'

const bookSpellSchema = object({
  id: number(),
  name: string(),
  description: string(),
  level: number(),
  cost: number(),
  enabled: boolean(),
  target: exactOptional(string()),
  x: exactOptional(number()),
  y: exactOptional(number()),
})

const heroSpellPowerSchema = object({
  original: number(),
  effective: number(),
})

export const spellbookSchema = object({
  readOnly: boolean(),
  pages: number(),
  page: number(),
  school: number(),
  mana: number(),
  manaLimit: number(),
  inCombat: boolean(),
  combatSpells: boolean(),
  scrollable: boolean(),
  spells: exactOptional(array(bookSpellSchema)),
  heroSpellPower: exactOptional(nullable(heroSpellPowerSchema)),
})

export type BookSpell = Infer<typeof bookSpellSchema>
export type SpellbookState = Infer<typeof spellbookSchema>

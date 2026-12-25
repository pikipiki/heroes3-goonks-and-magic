import {
  boolean,
  exactOptional,
  number,
  object,
  record,
  string,
} from './schema.mjs'
import type { infer as Infer } from './schema.mjs'

const areaSchema = object({
  x: number(),
  y: number(),
  w: number(),
  h: number(),
})

const tavernHeroSchema = object({
  id: number(),
  name: string(),
  className: string(),
  level: number(),
  rect: exactOptional(areaSchema),
})

const tavernOfferSchema = object({
  cost: number(),
  canRecruit: boolean(),
  recruitReason: exactOptional(string()),
  rumor: exactOptional(string()),
  thievesGuild: exactOptional(areaSchema),
  invite: exactOptional(areaSchema),
})

export const tavernSchema = object({
  turn: exactOptional(boolean()),
  tavern: exactOptional(tavernOfferSchema),
  tavernHeroes: exactOptional(record(string(), tavernHeroSchema)),
})

export type TavernHero = Infer<typeof tavernHeroSchema>
export type TavernState = Infer<typeof tavernSchema>

import {
  array,
  boolean,
  exactOptional,
  number,
  object,
  string,
} from './schema.mjs'
import type { infer as Infer } from './schema.mjs'

const creatureLossSchema = object({
  id: number(),
  name: string(),
  count: number(),
  key: exactOptional(string()),
})

const battleSideSchema = object({
  name: string(),
  winner: boolean(),
  portrait: exactOptional(array(number())),
  losses: exactOptional(array(creatureLossSchema)),
})

export const battleResultSchema = object({
  won: boolean(),
  description: string(),
  sides: array(battleSideSchema),
})

export type CreatureLoss = Infer<typeof creatureLossSchema>
export type BattleSide = Infer<typeof battleSideSchema>
export type BattleReport = Infer<typeof battleResultSchema>

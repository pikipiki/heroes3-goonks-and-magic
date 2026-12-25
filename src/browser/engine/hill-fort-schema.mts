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

const stackAreaSchema = object({
  x: number(),
  y: number(),
  w: number(),
  h: number(),
})

const fortTroopSchema = object({
  slot: number(),
  name: string(),
  count: number(),
  available: boolean(),
  limited: boolean(),
  targetName: exactOptional(string()),
  cost: exactOptional(array(number())),
  rect: exactOptional(nullable(stackAreaSchema)),
})

const fortQuoteSchema = object({
  hash: number(),
  armyId: number(),
  title: string(),
  units: array(fortTroopSchema),
})

const fortOperationSchema = object({
  hash: number(),
  armyId: number(),
  status: string(),
  completedSteps: exactOptional(number()),
})

export const hillFortSchema = object({
  windowToken: number(),
  turn: exactOptional(boolean()),
  resources: exactOptional(array(number())),
  hillFort: fortQuoteSchema,
  hillFortOperation: exactOptional(fortOperationSchema),
})

export type FortTroop = Infer<typeof fortTroopSchema>
export type FortQuote = Infer<typeof fortQuoteSchema>
export type FortOperation = Infer<typeof fortOperationSchema>
export type HillFortState = Infer<typeof hillFortSchema>

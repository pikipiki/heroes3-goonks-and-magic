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

const hallUnitSchema = object({
  id: number(),
  level: number(),
  rank: exactOptional(number()),
  key: string(),
  name: string(),
  icon: string(),
  attack: number(),
  defense: number(),
  damageMin: number(),
  damageMax: number(),
  health: number(),
  speed: number(),
  built: exactOptional(boolean()),
  count: number(),
  cost: array(number()),
  requiredBuildingId: exactOptional(number()),
})

const hallFamilySchema = object({
  level: number(),
  label: exactOptional(string()),
  count: number(),
  variants: array(hallUnitSchema),
})

const garrisonSchema = object({
  slots: array(nullable(object({ id: number() }))),
})

export const recruitmentHallSchema = object({
  turn: boolean(),
  resources: array(number()),
  armies: array(garrisonSchema),
  buildings: array(object({ id: number() })),
  fortFamilies: exactOptional(array(hallFamilySchema)),
  fortRows: exactOptional(array(hallUnitSchema)),
  recruits: exactOptional(array(hallUnitSchema)),
})

export type RecruitmentHallState = Infer<typeof recruitmentHallSchema>

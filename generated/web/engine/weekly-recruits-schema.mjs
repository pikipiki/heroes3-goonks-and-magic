import {
  array,
  boolean,
  exactOptional,
  number,
  object,
  string,
} from './schema.mjs'
const recruitFormSchema = object({
  id: number(),
  key: string(),
  name: string(),
  built: boolean(),
})
const recruitRowSchema = object({
  count: number(),
  growth: exactOptional(number()),
  summoned: exactOptional(boolean()),
  forms: exactOptional(array(recruitFormSchema)),
})
const recruitTownSchema = object({
  id: number(),
  name: string(),
  weeklyRecruits: exactOptional(array(recruitRowSchema)),
})
export const weeklyRecruitsSchema = object({
  weeklyRecruitsReady: exactOptional(boolean()),
  day: exactOptional(number()),
  armyTownId: exactOptional(number()),
  monsterWeekDetails: exactOptional(string()),
  towns: exactOptional(array(recruitTownSchema)),
})

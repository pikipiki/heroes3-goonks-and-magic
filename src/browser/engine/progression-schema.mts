import {
  array,
  boolean,
  exactOptional,
  number,
  object,
  string,
} from './schema.mjs'
import type { infer as Infer } from './schema.mjs'

const careerEffectSchema = object({ key: string(), amount: number() })

const careerSchema = object({
  role: number(),
  stats: exactOptional(array(careerEffectSchema)),
  growth: exactOptional(array(string())),
})

const progressionChoiceSchema = object({
  label: string(),
  selectable: boolean(),
  selected: boolean(),
  familyId: exactOptional(number()),
  familyName: exactOptional(string()),
  icon: exactOptional(number()),
  career: exactOptional(careerSchema),
})

export const progressionSchema = object({
  progression: string(),
  queryId: number(),
  title: string(),
  visitedObject: exactOptional(string()),
  lines: array(string()),
  choices: array(progressionChoiceSchema),
})

export type CareerProfile = Infer<typeof careerSchema>
export type ProgressionChoice = Infer<typeof progressionChoiceSchema>
export type ProgressionState = Infer<typeof progressionSchema>

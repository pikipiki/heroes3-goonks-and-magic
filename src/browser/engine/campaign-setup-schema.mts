import {
  array,
  boolean,
  exactOptional,
  number,
  object,
  string,
} from './schema.mjs'
import type { infer as Infer } from './schema.mjs'

const pictureAreaSchema = object({
  x: number(),
  y: number(),
  w: number(),
  h: number(),
})

const chapterSchema = object({
  id: number(),
  name: string(),
  available: boolean(),
  completed: exactOptional(boolean()),
})

const startingBonusSchema = object({
  id: number(),
  description: exactOptional(string()),
  rect: exactOptional(pictureAreaSchema),
})

const campaignSetupSchema = object({
  name: string(),
  selected: number(),
  scenarioName: string(),
  scenarioDescription: string(),
  difficulty: number(),
  canStart: boolean(),
  scenarios: array(chapterSchema),
  chooseDifficulty: exactOptional(boolean()),
  bonus: exactOptional(number()),
  bonuses: exactOptional(array(startingBonusSchema)),
  mapRect: exactOptional(pictureAreaSchema),
})

export const campaignScreenSchema = object({
  rect: exactOptional(pictureAreaSchema),
  campaignScenario: exactOptional(campaignSetupSchema),
})

export type PictureArea = Infer<typeof pictureAreaSchema>
export type CampaignChapter = Infer<typeof chapterSchema>
export type StartingBonus = Infer<typeof startingBonusSchema>
export type CampaignSetupData = Infer<typeof campaignSetupSchema>
export type CampaignScreenData = Infer<typeof campaignScreenSchema>

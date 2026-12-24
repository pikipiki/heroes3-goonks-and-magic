import { array, exactOptional, number, object, string } from './schema.mjs'
import type { infer as Infer } from './schema.mjs'

const campaignSchema = object({ index: number(), name: string() })

export const campaignCatalogueSchema = object({
  campaigns: exactOptional(array(campaignSchema)),
})

export type Campaign = Infer<typeof campaignSchema>
export type CampaignCatalogueState = Infer<typeof campaignCatalogueSchema>

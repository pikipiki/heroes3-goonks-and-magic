import { array, exactOptional, number, object, string } from './schema.mjs'
const campaignSchema = object({ index: number(), name: string() })
export const campaignCatalogueSchema = object({
  campaigns: exactOptional(array(campaignSchema)),
})

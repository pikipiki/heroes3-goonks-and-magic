import type { CampaignMedia } from './campaign-media-data.mjs'

export interface CampaignMovie extends CampaignMedia {
  readonly frames: number
  readonly fps: number
}

export declare const campaignMovieMedia: Readonly<Record<string, CampaignMovie>>

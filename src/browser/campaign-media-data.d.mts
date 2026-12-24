export interface CampaignMedia {
  readonly url: string
  readonly width: number
  readonly height: number
}

export declare const campaignMedia: Readonly<Record<string, CampaignMedia>>

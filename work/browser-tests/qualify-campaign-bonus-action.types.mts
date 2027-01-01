export interface CampaignBonusBoundary {
  commands: readonly unknown[]
  acknowledgements: readonly [{ resolve(): void }, { resolve(): void }]
}

export interface CampaignBonusRecorder extends CampaignBonusBoundary {
  commands: number[][]
  acknowledgements: [PromiseWithResolvers<void>, PromiseWithResolvers<void>]
}

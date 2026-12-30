export interface CampaignBonusBoundary {
  commands: readonly unknown[]
  acknowledgements: readonly [{ resolve(): void }, { resolve(): void }]
}

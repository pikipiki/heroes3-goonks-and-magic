interface CampaignRegistration {
  id: string
  enabled: boolean
  resource: string
  programSha256: string
  reason: string
  sourceArchiveSha256?: string
  scenarioMember?: string
}

export interface NativeCampaignRegistry {
  schemaVersion: number
  programs: CampaignRegistration[]
}

export function buildNativeCampaignRegistry(
  destination?: string,
): NativeCampaignRegistry

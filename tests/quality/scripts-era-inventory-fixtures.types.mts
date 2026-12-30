export interface InventoryOptions {
  withPlugins?: boolean
  validXpCount?: number
  badErm?: boolean
  badArchiveHash?: boolean
  badContractsHash?: boolean
  badPolicyHash?: boolean
  staleActorProof?: boolean
  omitObjects?: boolean
  badShield?: boolean
}
export interface ExperienceFixture {
  xpText: string
  policyRows: {
    sourceLine: number
    sourceId: number
    code: string
    spell: number
    chances: number[]
    executionOwner: string
  }[]
  contractRows: { key: string; passed: boolean; evidenceSha256: string }[]
}

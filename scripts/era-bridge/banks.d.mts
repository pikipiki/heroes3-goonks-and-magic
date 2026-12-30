interface BankLocation {
  line: number
  column: number
}

interface BankDiagnostic {
  source: string
  pointer: string
  line: number | null
  column: number | null
  code: string
  message: string
}

export class BankCompilationError extends Error {
  constructor(diagnostics: BankDiagnostic[])
  diagnostics: BankDiagnostic[]
}

export interface BankOptions {
  source?: string
  pointer?: string
  objectId?: string
  nativeTemplates?: Record<
    string,
    { animation: string; mask: string[] } | null
  > | null
  guardsLayout?: string
  nativeRmg?: Record<string, number> | string
  sourcePlacement?: string
  chanceMode?: string
  guardSlotsMode?: string
  extraRewardsMode?: string
  disabledUpgradeEvidence?: string
  upgradeMode?: string
  spellMode?: string
  spellCatalog?: unknown
  emptyGuardMode?: string
  appearanceMode?: string
  resolveCreature?: ((identifier: number) => string | undefined) | undefined
  resolveArtifact?: (identifier: number) => string | undefined
  resolveResource?: (identifier: number) => string | undefined
  resolveSpell?: (identifier: number) => string | undefined
  resolveAnimation?: (name: string) => string | undefined
  resolveNativeUpgrades?: (identifier: number) => string[]
  resolveEraUpgrade?: (identifier: number) => {
    kind: string
    eraId?: number
    evidence?: string
  }
  resolveNullSound?: (name: string) => { mode: string; evidence?: string }
}

interface BankGuard {
  type: string
  amount: number
  upgradeChance?: number
}

interface BankReward {
  appearChance: { min: number; max: number }
  guards: [BankGuard, ...BankGuard[]]
  bonuses?: [{ val: number }]
  manaPoints?: number
  resources?: { type: string; amount: number }[]
  artifacts?: (string | { class: string })[]
}

interface BankDefinition {
  sounds?: { visit?: string[]; ambient?: string[] }
  rewards: [BankReward, ...BankReward[]]
  eraBankGuardSlots?: number[]
}

export function parseTumBanks(
  text: unknown,
  options?: { source?: string },
): {
  source: string
  document: unknown
  locations: Record<string, BankLocation>
}

export function compileTumBank(
  input: unknown,
  options?: BankOptions,
): {
  definition: { 'core:creatureBank': { types: Record<string, BankDefinition> } }
  provenance: unknown
  report: { source: string; effectiveWeights: number[] }
}

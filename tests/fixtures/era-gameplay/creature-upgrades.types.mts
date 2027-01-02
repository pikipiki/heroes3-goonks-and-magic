export interface UpgradeRecord {
  from: number | undefined
  to: number | undefined
  line: number
  text: string
  conditionDepth: number
}

export interface UpgradeSources {
  upgrades: Map<number, UpgradeRecord>
  unresolved: UpgradeRecord[]
  conditional: UpgradeRecord[]
}

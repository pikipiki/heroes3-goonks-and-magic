interface ResolverRoots {
  sourceRoot: string
  projectRoot: string
  engineRoot?: string
}

interface NativeCreature {
  upgrades?: string[]
  [field: string]: unknown
}

interface CreatureStats {
  level: number
  growth: number
  aiValue: number
}

interface DwellingRow {
  objectType: number
  objectSubtype: number
  creatureIds: number[]
}

export interface ProductionObjectResolvers {
  byEra: Map<number, string>
  byNative: Map<string, NativeCreature>
  resolveCreature: (identifier: number) => string | undefined
  resolveNativeUpgrades: (identifier: number) => readonly (string | undefined)[]
  resolveStats: (identifier: number) => CreatureStats | undefined
  resolveDwellingRmg: (
    row: DwellingRow,
  ) => { value: number; rarity: number; neutralAllowed: boolean } | undefined
  levelBase: 1
  provenance: readonly { eraId: number; native: string; evidence: unknown }[]
  dependencies: string[]
  baseSoundArchivePaths: string[]
  upgradeMode: 'era-first-occupied-slot'
  emptyGuardMode: 'era-sentinel'
  rmgPolicy: 'era-value-density'
}

export function readJsonc(file: string): unknown
export function createProductionObjectResolvers(
  roots: ResolverRoots,
): ProductionObjectResolvers

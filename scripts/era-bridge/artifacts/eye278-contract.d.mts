interface DamageBonus {
  type: string
  subtype: string
  val: number
  valueType?: string
  effectRange?: string
}

export interface EyeRecipe {
  components: string[]
  bonuses: {
    DamageMin: DamageBonus
    DamageMax: DamageBonus
    oldComp?: DamageBonus
    extra?: DamageBonus
  }
}

interface ArtifactDefinition {
  components?: string[]
  bonuses: Record<string, DamageBonus>
}

interface EyePolicy {
  schemaVersion: number
  contract: string
  artifact: string
  parts: string[]
  sourceCfgSha256: string[]
}

export function admittedEmeraldEndpoints(
  identifier: number,
  definition: ArtifactDefinition,
  options?: { eye278Policy?: EyePolicy },
): boolean
export function assertDirectEye278(
  definition: ArtifactDefinition,
  policy: EyePolicy,
): void

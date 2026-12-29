interface DemonologyEffect {
  type: string
  id: string
  permanent?: boolean | undefined
  eraDemonology?: boolean | undefined
}

interface DemonologySpell {
  levels: {
    base: {
      battleEffects: {
        demonSummon: DemonologyEffect
      }
    }
  }
}

interface DemonologyAbility {
  type: string
  subtype: string
  val: number
}

interface DemonologyCaster {
  complete: false
  sourceId: number
  sourceCasts: number
  target: string
  spell: string
  abilities: {
    sourceDemonCaster: DemonologyAbility
    sourceDemonPower: DemonologyAbility
  }
  evidence: string[]
}

export const SOURCE_DEMONOLOGY_CONTRACT: 'source-demonology-mode2-v1'

export function sourceDemonologyCaster(
  text: string,
  options?: { sourceId?: number; contract?: unknown },
): DemonologyCaster
export function sourceDemonologySpell(
  nativeSummonDemons: DemonologySpell,
  caster: DemonologyCaster,
): DemonologySpell & { targetCondition: Record<string, never> }

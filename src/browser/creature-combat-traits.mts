import { creatureCombatProfiles } from './creature-combat-profiles-data.mjs'
import type { CombatBonus } from './creature-combat-profiles-data.mjs'

export type CombatFlag =
  | 'shooter'
  | 'flying'
  | 'blocksRetaliation'
  | 'attacksAllAdjacent'
  | 'mindImmune'
  | 'chargeImmune'

type MoraleFlag = 'undead' | 'nonLiving' | 'noMorale'

export interface CombatTraitSource {
  readonly abilities?:
    | readonly (CombatBonus | null)[]
    | Readonly<Record<string, CombatBonus | null>>
    | null
  readonly meleeAttacks?: unknown
  readonly rangedAttacks?: unknown
}

export interface CombatUnit {
  readonly key?: string | null
  readonly name?: string | null
  readonly count?: unknown
  readonly attack?: unknown
  readonly defense?: unknown
  readonly damageMin?: unknown
  readonly damageMax?: unknown
  readonly health?: unknown
  readonly currentHealth?: unknown
  readonly speed?: unknown
  readonly morale?: unknown
  readonly shooter?: boolean
  readonly shots?: unknown
  readonly remainingShots?: unknown
  readonly remainingCasts?: unknown
  readonly experienceRank?: unknown
  readonly physicalDamageReduction?: unknown
  readonly physicalDamageBonus?: unknown
  readonly rangedDamageBonus?: unknown
  readonly meleeDamageBonus?: unknown
  readonly nativeFlags?: Readonly<
    Partial<Record<CombatFlag | MoraleFlag, boolean>>
  > | null
  readonly combatTraits?: CombatTraitSource | null
}

export type BonusSum = (
  type: string,
  ranged?: boolean,
  subtype?: unknown,
) => number

export interface CreatureCombatTraits {
  readonly source: CombatTraitSource | undefined
  readonly bonuses: readonly CombatBonus[]
  readonly sum: BonusSum
  readonly flags: Readonly<Record<CombatFlag, boolean>>
  readonly undead: boolean
  readonly moraleEnabled: boolean
  readonly meleeAttacks: number
  readonly rangedAttacks: number
  readonly conditional: boolean
}

const supportedTypes: ReadonlySet<string> = new Set([
  'SHOOTER',
  'FLYING',
  'BLOCKS_RETALIATION',
  'ATTACKS_ALL_ADJACENT',
  'MIND_IMMUNITY',
  'CHARGE_IMMUNITY',
  'PRIMARY_SKILL',
  'STACK_HEALTH',
  'STACKS_SPEED',
  'CREATURE_DAMAGE',
  'SHOTS',
  'CASTS',
  'LIVING',
  'UNDEAD',
  'NON_LIVING',
  'NO_MORALE',
  'CREATURE_GROWTH',
  'CREATURE_GROWTH_PERCENT',
  'KING',
  'SIEGE_WEAPON',
  'NO_MELEE_PENALTY',
  'ADDITIONAL_ATTACK',
  'CREATURE_SPELL_POWER',
  'SPECIFIC_SPELL_POWER',
  'SPELL_AFTER_ATTACK',
  'SPELLCASTER',
  'GENERAL_DAMAGE_PREMY',
  'PERCENTAGE_DAMAGE_BOOST',
  'GENERAL_DAMAGE_REDUCTION',
  'ENEMY_DEFENCE_REDUCTION',
])

const MELEE_SUBTYPES = new Set<CombatBonus['subtype']>([
  undefined,
  0,
  'damageTypeMelee',
])
const RANGED_SUBTYPES = new Set<CombatBonus['subtype']>([
  undefined,
  1,
  'damageTypeRanged',
])

export const finiteNumber = (value: unknown, fallback = 0): number =>
  Number.isFinite(Number(value)) ? Number(value) : fallback

export const clamp = (value: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, value))

export const modeApplies = (bonus: CombatBonus, ranged: boolean): boolean =>
  !bonus.effectRange ||
  bonus.effectRange === 'NO_LIMIT' ||
  bonus.effectRange === (ranged ? 'ONLY_DISTANCE_FIGHT' : 'ONLY_MELEE_FIGHT')

export function physicalDamageSubtypeApplies(
  subtype: CombatBonus['subtype'],
  ranged: boolean,
): boolean {
  const subtypes = ranged ? RANGED_SUBTYPES : MELEE_SUBTYPES

  return subtypes.has(subtype)
}

export function creatureCombatTraits(
  unit: CombatUnit | null | undefined,
): CreatureCombatTraits {
  const key = String(unit?.key || '').toLowerCase()
  const source: CombatTraitSource | undefined =
    unit?.combatTraits ||
    creatureCombatProfiles[key] ||
    creatureCombatProfiles['core:' + key]
  const bonuses = Object.values(source?.abilities || []).filter(
    (bonus) => !!bonus,
  )
  const unconditional = bonuses.filter(
    (bonus) =>
      !bonus.limiters &&
      !bonus.propagator &&
      (!bonus.valueType || bonus.valueType === 'BASE_NUMBER'),
  )

  const sum: BonusSum = (type, ranged = false, subtype) =>
    unconditional
      .filter(
        (bonus) =>
          bonus.type === type &&
          modeApplies(bonus, ranged) &&
          (subtype === undefined || bonus.subtype === subtype),
      )
      .reduce((total, bonus) => total + finiteNumber(bonus.val), 0)

  const flag = (name: CombatFlag | MoraleFlag, type: string): boolean => {
    const native = unit?.nativeFlags?.[name]

    return typeof native === 'boolean'
      ? native
      : unconditional.some((bonus) => bonus.type === type)
  }

  const flags = {
    shooter: flag('shooter', 'SHOOTER'),
    flying: flag('flying', 'FLYING'),
    blocksRetaliation: flag('blocksRetaliation', 'BLOCKS_RETALIATION'),
    attacksAllAdjacent: flag('attacksAllAdjacent', 'ATTACKS_ALL_ADJACENT'),
    mindImmune: flag('mindImmune', 'MIND_IMMUNITY'),
    chargeImmune: flag('chargeImmune', 'CHARGE_IMMUNITY'),
  }
  const undead = flag('undead', 'UNDEAD')
  const moraleEnabled =
    !undead &&
    !flag('nonLiving', 'NON_LIVING') &&
    !flag('noMorale', 'NO_MORALE')
  flags.shooter =
    typeof unit?.shooter === 'boolean'
      ? unit.shooter
      : flags.shooter || finiteNumber(unit?.shots) > 0

  const attacks = (ranged: boolean): number =>
    Math.max(
      1,
      finiteNumber(
        source?.[ranged ? 'rangedAttacks' : 'meleeAttacks'],
        1 + sum('ADDITIONAL_ATTACK', ranged),
      ),
    )

  return {
    source,
    bonuses: unconditional,
    sum,
    flags,
    undead,
    moraleEnabled,
    meleeAttacks: attacks(false),
    rangedAttacks: attacks(true),
    conditional: bonuses.some(
      (bonus) =>
        !unconditional.includes(bonus) || !supportedTypes.has(bonus.type),
    ),
  }
}

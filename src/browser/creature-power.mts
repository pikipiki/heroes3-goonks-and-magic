import { combatRules } from './creature-combat-profiles-data.mjs'
import {
  clamp,
  creatureCombatTraits,
  finiteNumber,
  modeApplies,
  physicalDamageSubtypeApplies,
} from './creature-combat-traits.mjs'
import {
  attackRates,
  attackSpellDamage,
  castingDamage,
  horizon,
  physicalDamage,
  stackDamage,
} from './creature-stack-damage.mjs'
import type { CombatBonus } from './creature-combat-profiles-data.mjs'
import type {
  CombatFlag,
  CombatUnit,
  CreatureCombatTraits,
} from './creature-combat-traits.mjs'

export { creatureCombatTraits }

export type StackTag =
  | 'shooter'
  | 'flying'
  | 'noRetaliation'
  | 'allAdjacent'
  | 'mindImmune'
  | 'chargeImmune'
  | 'multiAttack'
  | 'attackSpell'

export interface StackScore {
  readonly total: number
  readonly unitPower: number
  readonly statPower: number
  readonly engineValue: number
  readonly totalDamage: number
  readonly totalHealth: number
  readonly physicalRoundDamage: number
  readonly magicRoundDamage: number
  readonly roundDamage: number
  readonly attacksPerTurn: number
  readonly castsPerTurn?: number
  readonly effectsMultiplier: number
  readonly tags: readonly StackTag[]
  readonly abilityCount: number
  readonly rank: number
  readonly conditional: boolean
}

const PERCENT_SCALE = 100
const referenceStats: readonly number[] = [5, 15, 25]
const ALL_DAMAGE_SUBTYPES = new Set<CombatBonus['subtype']>([
  -1,
  'damageTypeAll',
])
const flagTags: readonly (readonly [CombatFlag, StackTag])[] = [
  ['shooter', 'shooter'],
  ['flying', 'flying'],
  ['blocksRetaliation', 'noRetaliation'],
  ['attacksAllAdjacent', 'allAdjacent'],
  ['mindImmune', 'mindImmune'],
  ['chargeImmune', 'chargeImmune'],
]
const conditionalFlags: readonly CombatFlag[] = [
  'flying',
  'blocksRetaliation',
  'attacksAllAdjacent',
  'mindImmune',
  'chargeImmune',
]

const average = (values: readonly number[]): number =>
  values.reduce((sum, value) => sum + value, 0) / values.length

export function attackDefenseFactor(attack: number, defense: number): number {
  const difference = attack - defense

  return difference >= 0
    ? 1 +
        Math.min(
          combatRules.attackPointDamageFactorCap,
          difference * combatRules.attackPointDamageFactor,
        )
    : 1 -
        Math.min(
          combatRules.defensePointDamageFactorCap,
          -difference * combatRules.defensePointDamageFactor,
        )
}

export function moraleActionFactor(morale: unknown): number {
  const value = clamp(Math.trunc(finiteNumber(morale)), -3, 3)
  if (value > 0)
    return (
      1 +
      Number(combatRules.goodMoraleChance[value - 1]) /
        combatRules.moraleDiceSize
    )

  if (value < 0)
    return (
      1 -
      Number(combatRules.badMoraleChance[-value - 1]) /
        combatRules.moraleDiceSize
    )

  return 1
}

function outgoingDamageFactor(
  unit: CombatUnit,
  traits: CreatureCombatTraits,
): number {
  const attack = Math.max(0, finiteNumber(unit.attack))
  const defenseIgnored =
    clamp(traits.sum('ENEMY_DEFENCE_REDUCTION'), 0, 100) / 100

  return average(
    referenceStats.map((defense) =>
      attackDefenseFactor(attack, defense * (1 - defenseIgnored)),
    ),
  )
}

function isReductionPercent(value: unknown): value is number {
  if (typeof value !== 'number') {
    return false
  }

  return value >= 0 && value <= PERCENT_SCALE
}

function readPhysicalDamageReduction(
  value: unknown,
): { readonly melee: number; readonly ranged: number } | undefined {
  if (typeof value !== 'object' || value === null) {
    return undefined
  }

  if (!('melee' in value) || !('ranged' in value)) {
    return undefined
  }

  const { melee, ranged } = value

  if (!isReductionPercent(melee) || !isReductionPercent(ranged)) {
    return undefined
  }

  return { melee, ranged }
}

function incomingDamageFactor(
  unit: CombatUnit,
  traits: CreatureCombatTraits,
): number {
  const defense = Math.max(0, finiteNumber(unit.defense))

  const reduction = (ranged: boolean): number =>
    clamp(
      traits.bonuses
        .filter((bonus) => {
          const reductionApplies =
            bonus.type === 'GENERAL_DAMAGE_REDUCTION' &&
            modeApplies(bonus, ranged)
          const matchingSubtype =
            ALL_DAMAGE_SUBTYPES.has(bonus.subtype) ||
            physicalDamageSubtypeApplies(bonus.subtype, ranged)

          return reductionApplies && matchingSubtype
        })
        .reduce((value, bonus) => value + finiteNumber(bonus.val), 0),
      0,
      90,
    ) / PERCENT_SCALE

  const measured = readPhysicalDamageReduction(unit.physicalDamageReduction)
  const melee = measured ? measured.melee / PERCENT_SCALE : reduction(false)
  const ranged = measured ? measured.ranged / PERCENT_SCALE : reduction(true)

  return (
    average(
      referenceStats.map((attack) => attackDefenseFactor(attack, defense)),
    ) * average([1 - melee, 1 - ranged])
  )
}

function stackHealth(unit: CombatUnit, count: number): number {
  const health = Math.max(1, finiteNumber(unit.health, 1))

  return Math.max(
    0,
    health * count -
      (unit.currentHealth === undefined
        ? 0
        : health - clamp(finiteNumber(unit.currentHealth), 0, health)),
  )
}

const emptyScore = (): StackScore => ({
  total: 0,
  unitPower: 0,
  statPower: 0,
  engineValue: 0,
  totalDamage: 0,
  totalHealth: 0,
  physicalRoundDamage: 0,
  magicRoundDamage: 0,
  roundDamage: 0,
  attacksPerTurn: 0,
  effectsMultiplier: 1,
  tags: [],
  abilityCount: 0,
  rank: 0,
  conditional: false,
})

export function scoreCreatureStack(
  unit: CombatUnit | null | undefined,
): StackScore {
  const count = Math.max(0, Math.floor(finiteNumber(unit?.count)))
  if (!unit?.name || !count) return emptyScore()

  const traits = creatureCombatTraits(unit)
  const totalDamage = stackDamage(unit, count)
  const totalHealth = stackHealth(unit, count)
  const rates = attackRates(unit, traits)
  const strikes = physicalDamage(unit, traits, rates, totalDamage)
  const triggered = attackSpellDamage(traits, rates, count)
  const casting = castingDamage(traits, count)
  const casts = Math.max(
    0,
    finiteNumber(unit.remainingCasts, traits.sum('CASTS')),
  )
  const castShare =
    casting.damage > strikes + triggered.damage
      ? Math.min(horizon, casts) / horizon
      : 0
  const physicalRoundDamage = strikes * (1 - castShare)
  const magicRoundDamage =
    triggered.damage * (1 - castShare) + casting.damage * castShare
  const offense =
    physicalRoundDamage * outgoingDamageFactor(unit, traits) + magicRoundDamage
  const effectiveHealth =
    totalHealth / Math.max(0.03, incomingDamageFactor(unit, traits))
  const speedFactor = clamp(
    1 + (finiteNumber(unit.speed, 8) - 8) * 0.015,
    0.9,
    1.12,
  )
  const total = Math.round(
    Math.sqrt(
      Math.max(0, offense) *
        moraleActionFactor(traits.moraleEnabled ? unit.morale : 0) *
        effectiveHealth,
    ) *
      speedFactor *
      10,
  )
  const attacksPerTurn = (rates.ranged + rates.melee) * (1 - castShare)
  const tags = flagTags
    .filter(([flag]) => traits.flags[flag])
    .map(([, tag]) => tag)
  if (attacksPerTurn > 1) tags.push('multiAttack')

  if (magicRoundDamage > 0) tags.push('attackSpell')

  const rank = finiteNumber(unit.experienceRank)

  return {
    total,
    unitPower: Math.round(total / count),
    statPower: total / count,
    engineValue: 0,
    totalDamage: Math.round(totalDamage),
    totalHealth,
    physicalRoundDamage,
    magicRoundDamage,
    roundDamage: physicalRoundDamage + magicRoundDamage,
    attacksPerTurn,
    castsPerTurn: castShare,
    effectsMultiplier:
      totalDamage > 0
        ? (physicalRoundDamage + magicRoundDamage) / totalDamage
        : 1,
    tags,
    abilityCount: traits.bonuses.length,
    rank: Math.max(0, rank),
    conditional:
      traits.conditional ||
      rank > 0 ||
      triggered.unknown ||
      casting.unknown ||
      !traits.source ||
      conditionalFlags.some((name) => traits.flags[name]),
  }
}

import { damageSpells } from './creature-combat-profiles-data.mjs'
import {
  clamp,
  finiteNumber,
  modeApplies,
  physicalDamageSubtypeApplies,
} from './creature-combat-traits.mjs'
import type { CombatBonus } from './creature-combat-profiles-data.mjs'
import type {
  CombatUnit,
  CreatureCombatTraits,
} from './creature-combat-traits.mjs'

export interface AttackRates {
  readonly ranged: number
  readonly melee: number
}

export interface SpellEstimate {
  readonly damage: number
  readonly unknown: boolean
}

export const horizon = 3

const spellKey = (value: unknown): string =>
  String(
    String(value || '')
      .split(/[.:]/)
      .at(-1),
  ).toLowerCase()

const infoAt = (info: unknown, index: number): unknown =>
  Object.getOwnPropertyDescriptor(info ?? {}, index)?.value

function spellDamage(
  traits: CreatureCombatTraits,
  bonus: CombatBonus,
  count: number,
): number | null {
  const key = spellKey(bonus.subtype)
  const spell = damageSpells[key]
  if (!spell) return null

  const mastery = clamp(
    Math.floor(
      finiteNumber(
        bonus.type === 'SPELLCASTER' ? bonus.val : infoAt(bonus.addInfo, 0),
      ),
    ),
    0,
    3,
  )
  const specific = traits.bonuses
    .filter(
      (candidate) =>
        candidate.type === 'SPECIFIC_SPELL_POWER' &&
        spellKey(candidate.subtype) === key,
    )
    .reduce((sum, candidate) => sum + finiteNumber(candidate.val), 0)

  return specific > 0
    ? specific * count
    : Math.floor((traits.sum('CREATURE_SPELL_POWER') * count) / 100) *
        spell.power +
        Number(spell.base[mastery])
}

function attackSpells(
  traits: CreatureCombatTraits,
  ranged: boolean,
): Map<string, CombatBonus> {
  const spells = new Map<string, CombatBonus>()
  for (const bonus of traits.bonuses.filter(
    (candidate) =>
      candidate.type === 'SPELL_AFTER_ATTACK' && modeApplies(candidate, ranged),
  )) {
    const mode = finiteNumber(infoAt(bonus.addInfo, 1))
    if (mode !== 0 && mode !== (ranged ? 1 : 2)) continue

    const key =
      spellKey(bonus.subtype) + ':' + finiteNumber(infoAt(bonus.addInfo, 2), -1)
    const previous = spells.get(key)
    spells.set(key, {
      ...bonus,
      val: Math.min(100, finiteNumber(bonus.val) + finiteNumber(previous?.val)),
      addInfo: [
        Math.max(
          finiteNumber(infoAt(bonus.addInfo, 0)),
          finiteNumber(infoAt(previous?.addInfo, 0)),
        ),
        mode,
      ],
    })
  }

  return spells
}

export function attackSpellDamage(
  traits: CreatureCombatTraits,
  rates: AttackRates,
  count: number,
): SpellEstimate {
  let total = 0
  let unknown = false
  for (const ranged of [false, true]) {
    const attacks = ranged ? rates.ranged : rates.melee
    for (const bonus of attackSpells(traits, ranged).values()) {
      const damage = spellDamage(traits, bonus, count)
      if (damage === null) unknown = true
      else
        total +=
          ((damage * clamp(finiteNumber(bonus.val), 0, 100)) / 100) * attacks
    }
  }

  return { damage: total, unknown }
}

export function castingDamage(
  traits: CreatureCombatTraits,
  count: number,
): SpellEstimate {
  let unknown = false
  const damage = Math.max(
    0,
    ...traits.bonuses
      .filter((bonus) => bonus.type === 'SPELLCASTER')
      .map((bonus) => {
        const estimate = spellDamage(traits, bonus, count)
        if (estimate === null) unknown = true

        return estimate || 0
      }),
  )

  return { damage, unknown }
}

export function attackRates(
  unit: CombatUnit,
  traits: CreatureCombatTraits,
): AttackRates {
  const { shooter } = traits.flags
  const shots = Math.max(
    0,
    finiteNumber(
      unit.remainingShots,
      finiteNumber(unit.shots, shooter ? Infinity : 0),
    ),
  )
  const shootingTurns = shooter
    ? Math.min(horizon, Math.ceil(shots / traits.rangedAttacks))
    : 0

  return {
    ranged: shooter
      ? Math.min(shots, horizon * traits.rangedAttacks) / horizon
      : 0,
    melee: (traits.meleeAttacks * (horizon - shootingTurns)) / horizon,
  }
}

export function physicalDamage(
  unit: CombatUnit,
  traits: CreatureCombatTraits,
  rates: AttackRates,
  totalDamage: number,
): number {
  const meleePenalty =
    traits.flags.shooter &&
    !traits.bonuses.some((bonus) => bonus.type === 'NO_MELEE_PENALTY')
      ? 0.5
      : 1

  const modeBonus = (ranged: boolean): number =>
    traits.bonuses
      .filter(
        (bonus) =>
          bonus.type === 'PERCENTAGE_DAMAGE_BOOST' &&
          modeApplies(bonus, ranged) &&
          physicalDamageSubtypeApplies(bonus.subtype, ranged),
      )
      .reduce((value, bonus) => value + finiteNumber(bonus.val), 0)

  const damageBonus = (ranged: boolean): number =>
    1 +
    Math.max(
      -100,
      finiteNumber(
        unit.physicalDamageBonus,
        traits.sum('GENERAL_DAMAGE_PREMY', ranged),
      ) +
        finiteNumber(
          ranged ? unit.rangedDamageBonus : unit.meleeDamageBonus,
          modeBonus(ranged),
        ),
    ) /
      100

  return (
    totalDamage *
    (rates.ranged * damageBonus(true) +
      rates.melee * meleePenalty * damageBonus(false))
  )
}

export function stackDamage(unit: CombatUnit, count: number): number {
  const damageMin = Math.max(0, finiteNumber(unit.damageMin, 1))
  const damageMax = Math.max(damageMin, finiteNumber(unit.damageMax, damageMin))

  return ((damageMin + damageMax) / 2) * count
}

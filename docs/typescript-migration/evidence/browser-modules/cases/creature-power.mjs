import { createRandom, oddValues } from '../inputs.mjs'
import {
  bonusTypes,
  drawBonus,
  drawCreature,
  profileKeys,
} from '../creature-inputs.mjs'

const factors = [...oddValues, 3, 4, -2, -3, -4, 2.9, -2.9, 'abc']

function* profiles() {
  for (const key of profileKeys)
    for (const count of [1, 7, 250]) {
      const unit = {
        key,
        name: key,
        count,
        attack: 12,
        defense: 9,
        damageMin: 4,
        damageMax: 9,
        health: 35,
        speed: 7,
        morale: 1,
        shots: 12,
      }
      yield [
        `profile ${key} ${count}`,
        (module) => module.scoreCreatureStack(unit),
      ]
      yield [
        `traits ${key} ${count}`,
        (module) => module.creatureCombatTraits(unit),
      ]
    }
}

function* singleBonuses(random) {
  for (const type of bonusTypes)
    for (let index = 0; index < 400; index++) {
      const unit = {
        ...drawCreature(random),
        name: type,
        count: 1 + random.next(30),
        shooter: random.pick([true, false, undefined]),
        combatTraits: {
          abilities: [drawBonus(random, type), drawBonus(random, type)],
        },
      }
      yield [`${type} ${index}`, (module) => module.scoreCreatureStack(unit)]
    }
}

const caster = (abilities, changes = {}) => ({
  key: 'none',
  name: 'Lanceur',
  count: 10,
  attack: 5,
  defense: 5,
  damageMin: 1,
  damageMax: 1,
  health: 10,
  speed: 8,
  combatTraits: { abilities },
  ...changes,
})

function* rareLimits() {
  const subtype = 'spell.fireball'
  for (const val of [-1, 0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5])
    for (const power of [0, 1, 2]) {
      const unit = caster(
        [
          { type: 'SPELLCASTER', subtype, val },
          { type: 'SPECIFIC_SPELL_POWER', subtype, val: power },
        ],
        { remainingCasts: 3 },
      )
      yield [
        `mastery ${val} ${power}`,
        (module) => module.scoreCreatureStack(unit),
      ]
    }
  for (const last of [-2, -1, 0, 1]) {
    const strike = { type: 'SPELL_AFTER_ATTACK', subtype, val: 80 }
    const unit = caster([
      { ...strike, addInfo: [1, 0] },
      { ...strike, addInfo: [1, 0, last] },
    ])
    yield [`strike group ${last}`, (module) => module.scoreCreatureStack(unit)]
  }
  for (const malus of [-99, -100, -100.5, -101, -150])
    yield [
      `malus ${malus}`,
      (module) =>
        module.scoreCreatureStack(caster([], { physicalDamageBonus: malus })),
    ]
}

export default function* creaturePowerCases() {
  const random = createRandom(21)
  for (const value of factors) {
    yield [`morale ${value}`, (module) => module.moraleActionFactor(value)]
    for (const defense of factors)
      yield [
        `factor ${value} ${defense}`,
        (module) => module.attackDefenseFactor(value, defense),
      ]
  }
  for (let attack = 0; attack < 120; attack += 7)
    for (let defense = 0; defense < 60; defense += 3)
      yield [
        `factor ${attack} ${defense}`,
        (module) => module.attackDefenseFactor(attack, defense),
      ]
  for (const unit of [undefined, null, {}, 5])
    yield [
      `unit ${unit}`,
      (module) => [
        module.scoreCreatureStack(unit),
        module.creatureCombatTraits(unit),
      ],
    ]
  yield* profiles()
  yield* rareLimits()
  yield* singleBonuses(random)
  for (let index = 0; index < 30000; index++) {
    const unit = drawCreature(random)
    yield [`creature ${index}`, (module) => module.scoreCreatureStack(unit)]
    yield [
      `traits ${index}`,
      (module) => {
        const traits = module.creatureCombatTraits(unit)
        const sums = bonusTypes.flatMap((type) => [
          traits.sum(type),
          traits.sum(type, true),
          traits.sum(type, false, 1),
        ])
        return [traits, sums]
      },
    ]
  }
}

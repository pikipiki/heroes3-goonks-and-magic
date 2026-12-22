import { expect, it } from 'vitest'
import { configureMobileBattle } from '../../web/battle-scene.mjs'
import {
  combatRules,
  creatureCombatProfiles,
  damageSpells,
} from '../../web/creature-combat-profiles-data.mjs'

const optionalText = (value) => value === undefined || typeof value === 'string'
const allNumbers = (values) =>
  Array.isArray(values) && values.every(Number.isFinite)

it.each(['null', '5', '"text"', 'true'])(
  'refuses engine settings that are not an object (%s)',
  (content) => {
    const written = []
    const engineFiles = {
      readFile: () => content,
      analyzePath: () => ({ exists: true }),
      writeFile: (...args) => written.push(args),
    }
    expect(() => configureMobileBattle(engineFiles, true)).toThrow(TypeError)
    expect(written).toEqual([])
  },
)

it('keeps the generated creature data within its declared types', () => {
  const { goodMoraleChance, badMoraleChance, ...factors } = combatRules
  expect(allNumbers(Object.values(factors))).toBe(true)
  expect(goodMoraleChance).toHaveLength(3)
  expect(badMoraleChance).toHaveLength(3)
  expect(allNumbers([...goodMoraleChance, ...badMoraleChance])).toBe(true)
  for (const { power, base } of Object.values(damageSpells)) {
    expect(Number.isFinite(power)).toBe(true)
    expect(base).toHaveLength(4)
    expect(allNumbers(base)).toBe(true)
  }
  for (const { abilities } of Object.values(creatureCombatProfiles))
    for (const { type, effectRange, valueType } of abilities) {
      expect(type).toEqual(expect.any(String))
      expect(optionalText(effectRange) && optionalText(valueType)).toBe(true)
    }
})

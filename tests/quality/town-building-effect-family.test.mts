import { expect, it } from 'vitest'
import { townBuildingEffectFamily } from '../../src/browser/town-building-effect-family.mts'

it('maps dwelling, mage guild and horde keys to their effect family', () => {
  expect(townBuildingEffectFamily('dwellingLvl1')).toBe('creatures')
  expect(townBuildingEffectFamily('mageGuild1')).toBe('spells')
  expect(townBuildingEffectFamily('horde1')).toBe('growth')
})

it('keeps special and castle keys in the caller lookup', () => {
  expect(townBuildingEffectFamily('special1')).toBeUndefined()
  expect(townBuildingEffectFamily('castle')).toBeUndefined()
})

it('keeps unknown keys in the caller lookup', () => {
  expect(townBuildingEffectFamily('marketplace')).toBeUndefined()
  expect(townBuildingEffectFamily('')).toBeUndefined()
})

it('matches prefixes case-sensitively', () => {
  expect(townBuildingEffectFamily('DwellingLvl1')).toBeUndefined()
  expect(townBuildingEffectFamily('MageGuild1')).toBeUndefined()
  expect(townBuildingEffectFamily('Horde1')).toBeUndefined()
})

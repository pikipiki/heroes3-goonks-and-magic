import { expect, it } from 'vitest'

import { creatureAbilityKey } from '../../generated/web/creature-ability-key.mjs'

it('preserves creature-ability-key on legacy inputs', () => {
  expect(creatureAbilityKey(0, 3)).toEqual(0)
  expect(creatureAbilityKey('', 3)).toEqual('')
  expect(creatureAbilityKey(null, 3)).toEqual(3)
  expect(creatureAbilityKey(undefined, 1)).toEqual(1)
  expect(creatureAbilityKey('fly', 0)).toEqual('fly')
})

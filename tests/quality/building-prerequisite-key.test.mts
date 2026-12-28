import { expect, it } from 'vitest'

import { buildingPrerequisiteKey } from '../../generated/web/building-prerequisite-key.mjs'

it('preserves building-prerequisite-key on legacy inputs', () => {
  expect(buildingPrerequisiteKey(0, 'Guilde')).toEqual('Guilde')
  expect(buildingPrerequisiteKey('', 'Guild')).toEqual('Guild')
  expect(buildingPrerequisiteKey(1, 'Guild')).toEqual(1)
  expect(buildingPrerequisiteKey('hall', '')).toEqual('hall')
  expect(buildingPrerequisiteKey(null, '')).toEqual('')
  expect(buildingPrerequisiteKey(undefined, 'Hall')).toEqual('Hall')
})

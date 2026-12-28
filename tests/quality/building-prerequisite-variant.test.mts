import { expect, it } from 'vitest'

import { buildingPrerequisiteVariant } from '../../generated/web/building-prerequisite-variant.mjs'

it('preserves building-prerequisite-variant on legacy inputs', () => {
  expect(buildingPrerequisiteVariant(true)).toEqual('filled')
  expect(buildingPrerequisiteVariant(false)).toEqual('outlined')
  expect(buildingPrerequisiteVariant(undefined)).toEqual('outlined')
})

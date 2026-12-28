import { expect, it } from 'vitest'

import { buildingConstructionDisabled } from '../../generated/web/building-construction-disabled.mjs'

it('preserves building-construction-disabled on legacy inputs', () => {
  expect(buildingConstructionDisabled(false, true)).toEqual(true)
  expect(buildingConstructionDisabled(true, false)).toEqual(true)
  expect(buildingConstructionDisabled(true, undefined)).toEqual(true)
  expect(buildingConstructionDisabled(true, true)).toEqual(false)
})

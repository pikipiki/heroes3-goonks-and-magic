import { expect, it } from 'vitest'

import { heroHireInspectionDisabled } from '../../generated/web/hero-hire-inspection-tab.mjs'

it('preserves hero-hire-inspection-tab on legacy inputs', () => {
  expect(heroHireInspectionDisabled(false)).toEqual(true)
  expect(heroHireInspectionDisabled(true)).toEqual(false)
})

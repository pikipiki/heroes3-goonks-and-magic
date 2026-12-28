import { expect, it } from 'vitest'

import { heroHireDisabled } from '../../generated/web/hero-hire-disabled.mjs'

it('preserves hero-hire-disabled on legacy inputs', () => {
  expect(heroHireDisabled(false, true)).toEqual(true)
  expect(heroHireDisabled(true, false)).toEqual(true)
  expect(heroHireDisabled(true, true)).toEqual(false)
})

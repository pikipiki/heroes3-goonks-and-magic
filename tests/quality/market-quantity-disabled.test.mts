import { expect, it } from 'vitest'

import { marketQuantityDisabled } from '../../generated/web/market-quantity-disabled.mjs'

it('preserves market-quantity-disabled on legacy inputs', () => {
  expect(marketQuantityDisabled(true, true)).toEqual(true)
  expect(marketQuantityDisabled(false, false)).toEqual(true)
  expect(marketQuantityDisabled(false, true)).toEqual(false)
})

import { expect, it } from 'vitest'

import { marketExchangeDisabled } from '../../generated/web/market-exchange-disabled.mjs'

it('preserves market-exchange-disabled on legacy inputs', () => {
  expect(marketExchangeDisabled(false, false, true, 0, 1)).toEqual(true)
  expect(marketExchangeDisabled(true, true, true, 0, 1)).toEqual(true)
  expect(marketExchangeDisabled(true, false, undefined, 0, 1)).toEqual(true)
  expect(marketExchangeDisabled(true, false, false, 0, 1)).toEqual(true)
  expect(marketExchangeDisabled(true, false, true, 0, 0)).toEqual(true)
  expect(marketExchangeDisabled(true, false, true, 0, '0')).toEqual(false)
})

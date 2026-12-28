import { expect, it } from 'vitest'

import { marketTradeSelection } from '../../generated/web/market-trade-selection.mjs'

it('preserves market-trade-selection on legacy inputs', () => {
  expect(
    marketTradeSelection({ give: 1, receive: 2, amount: 0 }, 'amount', 4),
  ).toEqual({ give: 1, receive: 2, amount: 4 })
  expect(
    marketTradeSelection({ give: 1, receive: 2, amount: 0 }, 'give', 0),
  ).toEqual({ give: 0, receive: 2, amount: 0 })
  expect(
    marketTradeSelection(
      { give: 'wood', receive: 'ore', amount: 2 },
      'receive',
      'wood',
    ),
  ).toEqual({ give: 'wood', receive: 'wood', amount: 2 })
})

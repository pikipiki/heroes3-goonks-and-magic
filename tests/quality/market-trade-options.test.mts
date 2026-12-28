import { expect, it } from 'vitest'

import { marketTradeOptions } from '../../generated/web/market-trade-options.mjs'

it('preserves market-trade-options on legacy inputs', () => {
  expect(marketTradeOptions([], undefined, ' · ')).toEqual([])
  expect(
    marketTradeOptions(
      [
        { id: 0, name: 'Wood', balance: 0 },
        { id: 'ore', name: 'Ore', balance: 3 },
      ],
      0,
      ' · ',
    ),
  ).toEqual([
    { value: 0, label: 'Wood · 0', disabled: true },
    { value: 'ore', label: 'Ore · 3', disabled: false },
  ])
  expect(
    marketTradeOptions([{ id: 0, name: 'Bois', balance: 2 }], '0', ' · '),
  ).toEqual([{ value: 0, label: 'Bois · 2', disabled: false }])
})

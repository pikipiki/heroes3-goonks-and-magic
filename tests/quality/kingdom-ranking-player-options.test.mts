import { expect, it } from 'vitest'

import { kingdomRankingPlayerOptions } from '../../generated/web/kingdom-ranking-player-options.mjs'

it('preserves kingdom-ranking-player-options on legacy inputs', () => {
  expect(kingdomRankingPlayerOptions([])).toEqual([])
  expect(
    kingdomRankingPlayerOptions([
      { id: 0, name: 'Catherine' },
      { id: '0', name: 'Gelu' },
    ]),
  ).toEqual([
    { value: 0, label: 'Catherine' },
    { value: '0', label: 'Gelu' },
  ])
})

import { expect, it } from 'vitest'

import { kingdomRankingRankLabel } from '../../generated/web/kingdom-ranking-rank-label.mjs'

it('preserves kingdom-ranking-rank-label on legacy inputs', () => {
  expect(kingdomRankingRankLabel(false, 0, '—')).toEqual('—')
  expect(kingdomRankingRankLabel(true, 0, '—')).toEqual(0)
  expect(kingdomRankingRankLabel(undefined, 2, '—')).toEqual(2)
})

import { expect, it } from 'vitest'

import { kingdomRankingPlayer } from '../../generated/web/kingdom-ranking-player.mjs'

it('preserves kingdom-ranking-player on legacy inputs', () => {
  expect(kingdomRankingPlayer([], 1)).toEqual(undefined)
  expect(
    kingdomRankingPlayer(
      [
        { id: 0, name: 'Catherine' },
        { id: '0', name: 'Gelu' },
      ],
      '0',
    ),
  ).toEqual({ id: '0', name: 'Gelu' })
  expect(kingdomRankingPlayer([{ id: 1 }, { id: 2 }], 2)).toEqual({ id: 2 })
  expect(kingdomRankingPlayer([{ id: 1 }], undefined)).toEqual(undefined)
})

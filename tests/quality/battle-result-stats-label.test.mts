import { expect, it } from 'vitest'

import { battleResultHasScore } from '../../generated/web/battle-result-stats-label.mjs'

it('preserves battle-result-stats-label on legacy inputs', () => {
  expect(battleResultHasScore(0)).toEqual(true)
  expect(battleResultHasScore(null)).toEqual(false)
  expect(battleResultHasScore(undefined)).toEqual(false)
  expect(battleResultHasScore(12)).toEqual(true)
})

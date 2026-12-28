import { expect, it } from 'vitest'

import { evolutionDisplayTier } from '../../generated/web/evolution-display-tier.mjs'

it('preserves evolution-display-tier on legacy inputs', () => {
  expect(evolutionDisplayTier(undefined, 0)).toEqual(1)
  expect(evolutionDisplayTier(null, 3)).toEqual(4)
  expect(evolutionDisplayTier(0, 3)).toEqual(0)
  expect(evolutionDisplayTier(-1, 0)).toEqual(-1)
  expect(evolutionDisplayTier(4, 2)).toEqual(4)
})

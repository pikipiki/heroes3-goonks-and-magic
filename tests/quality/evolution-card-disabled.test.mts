import { expect, it } from 'vitest'

import { evolutionCardDisabled } from '../../generated/web/evolution-card-disabled.mjs'

it('preserves evolution-card-disabled on legacy inputs', () => {
  expect(evolutionCardDisabled(false, undefined)).toEqual(true)
  expect(evolutionCardDisabled(true, undefined)).toEqual(undefined)
  expect(evolutionCardDisabled(true, false)).toEqual(false)
  expect(evolutionCardDisabled(true, true)).toEqual(true)
})

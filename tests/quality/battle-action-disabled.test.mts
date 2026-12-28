import { expect, it } from 'vitest'

import { battleActionDisabled } from '../../generated/web/battle-action-disabled.mjs'

it('preserves battle-action-disabled on legacy inputs', () => {
  expect(battleActionDisabled(false, true)).toEqual(true)
  expect(battleActionDisabled(true, false)).toEqual(true)
  expect(battleActionDisabled(true, undefined)).toEqual(true)
  expect(battleActionDisabled(true, true)).toEqual(false)
})

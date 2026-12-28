import { expect, it } from 'vitest'

import { upgradeConfirmationDisabled } from '../../generated/web/upgrade-confirmation-disabled.mjs'

it('preserves upgrade-confirmation-disabled on legacy inputs', () => {
  expect(upgradeConfirmationDisabled(false, true, 1)).toEqual(true)
  expect(upgradeConfirmationDisabled(true, false, 1)).toEqual(true)
  expect(upgradeConfirmationDisabled(true, true, 0)).toEqual(true)
  expect(upgradeConfirmationDisabled(true, true, 1)).toEqual(false)
})

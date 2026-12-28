import { expect, it } from 'vitest'

import { recruitmentCreatureDisabled } from '../../generated/web/recruitment-creature-disabled.mjs'

it('preserves recruitment-creature-disabled on legacy inputs', () => {
  expect(recruitmentCreatureDisabled(false, undefined)).toEqual(true)
  expect(recruitmentCreatureDisabled(true, undefined)).toEqual(undefined)
  expect(recruitmentCreatureDisabled(true, false)).toEqual(false)
  expect(recruitmentCreatureDisabled(true, true)).toEqual(true)
})

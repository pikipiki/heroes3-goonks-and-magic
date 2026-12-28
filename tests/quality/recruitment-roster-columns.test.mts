import { expect, it } from 'vitest'

import { recruitmentRosterColumns } from '../../generated/web/recruitment-roster-columns.mjs'

it('preserves recruitment-roster-columns on legacy inputs', () => {
  expect(recruitmentRosterColumns(0)).toEqual(1)
  expect(recruitmentRosterColumns(1)).toEqual(1)
  expect(recruitmentRosterColumns(6)).toEqual(6)
})

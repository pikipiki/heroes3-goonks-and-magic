import { expect, it } from 'vitest'

import { filterSpellPickerEntries } from '../../generated/web/spell-picker-filter.mjs'

it('preserves spell-picker-filter on legacy inputs', () => {
  expect(
    filterSpellPickerEntries(
      [
        { name: 'Éclair', school: 'air' },
        { name: 'Gel', school: 'water' },
      ],
      'all',
      'ÉC',
    ),
  ).toEqual([{ name: 'Éclair', school: 'air' }])
  expect(
    filterSpellPickerEntries(
      [
        { name: 'Éclair', school: 'air' },
        { name: 'Gel', school: 'water' },
      ],
      'air',
      '',
    ),
  ).toEqual([{ name: 'Éclair', school: 'air' }])
  expect(
    filterSpellPickerEntries([{ name: 'Gel', school: 'water' }], 'air', 'gel'),
  ).toEqual([])
  expect(filterSpellPickerEntries([{ name: 'Gel' }], undefined, 'GEL')).toEqual(
    [{ name: 'Gel' }],
  )
  expect(filterSpellPickerEntries([{ name: 'Gel' }], '', 'no')).toEqual([])
  expect(filterSpellPickerEntries([], null, '')).toEqual([])
})

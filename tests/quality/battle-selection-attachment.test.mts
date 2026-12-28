import { expect, it } from 'vitest'

import { battleSelectionAttachment } from '../../generated/web/battle-selection-attachment.mjs'

it('attaches battle selection only when entering landscape', () => {
  expect(battleSelectionAttachment(800, 390, false)).toBe('append')
  expect(battleSelectionAttachment(800, 390, true)).toBe('keep')
})

it('removes battle selection outside landscape and leaves a detached selection alone', () => {
  expect(battleSelectionAttachment(390, 390, true)).toBe('remove')
  expect(battleSelectionAttachment(390, 800, false)).toBe('keep')
})

import { isValidElement } from 'react'
import { expect, it } from 'vitest'

import { optionLabel } from '../../generated/web/ui/native-option-label.mjs'

const HORDE_NAME = 'Garde de la forêt'

it('returns the original label when translation is allowed', () => {
  expect(optionLabel({ label: HORDE_NAME })).toBe(HORDE_NAME)
  expect(optionLabel({ label: HORDE_NAME, literal: false })).toBe(HORDE_NAME)
})

it('preserves the bidirectional literal label and its translation constraint', () => {
  const label: unknown = optionLabel({ label: HORDE_NAME, literal: true })

  if (!isValidElement<unknown>(label)) {
    throw new Error('Expected the literal label element')
  }

  expect(label.type).toBe('bdi')
  expect(label.props).toEqual({ translate: 'no', children: HORDE_NAME })
})

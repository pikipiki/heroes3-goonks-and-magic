import { expect, it, vi } from 'vitest'

import { wideField } from '../../generated/web/shown-wide-field.mjs'

vi.mock('../../generated/web/battle-vertical.mjs', () => {
  const paintWideBattle = vi.fn()
  const wantsReliefBattle = vi.fn()

  return { paintWideBattle, wantsReliefBattle }
})

it('loads the wide field where no page exists', () => {
  expect(globalThis).not.toHaveProperty('window')
  expect(wideField.leave()).toBeUndefined()
})

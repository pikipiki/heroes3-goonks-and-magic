import { afterEach, expect, it, vi } from 'vitest'
import { installSessionRecovery } from '../../web/session-recovery.mjs'
import {
  emitState,
  fakeFs,
  fakeWindow,
  resetRecoveryTest,
  stubDialog,
} from './session-recovery-fixtures.mjs'

afterEach(resetRecoveryTest)

it.each([
  ['[2,1,36,0,0]', true],
  ['[8,8,72,1,0]', true],
  ['[4,4,108,1,0]', true],
  ['[4,1,144,0,1]', true],
  ['[1,1,36,0,0]', false],
  ['[9,1,36,0,0]', false],
  ['[2,0,36,0,0]', false],
  ['[2,3,36,0,0]', false],
  ['[2,1,37,0,0]', false],
  ['[2,1,36,0,0,0]', false],
])(
  'starts the custom game %s only within its limits: %s',
  (value, accepted) => {
    stubDialog()

    const command = vi.fn()
    const win = fakeWindow(
      `https://game.test/?custom-game=${encodeURIComponent(value)}`,
      { Module: { _vcmiMobileCommand: command, FS: fakeFs({}) } },
    )
    const { recovery, dispose } = installSessionRecovery({ win, doc: document })

    emitState(win, { mode: 'menu' })

    expect(recovery.phase === 'custom-opening').toBe(accepted)

    dispose()
  },
)

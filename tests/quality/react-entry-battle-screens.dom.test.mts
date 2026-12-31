import { screen } from 'storybook/test'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import {
  disposeMaterialRoot,
  showBattleAim,
  showBattleResult,
} from '../../src/main.tsx'
import { createBattleAim } from '../../generated/web/battle-aim.mjs'
import { createStateStore } from '../../generated/web/engine/state-store.mjs'

import type { BattleAimServices } from '../../src/browser/battle-aim.types.mts'

const menu = document.createElement('main')

beforeEach(() => {
  document.body.replaceChildren(menu)
})

afterEach(() => {
  disposeMaterialRoot(menu, false)
})

it('shows the result of a battle', () => {
  showBattleResult(menu, {
    state: createStateStore({
      report: { won: true, description: 'A glorious victory!', sides: [] },
      confirming: false,
    }),
    titleId: 'battle-result-title',
    confirm: vi.fn(),
  })

  expect(screen.getByText('A glorious victory!')).toBeTruthy()
})

it('shows nothing while no attack is being prepared', () => {
  const { source, step }: BattleAimServices = createBattleAim(vi.fn())

  showBattleAim(menu, { source, step })

  expect(screen.queryByRole('group')).toBeNull()
})

import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { createStateStore } from '../../../browser/engine/state-store.mjs'
import { HeroArmyPanel } from './HeroArmyPanel'
import type { HeroArmyPanelState } from './HeroArmyPanel.types'

const STARTING_ARMY: HeroArmyPanelState = {
  slots: [
    {
      slot: 0,
      slotLabel: '#1',
      accessibleLabel: 'Archer × 6',
      emptyLabel: 'Libre',
      selected: false,
      target: false,
      unit: {
        name: 'Archer',
        countLabel: '× 6',
        shooterLabel: undefined,
        portrait: {
          kind: 'canvas',
          creatureId: '4',
          creatureKey: 'core:archer',
          label: 'Archer',
        },
        stats: [],
      },
      paintCanvas: vi.fn(),
    },
  ],
  upgradeLabel: 'Tout améliorer',
  upgradeDisabled: true,
}

it('keeps the upgrade control in place and respects the latest availability', async () => {
  const player = userEvent.setup()
  const upgrade = vi.fn()
  const source = createStateStore(STARTING_ARMY)

  render(<HeroArmyPanel state={source} onUpgradeAll={upgrade} />)

  const button = screen.getByRole('button', {
    name: STARTING_ARMY.upgradeLabel,
  })
  const archer = screen.getByRole('button', { name: 'Archer × 6' })

  await player.tab()
  await player.tab()

  expect(button).toBeDisabled()
  expect(button).not.toHaveFocus()
  expect(upgrade).not.toHaveBeenCalled()

  act(() => source.publish({ ...STARTING_ARMY, upgradeDisabled: false }))
  await player.click(button)

  expect(button).toHaveFocus()
  expect(upgrade).toHaveBeenCalledTimes(1)

  act(() => source.publish({ ...STARTING_ARMY, upgradeDisabled: false }))

  expect(screen.getByRole('button', { name: STARTING_ARMY.upgradeLabel })).toBe(
    button,
  )
  expect(screen.getByRole('button', { name: 'Archer × 6' })).toBe(archer)
  expect(button).toHaveFocus()
})

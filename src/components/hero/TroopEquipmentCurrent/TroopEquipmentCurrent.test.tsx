import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { TroopEquipmentCurrent } from './TroopEquipmentCurrent'

import type {
  TroopEquipmentCurrentStore,
  TroopEquipmentCurrentView,
} from './TroopEquipmentCurrent.types'

const EMPTY: TroopEquipmentCurrentView = {
  name: 'Archer',
  stats: 'ATK 4 · DEF 2',
  emptyInstruction: 'No item equipped.',
  equippedObject: undefined,
}
const EQUIPPED: TroopEquipmentCurrentView = {
  ...EMPTY,
  equippedObject: {
    name: 'Banner',
    description: 'Improves morale.',
    icon: 2,
    removeLabel: 'Return to backpack',
    removeDisabled: false,
  },
}

function emptyEquipment(): TroopEquipmentCurrentView {
  return EMPTY
}

it('shows the empty equipment and the effective troop statistics', () => {
  const store = {
    getSnapshot: emptyEquipment,
    subscribe: vi.fn().mockReturnValue(vi.fn()),
  }

  render(<TroopEquipmentCurrent store={store} />)

  expect(screen.getByRole('heading', { name: 'Archer' })).toBeVisible()
  expect(screen.getByText('ATK 4 · DEF 2')).toBeVisible()
  expect(screen.getByText('No item equipped.')).toBeVisible()
})

it('retains the focused equipment control when a later snapshot updates stats', async () => {
  const user = userEvent.setup()
  const store: TroopEquipmentCurrentStore = {
    getSnapshot: vi.fn().mockReturnValue(EQUIPPED),
    subscribe: vi.fn().mockReturnValue(vi.fn()),
  }
  const { rerender } = render(<TroopEquipmentCurrent store={store} />)
  const remove = screen.getByRole('button', { name: 'Return to backpack' })

  await user.tab()

  expect(remove).toHaveFocus()
  expect(screen.getByText('Improves morale.')).toBeVisible()

  const refreshed = { ...EQUIPPED, stats: 'ATK 5 · DEF 2' }

  vi.mocked(store.getSnapshot).mockReturnValue(refreshed)
  rerender(<TroopEquipmentCurrent store={store} />)

  expect(screen.getByText('ATK 5 · DEF 2')).toBeVisible()
  expect(screen.getByRole('button', { name: 'Return to backpack' })).toBe(
    remove,
  )
  expect(remove).toHaveFocus()
})

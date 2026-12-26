import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import {
  AVAILABLE_ARMY_DOCK,
  ARMY_DOCK_LABELS,
} from '../../../../tests/quality/hero-army-dock-fixtures.mjs'
import { createStateStore } from '../../../browser/engine/state-store.mjs'
import { HeroArmyDock, HeroArmyDockFromSource } from './HeroArmyDock'
import type {
  HeroArmyDockActions,
  HeroArmyDockState,
} from './HeroArmyDock.types'

const SPLITTING: HeroArmyDockState = {
  ...AVAILABLE_ARMY_DOCK,
  split: { amount: 5, maximum: 9, revision: 1 },
}

function recordActions(): HeroArmyDockActions {
  const onEquipment = vi.fn<HeroArmyDockActions['onEquipment']>()
  const onManage = vi.fn<HeroArmyDockActions['onManage']>()
  const onInspect = vi.fn<HeroArmyDockActions['onInspect']>()
  const onToggleSplit = vi.fn<HeroArmyDockActions['onToggleSplit']>()
  const onTypeSplit = vi.fn<HeroArmyDockActions['onTypeSplit']>()
  const onStepSplit = vi.fn<HeroArmyDockActions['onStepSplit']>()

  return {
    onEquipment,
    onManage,
    onInspect,
    onToggleSplit,
    onTypeSplit,
    onStepSplit,
  }
}

it('returns from the menu on Escape and gives the equipment action its opener', async () => {
  const user = userEvent.setup()
  const actions = recordActions()

  render(<HeroArmyDock state={AVAILABLE_ARMY_DOCK} actions={actions} />)

  const opener = screen.getByRole('button', {
    name: ARMY_DOCK_LABELS.moreAccessible,
  })

  await user.click(opener)

  const menu = await screen.findByRole('menu')
  const equipment = within(menu).getByRole('menuitem', {
    name: ARMY_DOCK_LABELS.equipment,
  })

  await waitFor(() => expect(equipment).toHaveFocus())
  await user.keyboard('{Escape}')
  await waitFor(() => expect(opener).toHaveFocus())

  expect(opener).toHaveAttribute('aria-expanded', 'false')
  expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  expect(actions.onEquipment).not.toHaveBeenCalled()
  expect(actions.onManage).not.toHaveBeenCalled()

  await user.keyboard('{Enter}')

  const reopened = await screen.findByRole('menu')
  const option = within(reopened).getByRole('menuitem', {
    name: ARMY_DOCK_LABELS.equipment,
  })

  await waitFor(() => expect(option).toHaveFocus())
  await user.keyboard('{Enter}')
  await waitFor(() =>
    expect(actions.onEquipment).toHaveBeenCalledExactlyOnceWith(opener),
  )

  expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  expect(actions.onManage).not.toHaveBeenCalled()
})

it('moves to troop management with the keyboard and invokes it once', async () => {
  const user = userEvent.setup()
  const actions = recordActions()

  render(<HeroArmyDock state={AVAILABLE_ARMY_DOCK} actions={actions} />)

  const opener = screen.getByRole('button', {
    name: ARMY_DOCK_LABELS.moreAccessible,
  })

  await user.click(opener)

  const menu = await screen.findByRole('menu')
  const equipment = within(menu).getByRole('menuitem', {
    name: ARMY_DOCK_LABELS.equipment,
  })
  const management = within(menu).getByRole('menuitem', {
    name: ARMY_DOCK_LABELS.manage,
  })

  await waitFor(() => expect(equipment).toHaveFocus())
  await user.keyboard('{ArrowDown}')

  expect(management).toHaveFocus()

  await user.keyboard('{Enter}')
  await waitFor(() => expect(actions.onManage).toHaveBeenCalledTimes(1))

  expect(opener).toHaveFocus()
  expect(actions.onEquipment).not.toHaveBeenCalled()
})

it('keeps the typed quantity for the current revision and applies the next quantity to the same field', async () => {
  const user = userEvent.setup()
  const actions = recordActions()
  const { rerender } = render(
    <HeroArmyDock state={SPLITTING} actions={actions} />,
  )
  const field = screen.getByRole('spinbutton', {
    name: ARMY_DOCK_LABELS.quantity,
  })

  expect(field).toHaveValue(5)
  expect(field).toHaveAttribute('min', '1')
  expect(field).toHaveAttribute('max', '9')
  expect(
    screen.getByRole('checkbox', { name: ARMY_DOCK_LABELS.split }),
  ).toBeChecked()

  await user.clear(field)

  expect(field).toHaveDisplayValue('')
  expect(actions.onTypeSplit).toHaveBeenLastCalledWith('')

  await user.type(field, '12')

  expect(field).toHaveValue(12)
  expect(actions.onTypeSplit).toHaveBeenLastCalledWith('12')

  rerender(<HeroArmyDock state={SPLITTING} actions={actions} />)

  expect(field).toHaveValue(12)
  expect(field).toHaveFocus()

  const next = {
    ...SPLITTING,
    split: { amount: 4, maximum: 6, revision: 2 },
  }

  rerender(<HeroArmyDock state={next} actions={actions} />)

  expect(
    screen.getByRole('spinbutton', { name: ARMY_DOCK_LABELS.quantity }),
  ).toBe(field)
  expect(field).toHaveValue(4)
  expect(field).toHaveAttribute('max', '6')
  expect(field).toHaveFocus()

  await user.click(
    screen.getByRole('button', { name: ARMY_DOCK_LABELS.increase }),
  )
  await user.click(
    screen.getByRole('button', { name: ARMY_DOCK_LABELS.decrease }),
  )

  expect(actions.onStepSplit).toHaveBeenNthCalledWith(1, 1)
  expect(actions.onStepSplit).toHaveBeenNthCalledWith(2, -1)

  const toggle = screen.getByRole('checkbox', { name: ARMY_DOCK_LABELS.split })

  await user.click(toggle)

  expect(toggle).toHaveFocus()
  expect(actions.onToggleSplit).toHaveBeenCalledExactlyOnceWith(false)

  rerender(<HeroArmyDock state={AVAILABLE_ARMY_DOCK} actions={actions} />)

  expect(toggle).not.toBeChecked()
  expect(
    screen.queryByRole('spinbutton', { name: ARMY_DOCK_LABELS.quantity }),
  ).not.toBeInTheDocument()
})

it('closes the menu when the dock is withdrawn and resumes with the latest permissions', async () => {
  const user = userEvent.setup()
  const actions = recordActions()
  const store = createStateStore<HeroArmyDockState>(AVAILABLE_ARMY_DOCK)

  render(<HeroArmyDockFromSource state={store} actions={actions} />)

  await user.click(
    screen.getByRole('button', { name: ARMY_DOCK_LABELS.moreAccessible }),
  )
  await screen.findByRole('menu')

  act(() => store.publish({ ...AVAILABLE_ARMY_DOCK, visible: false }))

  expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  expect(
    screen.queryByRole('button', { name: ARMY_DOCK_LABELS.moreAccessible }),
  ).not.toBeInTheDocument()

  const locked = {
    ...AVAILABLE_ARMY_DOCK,
    canManage: false,
    canInspect: false,
    canSplit: false,
  }

  act(() => store.publish(locked))

  const opener = screen.getByRole('button', {
    name: ARMY_DOCK_LABELS.moreAccessible,
  })

  expect(opener).toHaveAttribute('aria-expanded', 'false')
  expect(
    screen.getByRole('checkbox', { name: ARMY_DOCK_LABELS.split }),
  ).toBeDisabled()
  expect(
    screen.getByRole('button', { name: ARMY_DOCK_LABELS.details }),
  ).toBeDisabled()

  await user.click(opener)

  const menu = await screen.findByRole('menu')
  const management = within(menu).getByRole('menuitem', {
    name: ARMY_DOCK_LABELS.manage,
  })

  expect(management).toBeDisabled()

  await user.keyboard('{Escape}')
  await waitFor(() => expect(opener).toHaveFocus())

  expect(actions.onManage).not.toHaveBeenCalled()
})

it('presents a single action directly and gives it the pressed button', async () => {
  const user = userEvent.setup()
  const actions = recordActions()
  const equipmentOnly = { ...AVAILABLE_ARMY_DOCK, showManage: false }
  const { rerender } = render(
    <HeroArmyDock state={equipmentOnly} actions={actions} />,
  )
  const equipment = screen.getByRole('button', {
    name: ARMY_DOCK_LABELS.equipment,
  })

  expect(
    screen.queryByRole('button', { name: ARMY_DOCK_LABELS.moreAccessible }),
  ).not.toBeInTheDocument()

  await user.click(equipment)

  expect(actions.onEquipment).toHaveBeenCalledExactlyOnceWith(equipment)

  const manageOnly = { ...AVAILABLE_ARMY_DOCK, showEquipment: false }

  rerender(<HeroArmyDock state={manageOnly} actions={actions} />)

  await user.click(
    screen.getByRole('button', { name: ARMY_DOCK_LABELS.manage }),
  )
  await user.click(
    screen.getByRole('button', { name: ARMY_DOCK_LABELS.details }),
  )

  expect(actions.onManage).toHaveBeenCalledTimes(1)
  expect(actions.onInspect).toHaveBeenCalledTimes(1)
})

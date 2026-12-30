import { screen, userEvent, within } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'

const decodes = vi.hoisted(() => {
  const failures: Promise<never>[] = []

  HTMLImageElement.prototype.decode = function decode(): Promise<never> {
    const failure = Promise.reject(new Error('decode'))

    failures.push(failure)

    return failure
  }

  return failures
})

import { createTroopActions } from '../../web/troop-actions.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { controlNetworkLimits, passLimits } from './network-limit-fixture.mts'

import type { TroopState } from './troop-actions-panel.dom.test.types.mts'

afterEach(() => {
  vi.restoreAllMocks()
  installScreenComponents().dispose()
  document.body.innerHTML = ''
})

const troopDialogs = () =>
  screen.queryAllByRole('dialog', { name: 'Manage troop' })

const state = (turn = true): TroopState => ({
  mode: 'hero',
  turn,
  armies: [
    {
      id: 4,
      slots: [
        { id: 1, name: 'Pikeman', count: 5 },
        { id: 2, count: 3 },
      ],
    },
  ],
})

it('ignores troop icons that fail to decode', async () => {
  expect(decodes).toHaveLength(2)
  await expect(Promise.allSettled(decodes)).resolves.toHaveLength(2)
})

it('keeps an unchanged panel, ignores stray clicks and closes on turn end', async () => {
  const root = document.createElement('div')
  const opener = document.createElement('button')

  document.body.append(root, opener)
  opener.focus()

  const command = vi.fn()
  const actions = createTroopActions({ root, command, onLeave: vi.fn() })

  actions.close()

  expect(troopDialogs()).toEqual([])

  actions.update(state())
  actions.show(4, 1)

  const [panel] = troopDialogs()

  if (panel === undefined) {
    throw new Error('Missing troop panel')
  }

  const unit = within(panel).getByRole('article')

  expect(unit.textContent).toContain('× 3')

  actions.show(4, 1)

  expect(troopDialogs()).toEqual([panel])

  actions.update(state())

  expect(within(panel).getByRole('article')).toBe(unit)

  await userEvent.click(unit)

  expect(command).not.toHaveBeenCalled()

  opener.remove()
  actions.update(state(false))

  expect(panel.isConnected).toBe(false)
})

it('ends dismissal on a synchronous engine receipt before opening the next confirmation', async () => {
  const limits = controlNetworkLimits()
  const root = document.createElement('div')

  document.body.append(root)

  let latest = state()
  const command = vi.fn().mockImplementationOnce(() => {
    latest = {
      ...latest,
      armies: [{ id: 4, slots: [null, latest.armies[0].slots[1]] }],
    }
    actions.update(latest)
  })
  const actions = createTroopActions({ root, command, onLeave: vi.fn() })

  actions.update(latest)

  const user = userEvent.setup()

  const confirmDismissal = async (slot: number): Promise<HTMLElement> => {
    actions.show(4, slot)

    const [panel] = troopDialogs()

    if (panel === undefined) {
      throw new Error('Missing dismissal panel')
    }

    await user.click(within(panel).getByRole('button', { name: /^Dismiss/u }))
    await user.click(
      within(panel).getByRole<HTMLButtonElement>('button', {
        name: 'Dismiss permanently',
      }),
    )

    return panel
  }

  const firstPanel = await confirmDismissal(0)

  expect(firstPanel.isConnected).toBe(false)
  expect(command).toHaveBeenCalledExactlyOnceWith(113, 4, 0, 1, 5)

  const panel = await confirmDismissal(1)

  expect(limits.map(({ duration }) => duration)).toEqual([5000, 5000])

  await passLimits(limits.slice(0, 1))

  expect(within(panel).getByRole('status').textContent).toBe(
    'Waiting for the game…',
  )
  expect(
    within(panel).getByRole<HTMLButtonElement>('button', {
      name: 'Dismiss permanently',
    }).disabled,
  ).toBe(true)

  await passLimits(limits)

  expect(within(panel).getByRole('status').textContent).toContain(
    'Dismissal not confirmed',
  )
  expect(command.mock.calls).toEqual([
    [113, 4, 0, 1, 5],
    [113, 4, 1, 2, 3],
  ])

  actions.close()
})

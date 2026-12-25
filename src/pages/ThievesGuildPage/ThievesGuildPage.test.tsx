import { act, render, screen, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { orderCodes } from '../../browser/engine/order-codes.mjs'
import { createStateStore } from '../../browser/engine/state-store.mjs'
import { localeSession } from '../../browser/locale-state.mjs'
import { ThievesGuildPage } from './ThievesGuildPage'
import type { StateStore } from '../../browser/engine/state-store.types.mjs'
import type { ThievesGuildScreenState } from '../../browser/thieves-guild-view.mjs'

const RANKINGS: ThievesGuildScreenState = {
  guild: {
    primaryIcons: [40, 41, 42, 43],
    players: [
      {
        color: 0,
        hero: 'Orrin',
        heroPortrait: 4,
        creature: 'Angel',
        creatureId: 12,
        personality: 'Warrior',
        primarySkills: [8, 6, 4, 3],
      },
      { color: 1 },
    ],
    rows: [
      { label: 'Towns', ranks: { 0: 1, 1: 2 } },
      { label: 'Heroes', ranks: { 0: 2, 1: 1 } },
      { label: 'Gold', ranks: { 0: 1 } },
    ],
  },
  view: 'rankings',
  color: 0,
  comparison: null,
}

const send = vi.fn()
const eraseRadar = vi.fn()
const drawRadar = vi.fn(() => eraseRadar)

const actions = {
  chooseView: vi.fn(),
  inspect: vi.fn(),
  compare: vi.fn(),
}

function show(
  extra: Partial<ThievesGuildScreenState> = {},
): StateStore<ThievesGuildScreenState> {
  const state = createStateStore({ ...RANKINGS, ...extra })

  render(<ThievesGuildPage services={{ state, send, actions, drawRadar }} />)

  return state
}

beforeEach(() => {
  localeSession.language = 'en'
  vi.clearAllMocks()
})

it('shows the rankings and closes the guild', async () => {
  const user = userEvent.setup()

  show()

  const table = screen.getByRole('table', { name: 'Kingdom rankings' })
  const gold = within(table).getByRole('row', { name: /^Gold/u })

  expect(
    within(table).getByRole('columnheader', { name: 'Blue' }),
  ).toHaveTextContent('Bl')
  expect(within(gold).getByLabelText('Unknown')).toHaveTextContent('?')
  expect(screen.getByRole('contentinfo')).toHaveTextContent('? = unknown')

  await user.click(screen.getByRole('button', { name: 'Close' }))

  expect(send).toHaveBeenCalledExactlyOnceWith(orderCodes.confirm)
})

it('changes the view from its tabs', async () => {
  const user = userEvent.setup()

  show()

  expect(screen.getByRole('tab', { name: 'Table' })).toHaveAttribute(
    'aria-selected',
    'true',
  )

  await user.click(screen.getByRole('tab', { name: 'Details' }))

  expect(actions.chooseView).toHaveBeenCalledExactlyOnceWith('intelligence')
})

it('describes the inspected kingdom', async () => {
  const user = userEvent.setup()
  const state = show({ view: 'intelligence' })
  const panel = screen.getByRole('tabpanel', { name: 'Details' })

  expect(within(panel).getByRole('img', { name: 'Orrin' })).toBeInTheDocument()
  expect(within(panel).getByRole('img', { name: 'Angel' })).toBeInTheDocument()
  expect(panel).toHaveTextContent('Personality Warrior')

  await user.click(screen.getByRole('combobox', { name: 'Kingdom to inspect' }))
  await user.click(await screen.findByRole('option', { name: 'Blue' }))

  expect(actions.inspect).toHaveBeenCalledExactlyOnceWith(1)

  act(() => state.publish({ ...RANKINGS, view: 'intelligence', color: 1 }))

  expect(within(panel).queryByRole('img', { name: 'Orrin' })).toBeNull()
})

it('explains a guild without any kingdom', () => {
  show({ guild: {}, view: 'intelligence', color: null })

  expect(screen.getByText('No intelligence available.')).toBeInTheDocument()
  expect(
    screen.getByRole('combobox', { name: 'Kingdom to inspect' }),
  ).toHaveAttribute('aria-disabled', 'true')
})

it('draws the radar and erases it with its view', async () => {
  const user = userEvent.setup()
  const state = show({ view: 'radar' })

  expect(drawRadar).toHaveBeenCalledOnce()

  await user.click(screen.getByRole('combobox', { name: 'Compare with' }))
  await user.click(await screen.findByRole('option', { name: 'Blue' }))

  expect(actions.compare).toHaveBeenCalledExactlyOnceWith(1)

  act(() => state.publish({ ...RANKINGS, view: 'radar', comparison: 1 }))

  expect(eraseRadar).toHaveBeenCalledOnce()
  expect(screen.getByRole('status')).toHaveTextContent('Not enough')
  expect(screen.getAllByRole('listitem')).toHaveLength(3)

  await user.click(screen.getByRole('combobox', { name: 'Compare with' }))
  await user.click(await screen.findByRole('option', { name: 'No comparison' }))

  expect(actions.compare).toHaveBeenLastCalledWith(null)
})

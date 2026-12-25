import { act, render, screen, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { createStateStore } from '../../browser/engine/state-store.mjs'
import { localeSession } from '../../browser/locale-state.mjs'
import { WeeklyRecruitsPage } from './WeeklyRecruitsPage'
import type { StateStore } from '../../browser/engine/state-store.types.mjs'
import type { WeeklyRecruitsScreenState } from '../../browser/weekly-recruits.mjs'

const PIKEMAN = { id: 0, key: 'core:pikeman', name: 'Pikeman', built: true }
const HALBERDIER = {
  id: 1,
  key: 'core:halberdier',
  name: 'Halberdier',
  built: false,
}
const CENTAUR = { id: 14, key: 'core:centaur', name: 'Centaur', built: true }

const CASTLE = {
  id: 1,
  name: 'Castle',
  weeklyRecruits: [{ count: 5, growth: 14, forms: [PIKEMAN, HALBERDIER] }],
}
const RAMPART = {
  id: 2,
  name: 'Rampart',
  weeklyRecruits: [{ count: 3, summoned: true, forms: [CENTAUR] }],
}

const TWO_TOWNS: WeeklyRecruitsScreenState = {
  recruits: {
    weeklyRecruitsReady: true,
    monsterWeekDetails: 'Week of the <Archangel>',
    towns: [CASTLE, RAMPART],
  },
  daysLeft: 5,
  townId: CASTLE.id,
}

const chooseTown = vi.fn()

function show(
  shown: WeeklyRecruitsScreenState,
): StateStore<WeeklyRecruitsScreenState> {
  const state = createStateStore(shown)

  render(<WeeklyRecruitsPage services={{ state, chooseTown }} />)

  return state
}

beforeEach(() => {
  localeSession.language = 'en'
  vi.clearAllMocks()
})

it('announces the wait, then the week without any town', () => {
  const state = show({ recruits: {}, daysLeft: 0, townId: undefined })

  expect(screen.getByRole('status')).toHaveTextContent('Loading recruits…')

  act(() =>
    state.publish({
      recruits: { weeklyRecruitsReady: true, monsterWeekDetails: 'Calm week' },
      daysLeft: 0,
      townId: undefined,
    }),
  )

  expect(screen.getByText('Calm week')).toBeInTheDocument()
  expect(screen.getByText('No towns under your control.')).toBeInTheDocument()
})

it('shows the stock, the forecast and the locked forms', () => {
  show(TWO_TOWNS)

  const table = screen.getByRole('table', { name: 'Recruits by level' })
  const pikemen = within(table).getByRole('row', { name: /Pikeman/u })

  expect(within(pikemen).getByRole('cell', { name: '5' })).toBeInTheDocument()
  expect(within(pikemen).getByRole('cell', { name: '+14' })).toBeInTheDocument()
  expect(
    within(pikemen).getByRole('img', { name: 'Locked' }),
  ).toBeInTheDocument()
  expect(within(pikemen).getByRole('img', { name: 'Pikeman' })).toHaveAttribute(
    'data-creature-key',
    'core:pikeman',
  )
  expect(screen.getByText('Week of the <Archangel>')).toBeInTheDocument()
})

it('asks for another town and shows its recruits', async () => {
  const user = userEvent.setup()
  const state = show(TWO_TOWNS)

  await user.click(screen.getByRole('combobox', { name: 'Town' }))
  await user.click(await screen.findByRole('option', { name: 'Rampart' }))

  expect(chooseTown).toHaveBeenCalledExactlyOnceWith(RAMPART.id)

  act(() => state.publish({ ...TWO_TOWNS, townId: RAMPART.id }))

  expect(
    screen.getByRole('row', { name: /Centaur.*Summoning portal/u }),
  ).toBeInTheDocument()
  expect(screen.queryByRole('row', { name: /Pikeman/u })).toBeNull()
  expect(screen.getByRole('combobox', { name: 'Town' })).toHaveFocus()
})

it('names the only town without offering a choice', () => {
  show({ ...TWO_TOWNS, recruits: { ...TWO_TOWNS.recruits, towns: [CASTLE] } })

  expect(screen.getByRole('heading', { name: 'Castle' })).toBeInTheDocument()
  expect(screen.queryByRole('combobox')).toBeNull()
})

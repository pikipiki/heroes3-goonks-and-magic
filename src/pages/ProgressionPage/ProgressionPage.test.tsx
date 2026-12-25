import { act, render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { createStateStore } from '../../browser/engine/state-store.mjs'
import { localeSession } from '../../browser/locale-state.mjs'
import { ProgressionPage } from './ProgressionPage'
import type { ProgressionChoice } from '../../browser/engine/progression-schema.mjs'
import type { StateStore } from '../../browser/engine/state-store.types.mjs'
import type { CareerDescription } from '../../browser/progression-choices.mjs'
import type { ProgressionScreenState } from '../../browser/progression-session.types.mjs'

const TOWER: ProgressionScreenState = {
  dialog: {
    progression: 'tower',
    queryId: 9,
    title: 'Emerald Tower',
    lines: ['Pay 3000 gold'],
    choices: [
      {
        label: 'Alpha\nVitality',
        familyId: 1,
        familyName: 'Alpha',
        icon: 4,
        selectable: true,
        selected: true,
      },
      {
        label: 'Beta\nPower',
        familyId: 2,
        familyName: 'Beta',
        selectable: true,
        selected: false,
      },
    ],
  },
  family: 1,
  requested: null,
  confirming: false,
  query: '5:9',
}

const CAREER: ProgressionScreenState = {
  ...TOWER,
  dialog: {
    ...TOWER.dialog,
    progression: 'commander-career',
    choices: [{ label: 'Fighter', selectable: true, selected: true }],
  },
  family: null,
}

const actions = {
  choose: vi.fn(),
  chooseFamily: vi.fn(),
  confirm: vi.fn(),
  cancel: vi.fn(),
}

const paintIcon = vi.fn()

function describe({ label }: ProgressionChoice): CareerDescription {
  return {
    name: label,
    effects: { modifiers: 'Attack +20%', growing: 'Damage', unique: '' },
  }
}

function open(
  screenState: ProgressionScreenState,
): StateStore<ProgressionScreenState> {
  const state = createStateStore(screenState)

  render(<ProgressionPage services={{ state, actions, describe, paintIcon }} />)

  return state
}

beforeEach(() => {
  vi.clearAllMocks()
  localeSession.language = 'en'
})

it('chooses, buys and leaves the tower', async () => {
  const user = userEvent.setup()

  open(TOWER)

  expect(
    screen.getByRole('heading', { name: 'Emerald Tower' }),
  ).toBeInTheDocument()
  expect(paintIcon).toHaveBeenCalled()

  await user.click(screen.getByRole('button', { name: /^Vitality/u }))
  await user.click(screen.getByRole('button', { name: 'Confirm purchase' }))
  await user.click(screen.getByRole('button', { name: 'Leave without paying' }))
  await user.click(screen.getByRole('button', { name: 'Close' }))

  expect(actions.choose).toHaveBeenCalledExactlyOnceWith(0)
  expect(actions.confirm).toHaveBeenCalledOnce()
  expect(actions.cancel).toHaveBeenCalledTimes(2)
})

it('shows another family', async () => {
  const user = userEvent.setup()
  const state = open(TOWER)

  await user.click(screen.getByRole('combobox', { name: 'Goonk family' }))
  await user.click(await screen.findByRole('option', { name: 'Beta' }))

  expect(actions.chooseFamily).toHaveBeenCalledExactlyOnceWith(2)

  act(() => state.publish({ ...TOWER, family: 2, requested: 1 }))

  expect(screen.getByRole('button', { name: /^Power/u })).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /^Vitality/u })).toBeNull()
  expect(screen.getByText('Selecting…')).toBeInTheDocument()
  expect(
    screen.getByRole('button', { name: 'Confirm purchase' }),
  ).toBeDisabled()
})

it('opens the rules and the price', async () => {
  const user = userEvent.setup()

  open(TOWER)

  const rules = screen.getByRole('button', { name: 'Rules and price' })

  expect(rules).toHaveAttribute('aria-expanded', 'false')

  await user.click(rules)

  expect(rules).toHaveAttribute('aria-expanded', 'true')
  expect(screen.getByText('Pay 3000 gold')).toBeInTheDocument()
})

it('presents a commander career without a price', () => {
  open(CAREER)

  expect(
    screen.getByText('Choose a specialization for your commander.'),
  ).toBeInTheDocument()
  expect(
    screen.getByRole('button', {
      name: /^Fighter.*Starting profile · Attack \+20%.*Improves with kills · Damage/u,
    }),
  ).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Rules and price' })).toBeNull()
  expect(
    screen.queryByRole('button', { name: 'Leave without paying' }),
  ).toBeNull()
})

import { act, render, screen, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { createStateStore } from '../../browser/engine/state-store.mjs'
import { localeSession } from '../../browser/locale-state.mjs'
import { HallForm } from '../../components/recruitment/HallForm/HallForm'
import { RecruitmentHallPage } from './RecruitmentHallPage'
import type { StateStore } from '../../browser/engine/state-store.types.mjs'
import type { PriceCreature } from '../../browser/recruitment-hall-session.types.mjs'
import type { HallScreenState } from '../../browser/recruitment-hall-state.types.mjs'
import type { HallUnit } from '../../browser/recruitment-stock.mjs'

const GOLD_ICON = './gold.png'

const PIKEMAN: HallUnit = {
  id: 1,
  level: 0,
  rank: 0,
  name: 'Pikeman',
  attack: 4,
  defense: 5,
  damageMin: 1,
  damageMax: 3,
  health: 10,
  speed: 4,
  built: true,
  count: 5,
  cost: [60],
}

const PALADIN: HallUnit = {
  ...PIKEMAN,
  id: 3,
  rank: 6,
  name: 'Paladin',
  built: false,
  requiredBuildingId: 30,
}

const HALL: HallScreenState = {
  hall: {
    turn: true,
    resources: [500],
    armies: [{ slots: [null] }],
    buildings: [{ id: 30 }],
  },
  families: [
    { level: 0, label: '{Spear}', count: 5, variants: [PIKEMAN, PALADIN] },
    { level: 1, count: 1, variants: [{ ...PIKEMAN, id: 4, name: 'Archer' }] },
  ],
  selectedId: PIKEMAN.id,
  amount: 2,
  typed: null,
  pending: false,
}

const actions = {
  select: vi.fn(),
  press: vi.fn(),
  inspect: vi.fn(),
  changeAmount: vi.fn(),
  typeAmount: vi.fn(),
  leaveAmount: vi.fn(),
  purchase: vi.fn(),
  unlock: vi.fn(),
  recruitAll: vi.fn(),
  close: vi.fn(),
}
const detach = vi.fn()
const attach = vi.fn(() => detach)

const pricesOf: PriceCreature = ([gold = 0], quantity) => [
  { name: 'Gold', picture: GOLD_ICON, amount: String(gold * quantity) },
  { name: 'Mithril', picture: '', amount: '1' },
]

function show(
  extra: Partial<HallScreenState> = {},
): StateStore<HallScreenState> {
  const state = createStateStore<HallScreenState>({ ...HALL, ...extra })

  render(
    <RecruitmentHallPage
      services={{
        state,
        actions,
        pricesOf,
        attachList: attach,
        attachPicture: attach,
      }}
    />,
  )

  return state
}

beforeEach(() => {
  localeSession.language = 'en'
  vi.clearAllMocks()
})

it('includes the visible rank in the button name when a form has no name', () => {
  const description = 'Form I, unlocked'

  render(
    <HallForm
      form={{
        unitId: PIKEMAN.id,
        name: '',
        label: description,
        rank: 'I',
        locked: false,
        selected: false,
        cost: PIKEMAN.cost ?? [],
      }}
      price="60"
      lockLabel="Locked"
      attachPicture={attach}
      onPress={actions.press}
      onFocus={actions.select}
    />,
  )

  expect(screen.getByRole('button', { name: /^I\s*60$/u })).toHaveAttribute(
    'aria-description',
    description,
  )
})

it('shows each family, its stock and its forms', () => {
  show()

  const families = screen.getByLabelText('Creature evolution families')

  expect(
    within(families)
      .getAllByRole('heading', { level: 3 })
      .map((title) => title.textContent),
  ).toEqual(['Spear', 'Tier 2'])
  expect(within(families).getByText('5 available')).toBeInTheDocument()

  const pikeman = screen.getByRole('button', {
    name: /^Pikeman.*60/u,
  })
  const paladin = screen.getByRole('button', {
    name: /^Paladin.*Locked/u,
  })

  expect(pikeman).toHaveAttribute('aria-pressed', 'true')
  expect(pikeman).toHaveAttribute(
    'aria-description',
    'Pikeman, form I, unlocked',
  )
  expect(paladin).toHaveAttribute('aria-description', 'Paladin, form 7, locked')
  expect(within(pikeman).getByRole('img', { name: 'Gold' })).toHaveAttribute(
    'src',
    GOLD_ICON,
  )
  expect(within(pikeman).getByText('Mithril')).toBeInTheDocument()
  expect(paladin).toHaveTextContent('Locked')
})

it('describes the chosen creature and the total price', () => {
  show()

  const offer = screen.getByRole('region', {
    name: 'Selected creature recruitment',
  })

  expect(
    within(offer).getByRole('heading', { name: 'Pikeman' }),
  ).toBeInTheDocument()
  expect(within(offer).getByLabelText('Total cost')).toHaveTextContent('120')
  expect(
    within(offer)
      .getAllByRole('definition')
      .map((value) => value.textContent),
  ).toEqual(['4', '5', '1–3', '10', '4'])
})

it('reports each action of the player', async () => {
  const user = userEvent.setup()

  show()
  await user.click(screen.getByRole('button', { name: /^Paladin.*Locked/u }))
  await user.click(screen.getByRole('button', { name: 'Decrease quantity' }))
  await user.click(screen.getByRole('button', { name: 'Increase quantity' }))
  await user.click(screen.getByRole('button', { name: 'Max' }))
  await user.type(
    screen.getByRole('spinbutton', { name: 'Recruit quantity' }),
    '5',
  )
  await user.click(screen.getByRole('button', { name: 'Recruit 2' }))
  await user.click(screen.getByRole('button', { name: 'Details' }))
  await user.click(screen.getByRole('button', { name: 'Recruit all' }))
  await user.click(screen.getByRole('button', { name: 'Close' }))

  expect(actions.select).toHaveBeenCalledExactlyOnceWith(PALADIN.id)
  expect(actions.press).toHaveBeenCalledExactlyOnceWith(PALADIN.id)
  expect(actions.changeAmount.mock.calls).toEqual([[1], [3], [5]])
  expect(actions.typeAmount).toHaveBeenCalledExactlyOnceWith('25')
  expect(actions.leaveAmount).toHaveBeenCalledOnce()
  expect(actions.purchase).toHaveBeenCalledOnce()
  expect(actions.inspect).toHaveBeenCalledExactlyOnceWith(PIKEMAN.id)
  expect(actions.recruitAll).toHaveBeenCalledOnce()
  expect(actions.close).toHaveBeenCalledOnce()
  expect(actions.unlock).not.toHaveBeenCalled()
})

it('leads to the dwelling of a locked creature', async () => {
  const user = userEvent.setup()

  show({ selectedId: PALADIN.id, amount: 0 })

  expect(screen.getByLabelText('Unit cost')).toHaveTextContent('60')
  expect(screen.getByRole('button', { name: 'Max' })).toBeDisabled()

  await user.click(screen.getByRole('button', { name: /^How to unlock/u }))

  expect(actions.unlock).toHaveBeenCalledOnce()
  expect(actions.purchase).not.toHaveBeenCalled()
})

it('waits for the engine and offers nothing outside the turn', () => {
  const state = show({ pending: true })

  expect(screen.getByRole('button', { name: 'Recruiting…' })).toBeDisabled()
  expect(screen.getByRole('spinbutton')).toBeDisabled()

  act(() => state.publish({ ...HALL, hall: { ...HALL.hall, turn: false } }))

  expect(
    screen.getByRole('button', { name: 'Available on your turn' }),
  ).toBeDisabled()
  expect(screen.getByRole('button', { name: 'Recruit all' })).toBeDisabled()
})

it('keeps the title and the empty list of a town without creatures', () => {
  show({ families: [], selectedId: null })

  expect(
    screen.getByRole('heading', { name: 'Recruitment hall' }),
  ).toBeInTheDocument()
  expect(
    screen.queryByRole('region', { name: 'Selected creature recruitment' }),
  ).toBeNull()
})

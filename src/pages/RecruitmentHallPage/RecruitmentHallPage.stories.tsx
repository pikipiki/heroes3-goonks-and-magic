import { expect, fn, within } from 'storybook/test'
import { createStateStore } from '../../browser/engine/state-store.mjs'
import { localeSession } from '../../browser/locale-state.mjs'
import { RecruitmentHallPage } from './RecruitmentHallPage'
import type { Meta, StoryObj } from '@storybook/react-vite'
import type { StateStore } from '../../browser/engine/state-store.types.mjs'
import type { RecruitmentHallServices } from '../../browser/recruitment-hall-session.types.mjs'
import type { HallScreenState } from '../../browser/recruitment-hall-state.types.mjs'
import type { HallUnit } from '../../browser/recruitment-stock.mjs'
import type { ResourcePrice } from '../../browser/resource-prices.types.mjs'

const GOLD_ICON = './web/h3-theme/resource-gold.png'
const RELEASE_NATIVE = fn<() => void>()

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
const HALBERDIER: HallUnit = {
  ...PIKEMAN,
  id: 3,
  rank: 1,
  name: 'Halberdier',
  built: false,
  cost: [75],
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
    { level: 0, label: 'Spear', count: 5, variants: [PIKEMAN, HALBERDIER] },
  ],
  selectedId: PIKEMAN.id,
  amount: 2,
  typed: null,
  pending: false,
}
const LOCKED_HALL: HallScreenState = {
  ...HALL,
  selectedId: HALBERDIER.id,
  amount: 0,
}

function pricesOf(
  [gold = 0]: readonly number[],
  quantity: number,
): readonly ResourcePrice[] {
  const amount = String(gold * quantity)

  return [{ name: 'Gold', picture: GOLD_ICON, amount }]
}

function attachNative(): () => void {
  return RELEASE_NATIVE
}

function recruitmentFixture(
  initial: HallScreenState,
): RecruitmentHallServices & { readonly state: StateStore<HallScreenState> } {
  const state = createStateStore(initial)

  function select(unitId: number): void {
    state.publish({ ...state.read(), selectedId: unitId })
  }

  function changeAmount(amount: number): void {
    state.publish({ ...state.read(), amount, typed: null })
  }

  function typeAmount(typed: string): void {
    state.publish({ ...state.read(), typed })
  }

  function leaveAmount(): void {
    state.publish({ ...state.read(), typed: null })
  }

  function purchase(): void {
    state.publish({ ...state.read(), pending: true })
  }

  return {
    state,
    pricesOf,
    attachList: attachNative,
    attachPicture: attachNative,
    actions: {
      select: fn(select),
      press: fn(select),
      inspect: fn(),
      changeAmount: fn(changeAmount),
      typeAmount: fn(typeAmount),
      leaveAmount: fn(leaveAmount),
      purchase: fn(purchase),
      unlock: fn(),
      recruitAll: fn(),
      close: fn(),
    },
  }
}

const SERVICES = recruitmentFixture(HALL)
const LOCKED_SERVICES = recruitmentFixture(LOCKED_HALL)

function setupStory(): () => void {
  const language = localeSession.language

  localeSession.language = 'en'
  SERVICES.state.publish(HALL)
  LOCKED_SERVICES.state.publish(LOCKED_HALL)

  return () => {
    localeSession.language = language
  }
}

const meta = {
  title: 'Pages/Hall de recrutement',
  component: RecruitmentHallPage,
  args: { services: SERVICES },
  beforeEach: setupStory,
} satisfies Meta<typeof RecruitmentHallPage>

export default meta

type Story = StoryObj<typeof meta>

const recruit: Story['play'] = async ({ canvas, userEvent }) => {
  const offer = canvas.getByRole('region', {
    name: 'Selected creature recruitment',
  })
  const quantity = within(offer).getByRole('spinbutton', {
    name: 'Recruit quantity',
  })
  const total = within(offer).getByLabelText('Total cost')

  await expect(canvas.getByText('5 available')).toBeVisible()
  await expect(quantity).toHaveValue(2)
  await expect(total).toHaveTextContent('120')
  await userEvent.click(
    within(offer).getByRole('button', { name: 'Increase quantity' }),
  )

  await expect(quantity).toHaveValue(3)
  await expect(total).toHaveTextContent('180')
  await userEvent.click(
    within(offer).getByRole('button', { name: 'Recruit 3' }),
  )

  await expect(
    canvas.getByRole('button', { name: 'Recruiting…' }),
  ).toBeDisabled()
  await expect(quantity).toBeDisabled()
}

const readLocked: Story['play'] = async ({
  args: {
    services: {
      actions: { unlock },
    },
  },
  canvas,
  userEvent,
}) => {
  await expect(canvas.getByLabelText('Unit cost')).toHaveTextContent('75')
  await expect(canvas.getByRole('button', { name: 'Max' })).toBeDisabled()
  await userEvent.click(canvas.getByRole('button', { name: /^How to unlock/u }))

  await expect(unlock).toHaveBeenCalledOnce()
}

export const QuantiteEtAttenteDuMoteur: Story = { play: recruit }

export const EvolutionVerrouillee: Story = {
  args: { services: LOCKED_SERVICES },
  play: readLocked,
}

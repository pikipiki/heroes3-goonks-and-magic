import { useState } from 'react'
import { expect, fn, within } from 'storybook/test'
import { createStateStore } from '../../browser/engine/state-store.mjs'
import { EMPTY_CHOICE } from '../../browser/hill-fort-choice.mjs'
import { getLanguage } from '../../browser/locale-state.mjs'
import { readMessage } from '../../i18n/messages'
import { HillFortPage } from './HillFortPage'
import type { Meta, StoryObj } from '@storybook/react-vite'
import type { ReactElement } from 'react'
import type { FortSession } from '../../browser/hill-fort-choice.types.mjs'
import type { HillFortServices } from '../../browser/hill-fort.mjs'
import type { ResourcePrice } from '../../browser/resource-prices.types.mjs'
import type { HillFortPageProps } from './HillFortPage.types'

const GOLD_PRICE = 360
const WOOD_PRICE = 2
const FORT_HASH = 41
const PIKEMAN_SLOT = 0

const OPEN_FORT: FortSession = {
  ...EMPTY_CHOICE,
  fort: {
    windowToken: 7,
    turn: true,
    resources: [WOOD_PRICE, GOLD_PRICE],
    hillFort: {
      hash: FORT_HASH,
      armyId: 5,
      title: 'Hill Fort',
      units: [
        {
          slot: PIKEMAN_SLOT,
          name: 'Pikeman',
          count: 12,
          available: true,
          limited: false,
          targetName: 'Halberdier',
          cost: [WOOD_PRICE, GOLD_PRICE],
        },
        {
          slot: 1,
          name: 'Archer',
          count: 3,
          available: true,
          limited: false,
          cost: [],
        },
        { slot: 2, name: 'Angel', count: 1, available: false, limited: false },
      ],
    },
  },
}

function priceOf(value: number): ResourcePrice {
  const language = getLanguage()
  const isGold = value === GOLD_PRICE
  const wood = language === 'fr' ? 'Bois' : 'Wood'
  const name = isGold ? readMessage('resource.gold', language) : wood
  const picture = isGold
    ? '/web/h3-theme/resource-gold.png'
    : '/web/h3-theme/resource-wood.png'
  const amount = String(value)

  return { name, picture, amount }
}

function pricesOf(cost: readonly number[]): readonly ResourcePrice[] {
  return cost.map(priceOf)
}

function fortServices(initial: FortSession): HillFortServices {
  const state = createStateStore(initial)
  const actions = {
    toggleTroop: fn(),
    toggleAll: fn(),
    upgrade: fn(),
    cancel: fn(),
    close: fn(),
  }

  return { state, actions, pricesOf }
}

function FortPreview({
  services: {
    state: initial,
    actions: { toggleTroop, ...actions },
    pricesOf,
  },
}: HillFortPageProps): ReactElement {
  const [state] = useState(() => createStateStore(initial.read()))

  function chooseTroop(slot: number): void {
    const current = state.read()
    const selected = current.selected.includes(slot)
      ? current.selected.filter((chosen) => chosen !== slot)
      : [...current.selected, slot]

    state.publish({ ...current, selected })
    toggleTroop(slot)
  }

  const storyActions = { ...actions, toggleTroop: chooseTroop }

  return <HillFortPage services={{ state, actions: storyActions, pricesOf }} />
}

const meta = {
  title: 'Pages/Fort de la colline',
  component: HillFortPage,
  render: FortPreview,
  args: { services: fortServices(OPEN_FORT) },
} satisfies Meta<typeof HillFortPage>

export default meta

type Story = StoryObj<typeof meta>

const chooseFromArmy: Story['play'] = async ({
  args: {
    services: {
      actions: { toggleTroop },
    },
  },
  canvas,
  userEvent,
}) => {
  const army = readMessage('hillFort.army', getLanguage())
  const region = canvas.getByRole('region', { name: army })
  const pikeman = within(region).getByRole('checkbox', { name: 'Pikeman' })

  await expect(
    within(region).getByRole('checkbox', { name: 'Angel' }),
  ).toBeDisabled()

  await userEvent.click(pikeman)

  await expect(pikeman).toBeChecked()
  await expect(toggleTroop).toHaveBeenCalledWith(PIKEMAN_SLOT)
}

const checkPendingUpgrade: Story['play'] = async ({ canvas }) => {
  const language = getLanguage()
  const closeLabel = readMessage('common.close', language)
  const upgrading = readMessage('hillFort.upgrading', language)

  await expect(canvas.getByText(upgrading)).toBeVisible()
  await expect(canvas.getByRole('button', { name: closeLabel })).toBeDisabled()
}

export const ChoisirUneTroupe: Story = { play: chooseFromArmy }

export const AmeliorationEnCours: Story = {
  args: {
    services: fortServices({
      ...OPEN_FORT,
      selected: [PIKEMAN_SLOT],
      confirming: true,
      pending: FORT_HASH,
    }),
  },
  play: checkPendingUpgrade,
}

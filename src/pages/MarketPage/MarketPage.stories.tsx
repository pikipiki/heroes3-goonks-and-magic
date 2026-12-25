import { useState } from 'react'
import { expect, fn, screen } from 'storybook/test'
import { orderCodes } from '../../browser/engine/order-codes.mjs'
import { createStateStore } from '../../browser/engine/state-store.mjs'
import { getLanguage } from '../../browser/locale-state.mjs'
import { EMPTY_DRAFT } from '../../browser/market-exchange.mjs'
import { readMessage } from '../../i18n/messages'
import { MarketPage } from './MarketPage'
import type { Meta, StoryObj } from '@storybook/react-vite'
import type { ReactElement } from 'react'
import type { MarketState } from '../../browser/engine/market-schema.mjs'
import type { MarketScreenState } from '../../browser/market-actions.types.mjs'
import type { MarketServices } from '../../browser/marketplace.mjs'
import type { MarketPageProps } from './MarketPage.types'

const WOOD = 0
const GOLD = 6
const LOAN_AMOUNT = 1000
const OFFER = { ...EMPTY_DRAFT, give: WOOD, receive: GOLD, lots: 2 }

const MARKET: MarketState = {
  turn: true,
  resources: [20, 0, 10, 0, 0, 0, 25000],
  resourceTypes: [],
  marketQuotes: [[WOOD, GOLD, 2, 25]],
  loanBank: {
    loan: null,
    offers: [
      { resource: WOOD, limit: 5 },
      { resource: GOLD, limit: 5000 },
    ],
  },
}

const FIRST_VIEW: MarketScreenState = {
  market: MARKET,
  draft: OFFER,
  bankOpen: false,
}

function pictureOf(resource: { readonly key: string }): string {
  return resource.key === 'gold' ? '/web/h3-theme/resource-gold.png' : ''
}

function marketServices(initial: MarketScreenState): MarketServices {
  const state = createStateStore(initial)
  const send = fn()
  const showClassic = fn()
  const detach = fn()
  const attach = fn(() => detach)
  const sections = { give: attach, receive: attach }
  const actions = {
    choose: fn(),
    changeLots: fn(),
    typeLots: fn(),
    leaveLots: fn(),
    trade: fn(),
    showBank: fn(),
  }

  return { state, send, actions, sections, pictureOf, showClassic }
}

function MarketPreview({
  services: { state: initial, send, actions, sections, pictureOf, showClassic },
}: MarketPageProps): ReactElement {
  const [state] = useState(() => createStateStore(initial.read()))

  return (
    <MarketPage
      services={{ state, send, actions, sections, pictureOf, showClassic }}
    />
  )
}

const meta = {
  title: 'Pages/Marché',
  component: MarketPage,
  render: MarketPreview,
  args: { services: marketServices(FIRST_VIEW) },
} satisfies Meta<typeof MarketPage>

export default meta

type Story = StoryObj<typeof meta>

const exchangeResources: Story['play'] = async ({
  args: {
    services: {
      actions: { trade },
    },
  },
  canvas,
  userEvent,
}) => {
  const language = getLanguage()
  const title = readMessage('market.title', language)
  const total = readMessage('market.total', language)
  const exchange = readMessage('market.exchange', language)

  function isTotal(name: string): boolean {
    return name.startsWith(total)
  }

  await expect(canvas.getByRole('heading', { name: title })).toBeVisible()
  await expect(canvas.getByRole('status', { name: isTotal })).toBeVisible()

  await userEvent.click(canvas.getByRole('button', { name: exchange }))

  await expect(trade).toHaveBeenCalledOnce()
}

const checkWaitingExchange: Story['play'] = async ({ canvas }) => {
  const waiting = readMessage('market.waiting', getLanguage())
  const exchange = canvas.getByRole('button', { name: waiting })

  await expect(exchange).toBeDisabled()
  await expect(exchange).toHaveAttribute('aria-busy', 'true')
  await expect(canvas.getByRole('status')).toHaveTextContent(waiting)
}

const borrowGold: Story['play'] = async ({
  args: {
    services: { send },
  },
  canvas,
  userEvent,
}) => {
  const language = getLanguage()
  const resource = readMessage('loanBank.resource', language)
  const amount = readMessage('loanBank.amount', language)
  const borrow = readMessage('loanBank.borrow', language)
  const gold = readMessage('resource.gold', language)
  const input = canvas.getByRole('spinbutton', { name: amount })
  const submit = canvas.getByRole('button', { name: borrow })

  await userEvent.click(canvas.getByRole('combobox', { name: resource }))
  await userEvent.click(await screen.findByRole('option', { name: gold }))
  await userEvent.clear(input)

  await expect(submit).toBeDisabled()

  await userEvent.type(input, String(LOAN_AMOUNT))
  await userEvent.click(submit)

  await expect(send).toHaveBeenCalledWith(
    orderCodes.borrowResources,
    GOLD,
    LOAN_AMOUNT,
  )
}

export const EchangerDeuxLots: Story = { play: exchangeResources }

export const EchangeEnCours: Story = {
  args: {
    services: marketServices({
      ...FIRST_VIEW,
      draft: { ...OFFER, status: 'waiting' },
    }),
  },
  play: checkWaitingExchange,
}

export const BanqueDePrets: Story = {
  args: { services: marketServices({ ...FIRST_VIEW, bankOpen: true }) },
  play: borrowGold,
}

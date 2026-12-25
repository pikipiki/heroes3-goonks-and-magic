import { render, screen, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { orderCodes } from '../../browser/engine/order-codes.mjs'
import { createStateStore } from '../../browser/engine/state-store.mjs'
import { localeSession } from '../../browser/locale-state.mjs'
import { EMPTY_DRAFT } from '../../browser/market-exchange.mjs'
import { MarketPage } from './MarketPage'
import type { MarketState } from '../../browser/engine/market-schema.mjs'
import type { MarketScreenState } from '../../browser/market-actions.types.mjs'

const WOOD = 0
const GOLD = 6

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
  draft: EMPTY_DRAFT,
  bankOpen: false,
}

const OFFER = { ...EMPTY_DRAFT, give: WOOD, receive: GOLD, lots: 2 }

const send = vi.fn()
const showClassic = vi.fn()
const detach = vi.fn()
const attach = vi.fn(() => detach)

const actions = {
  choose: vi.fn(),
  changeLots: vi.fn(),
  typeLots: vi.fn(),
  leaveLots: vi.fn(),
  trade: vi.fn(),
  showBank: vi.fn(),
}

function pictureOf(resource: { readonly key: string }): string {
  return resource.key === 'gold' ? './gold.png' : ''
}

function show(extra: Partial<MarketScreenState> = {}): void {
  render(
    <MarketPage
      services={{
        state: createStateStore({ ...FIRST_VIEW, ...extra }),
        send,
        actions,
        sections: { give: attach, receive: attach },
        pictureOf,
        showClassic,
      }}
    />,
  )
}

beforeEach(() => {
  localeSession.language = 'en'
  vi.clearAllMocks()
})

it('chooses a resource on each side', async () => {
  const user = userEvent.setup()

  show()

  const give = screen.getByRole('region', { name: 'You give' })
  const receive = screen.getByRole('region', { name: 'You receive' })

  await user.click(within(give).getByRole('button', { name: 'Wood 20' }))
  await user.click(within(receive).getByRole('button', { name: 'Gold' }))

  expect(actions.choose.mock.calls).toEqual([
    ['give', WOOD],
    ['receive', GOLD],
  ])
  expect(attach).toHaveBeenCalledTimes(2)
  expect(screen.getByRole('status')).toHaveTextContent(
    'Choose two different resources.',
  )
  expect(screen.getByRole('button', { name: 'Exchange' })).toBeDisabled()
})

it('changes the lots and sends the exchange', async () => {
  const user = userEvent.setup()

  show({ draft: OFFER })

  expect(
    screen.getByRole('status', { name: 'Trade total: 4 Wood → 50 Gold' }),
  ).toBeInTheDocument()
  expect(screen.getByRole('img', { name: 'Gold' })).toHaveAttribute(
    'src',
    './gold.png',
  )

  await user.click(screen.getByRole('button', { name: 'Fewer lots' }))
  await user.click(screen.getByRole('button', { name: 'More lots' }))
  await user.click(screen.getByRole('button', { name: 'Max' }))
  await user.type(screen.getByRole('spinbutton', { name: 'Lots' }), '5')
  await user.click(screen.getByRole('button', { name: 'Exchange' }))

  expect(actions.changeLots.mock.calls).toEqual([[1], [3], [10]])
  expect(actions.typeLots).toHaveBeenCalledExactlyOnceWith('25')
  expect(actions.leaveLots).toHaveBeenCalledOnce()
  expect(actions.trade).toHaveBeenCalledOnce()
})

it('shows that the engine is answering', () => {
  show({ draft: { ...OFFER, status: 'waiting' } })

  const exchange = screen.getByRole('button', { name: 'Exchanging…' })

  expect(exchange).toBeDisabled()
  expect(exchange).toHaveAttribute('aria-busy', 'true')
  expect(screen.getByRole('status')).toHaveTextContent('Exchanging…')
})

it('leaves the market, opens the classic view and the bank', async () => {
  const user = userEvent.setup()

  show()
  await user.click(screen.getByRole('button', { name: 'Classic' }))
  await user.click(screen.getByRole('button', { name: 'Loan bank' }))
  await user.click(screen.getByRole('button', { name: 'Close' }))

  expect(showClassic).toHaveBeenCalledOnce()
  expect(actions.showBank).toHaveBeenCalledExactlyOnceWith(true)
  expect(send).toHaveBeenCalledExactlyOnceWith(orderCodes.closeMarket)
})

it('borrows the chosen resource', async () => {
  const user = userEvent.setup()

  show({ bankOpen: true })

  const amount = screen.getByRole('spinbutton', { name: 'Amount' })

  await user.click(screen.getByRole('combobox', { name: 'Resource' }))
  await user.click(await screen.findByRole('option', { name: 'Gold' }))
  await user.clear(amount)

  expect(screen.getByRole('button', { name: 'Borrow' })).toBeDisabled()

  await user.type(amount, '1000')

  expect(screen.getByText('Total repayment 1,300')).toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: 'Borrow' }))

  expect(send).toHaveBeenCalledExactlyOnceWith(
    orderCodes.borrowResources,
    GOLD,
    1000,
  )

  await user.click(screen.getByRole('button', { name: 'Market' }))

  expect(actions.showBank).toHaveBeenCalledExactlyOnceWith(false)
})

it('shows the debt instead of the form', async () => {
  const user = userEvent.setup()
  const loan = { resource: GOLD, balance: 1300 }

  show({
    bankOpen: true,
    market: { ...MARKET, loanBank: { loan, offers: [] } },
  })

  expect(screen.getByRole('status')).toHaveTextContent(
    'Remaining debt 1,300 Gold',
  )
  expect(
    screen.queryByRole('button', { name: 'Borrow' }),
  ).not.toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: 'Close' }))

  expect(send).toHaveBeenCalledExactlyOnceWith(orderCodes.closeMarket)
})

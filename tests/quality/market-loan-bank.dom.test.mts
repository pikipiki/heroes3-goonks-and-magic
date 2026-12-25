import { screen, waitFor } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import { orderCodes } from '../../generated/web/engine/order-codes.mjs'
import { createMarketplace } from '../../generated/web/marketplace.mjs'
import { marketFrame } from './market-fixtures.mts'
import { announceGameEvent } from './browser-signal-fixtures.mjs'
import {
  materialField,
  readOptions,
  setupUser,
} from './mobile-user-fixtures.mjs'
import type { Marketplace } from '../../src/browser/marketplace.mts'
import type { MarketFrame } from './market-fixtures.mts'

const GOLD = 6
const OFFERS = [{ resource: GOLD, limit: 5000 }]
const NO_LOAN = { loan: null, offers: OFFERS }

let market: Marketplace | undefined

function openMarket(command: () => void): Marketplace {
  const root = document.createElement('div')
  const playArea = document.createElement('div')

  playArea.className = 'mobile-play'
  root.append(playArea)
  document.body.replaceChildren(root)

  return createMarketplace({ root, command, refresh: vi.fn() })
}

function amountField(): HTMLElement | null {
  return screen.queryByRole('spinbutton', { name: 'Amount' })
}

async function enter(value: string): Promise<void> {
  const user = setupUser()
  const field = screen.getByRole('spinbutton', { name: 'Amount' })

  await user.clear(field)
  await user.type(field, value)
}

function press(name: string): Promise<void> {
  return setupUser().click(screen.getByRole('button', { name }))
}

function expectTitle(name: string): Promise<HTMLElement> {
  return screen.findByRole('heading', { level: 2, name })
}

function expectBorrowDisabled(disabled: boolean): Promise<void> {
  return waitFor(() =>
    expect(screen.getByRole('button', { name: 'Borrow' })).toHaveProperty(
      'disabled',
      disabled,
    ),
  )
}

afterEach(() => {
  market?.update({ mode: 'map' })
  document.body.replaceChildren()
})

it('offers loans only in an eligible market and shows the outstanding debt', async () => {
  const command = vi.fn()
  const opened = openMarket(command)

  function show(extra: Partial<MarketFrame> = {}): void {
    opened.update(marketFrame(extra))
  }

  market = opened
  show()

  expect(screen.queryByRole('button', { name: 'Loan bank' })).toBeNull()

  show({ loanBank: NO_LOAN })
  await screen.findByRole('button', { name: 'Loan bank' })
  await press('Loan bank')

  const amount = amountField()

  expect(amount).toHaveProperty('max', '5000')

  announceGameEvent('goonk-language')

  expect(amountField()).toBe(amount)

  await enter('6000')
  await expectBorrowDisabled(true)
  await setupUser().keyboard('{Enter}')

  expect(command).not.toHaveBeenCalled()

  await enter('1000')
  show({ turn: false, loanBank: NO_LOAN })
  await expectBorrowDisabled(true)
  await setupUser().keyboard('{Enter}')

  expect(command).not.toHaveBeenCalled()

  show({ loanBank: NO_LOAN })
  await expectBorrowDisabled(false)

  expect(amountField()).toHaveProperty('value', '1000')
  expect(screen.getByText('Total repayment 1,300')).toBeTruthy()

  await press('Borrow')

  expect(command).toHaveBeenCalledExactlyOnceWith(
    orderCodes.borrowResources,
    GOLD,
    1000,
  )

  show({
    loanBank: { offers: OFFERS, loan: { resource: GOLD, balance: 1300 } },
  })

  expect(await screen.findByText('Remaining debt 1,300 Gold')).toBeTruthy()
  expect(amountField()).toBeNull()

  await press('Market')
  await expectTitle('Marketplace')

  show()

  await waitFor(() =>
    expect(screen.queryByRole('button', { name: 'Loan bank' })).toBeNull(),
  )

  show({ loanBank: { loan: null, offers: [] } })
  await screen.findByRole('button', { name: 'Loan bank' })
  await press('Loan bank')
  await expectBorrowDisabled(true)

  show({ loanBank: { loan: null, offers: [{ resource: 99, limit: 1 }] } })

  expect(await readOptions(await materialField('Resource'))).toEqual([''])

  show()
  await expectTitle('Marketplace')

  opened.update({ mode: 'map' })
  opened.update({ mode: 'map' })

  expect(opened.active).toBe(false)
})

import { screen } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import { createMarketplace } from '../../web/marketplace.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { announceGameEvent } from './browser-signal-fixtures.mjs'
import { playerControls } from './mobile-user-fixtures.mjs'

let market

const marketState = (extra = {}) => ({
  mode: 'market',
  turn: true,
  resources: [20, 0, 10, 0, 0, 0, 25000],
  marketQuotes: [[0, 6, 2, 25]],
  ...extra,
})

afterEach(() => {
  market?.update({ mode: 'map' })
  installScreenComponents().dispose()
  document.body.innerHTML = ''
})

it('offers loans only in an eligible market and shows the outstanding debt', async () => {
  const root = document.createElement('div')

  root.innerHTML = '<div class="mobile-play"></div>'
  document.body.append(root)

  const command = vi.fn()

  market = createMarketplace({ root, command, refresh: vi.fn() })
  market.update(marketState())

  const player = playerControls(root)

  const amountField = () => screen.queryByRole('spinbutton', { name: 'Amount' })

  const resourceNames = () =>
    screen
      .getAllByRole('option', { hidden: true })
      .map((option) => option.textContent)

  const title = () => screen.getByRole('heading', { level: 2 }).textContent

  expect(player.findButton('Loan bank')).toBeNull()

  const offers = [{ resource: 6, limit: 5000 }]

  market.update(marketState({ loanBank: { offers } }))
  await player.press('Loan bank')

  const amount = amountField()

  const enter = async (value) => {
    await player.user.clear(amountField())
    await player.user.type(amountField(), value)
  }

  expect(amount.max).toBe('5000')

  announceGameEvent('goonk-language')

  expect(amountField()).toBe(amount)

  await enter('6000')

  expect(player.button('Borrow').disabled).toBe(true)

  await player.user.keyboard('{Enter}')

  expect(command).not.toHaveBeenCalled()

  await enter('1000')
  market.update(marketState({ turn: false, loanBank: { offers } }))

  expect(player.button('Borrow').disabled).toBe(true)

  amountField().form.requestSubmit()

  expect(command).not.toHaveBeenCalled()

  market.update(marketState({ loanBank: { offers } }))
  await enter('1000')

  expect(screen.getByText('Total repayment 1,300').tagName).toBe('OUTPUT')

  await player.press('Borrow')

  expect(command).toHaveBeenLastCalledWith(115, 6, 1000)

  market.update(
    marketState({ loanBank: { offers, loan: { resource: 6, balance: 1300 } } }),
  )

  expect(amountField()).toBeNull()
  expect(player.findButton('Borrow')).toBeNull()
  expect(screen.getByText('Remaining debt 1,300 Gold').role).toBe('status')

  await player.press('Market')

  expect(title()).toBe('Marketplace')

  market.update(marketState())

  expect(player.findButton('Loan bank')).toBeNull()

  market.update(marketState({ loanBank: { offers: [] } }))
  await player.press('Loan bank')

  expect(player.button('Borrow').disabled).toBe(true)

  market.update(
    marketState({ loanBank: { offers: [{ resource: 99, limit: 1 }] } }),
  )

  expect(resourceNames()).toEqual([''])

  market.update(marketState())

  expect(title()).toBe('Marketplace')

  market.update({ mode: 'map' })
  market.update({ mode: 'map' })

  expect(market.active).toBe(false)
})

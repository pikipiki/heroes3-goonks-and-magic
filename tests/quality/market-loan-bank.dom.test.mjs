import { afterEach, expect, it, vi } from 'vitest'
import { createMarketplace } from '../../web/marketplace.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'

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

it('offers loans only in an eligible market and shows the outstanding debt', () => {
  const root = document.createElement('div')
  root.innerHTML = '<div class="mobile-play"></div>'
  document.body.append(root)
  const command = vi.fn()
  market = createMarketplace({ root, command, refresh: vi.fn() })
  market.update(marketState())
  const panel = root.querySelector('.market-page')
  const control = (name) => panel.querySelector(`[data-market="${name}"]`)
  const view = { market, panel, control, command }
  expect(view.control('loan-bank')).toBeNull()
  const offers = [{ resource: 6, limit: 5000 }]
  view.market.update(marketState({ loanBank: { offers } }))
  view.control('loan-bank').click()
  const form = view.panel.querySelector('[data-loan-form]')
  const amount = form.elements.namedItem('amount')
  expect(amount.max).toBe('5000')
  window.dispatchEvent(new Event('goonk-language'))
  expect(view.panel.querySelector('[data-loan-form]')).toBe(form)
  amount.value = '6000'
  amount.dispatchEvent(new Event('input', { bubbles: true }))
  expect(form.querySelector('button').disabled).toBe(true)
  form.dispatchEvent(new Event('submit', { cancelable: true }))
  expect(view.command).not.toHaveBeenCalled()
  amount.value = '1000'
  amount.dispatchEvent(new Event('input', { bubbles: true }))
  expect(form.querySelector('output').textContent).toBe('Total repayment 1,300')
  form.dispatchEvent(new Event('submit', { cancelable: true }))
  expect(view.command).toHaveBeenLastCalledWith(115, 6, 1000)
  view.market.update(
    marketState({ loanBank: { offers, loan: { resource: 6, balance: 1300 } } }),
  )
  expect(view.panel.querySelector('[data-loan-form]')).toBeNull()
  expect(view.panel.querySelector('[data-loan-balance]').textContent).toBe(
    'Remaining debt 1,300 Gold',
  )
  view.control('loan-back').click()
  expect(view.panel.querySelector('#market-title').textContent).toBe(
    'Marketplace',
  )
  view.market.update(marketState())
  expect(view.control('loan-bank')).toBeNull()
  view.market.update(marketState({ loanBank: { offers: [] } }))
  view.control('loan-bank').click()
  expect(view.panel.querySelector('form button').disabled).toBe(true)
  view.market.update(
    marketState({ loanBank: { offers: [{ resource: 99, limit: 1 }] } }),
  )
  expect(view.panel.querySelector('select option').textContent).toBe('')
  view.market.update(marketState())
  expect(view.panel.querySelector('#market-title').textContent).toBe(
    'Marketplace',
  )
  view.market.update({ mode: 'map' })
  view.market.update({ mode: 'map' })
  expect(view.market.active).toBe(false)
})

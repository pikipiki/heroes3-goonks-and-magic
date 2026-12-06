import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createMarketplace } from '../../web/marketplace.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { localeSession } from '../../web/locale-state.mjs'

class QuietImage {
  set src(value) {
    this.url = value
  }

  decode() {
    return Promise.reject(new Error('offline'))
  }
}

const installedMarkets = new Set()

beforeEach(() => {
  vi.stubGlobal('Image', QuietImage)
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  localeSession.language = 'en'
  for (const market of installedMarkets) market.update({ mode: 'map' })
  installedMarkets.clear()
  installScreenComponents().dispose()
  document.body.innerHTML = ''
})

function mountMarket() {
  const root = document.createElement('div')
  root.innerHTML = '<div class="mobile-play"></div>'
  document.body.append(root)
  const command = vi.fn()
  const refresh = vi.fn()
  const market = createMarketplace({ root, command, refresh })
  installedMarkets.add(market)
  expect(root.querySelector('.market-page')).toBeNull()
  market.update(marketState())
  const panel = root.querySelector('.market-page')
  const pick = (side, resourceId) =>
    panel
      .querySelector(`[data-side="${side}"] [data-resource-id="${resourceId}"]`)
      .click()
  const control = (name) => panel.querySelector(`[data-market="${name}"]`)
  const amount = () => panel.querySelector('input')
  const total = () => panel.querySelector('.market-total')
  return { root, command, refresh, market, panel, pick, control, amount, total }
}

const marketState = (extra = {}) => ({
  mode: 'market',
  turn: true,
  resources: [20, 0, 10, 0, 0, 0, 25000, 3],
  resourceTypes: [
    {},
    {},
    {},
    {},
    {},
    {},
    {},
    { id: 7, name: 'Mithril', icon: 'mithril.png' },
  ],
  marketQuotes: [
    [0, 6, 2, 25],
    [6, 7, 1000, 1],
    [7, 6, 1, 2500],
  ],
  ...extra,
})

it('trades between two resources and confirms when the stock changes', () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  const view = mountMarket()
  view.market.update({ mode: 'map' })
  expect(view.root.querySelector('.market-page')).toBeNull()
  expect(view.root.dataset.marketView).toBeUndefined()
  view.market.update(marketState())
  expect(view.market.active).toBe(true)
  expect(view.root.dataset.marketView).toBe('mobile')
  expect(view.panel.querySelector('#market-title').textContent).toBe(
    'Marketplace',
  )
  expect(view.total().textContent).toBe('Choose two different resources.')
  expect(view.control('trade').disabled).toBe(true)
  view.pick('give', 0)
  view.pick('receive', 6)
  expect(
    view.panel.querySelector('[data-side="receive"] [data-resource-id="0"]')
      .disabled,
  ).toBe(true)
  expect(view.total().getAttribute('aria-label')).toBe(
    'Trade total: 2 Wood → 25 Gold',
  )
  expect(view.amount().max).toBe('10')
  view.control('plus').click()
  view.control('plus').click()
  view.control('minus').click()
  expect(view.amount().value).toBe('2')
  view.control('max').click()
  expect(view.amount().value).toBe('10')
  expect(view.control('plus').disabled).toBe(true)
  view.control('trade').click()
  expect(view.command).toHaveBeenCalledWith(73, 0, 6, 10, 2, 25)
  expect(view.control('trade').textContent).toBe('Exchanging…')
  expect(view.total().textContent).toBe('Exchanging…')
  view.market.update(marketState({ resources: [5, 0, 10, 0, 0, 0, 25000, 3] }))
  expect(view.control('trade').getAttribute('aria-busy')).toBe('true')
  view.market.update(marketState({ resources: [0, 0, 10, 0, 0, 0, 25250, 3] }))
  expect(view.total().textContent).toBe('Exchange completed.')
  view.market.update(marketState({ resources: [0, 0, 10, 0, 0, 0, 25250, 3] }))
  expect(view.total().textContent).toBe('Exchange completed.')
})

it.each(['fr', 'en'])(
  'renders stock counts only in the give column in %s',
  (language) => {
    localeSession.language = language
    const { market, panel } = mountMarket()
    market.update(marketState())
    const stock = panel.querySelector(
      '[data-side="give"] [data-resource-id="6"] small',
    )
    const receive = panel.querySelector(
      '[data-side="receive"] [data-resource-id="6"]',
    )
    expect(stock.textContent).toBe('25 000')
    expect(receive.querySelector('.market-resource-amount')).toBeNull()
    market.update(marketState({ resources: [20, 0, 10, 0, 0, 0, 24000, 3] }))
    expect(
      panel.querySelector('[data-side="give"] [data-resource-id="6"] small'),
    ).toBe(stock)
    expect(stock.textContent).toBe('24 000')
    expect(receive.querySelector('.market-resource-amount')).toBeNull()
  },
)

it('reports shortages, timeouts and off-turn trades, and uses fallback names', () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  const view = mountMarket()
  view.market.update(marketState({ resources: [1, 0, 10, 0, 0, 0, 500, 3] }))
  view.pick('give', 0)
  view.pick('receive', 6)
  expect(view.total().textContent).toBe('You cannot afford this exchange.')
  view.pick('give', 7)
  expect(view.total().getAttribute('aria-label')).toBe(
    'Trade total: 1 Mithril → 2 500 Gold',
  )
  expect(view.total().querySelectorAll('img')).toHaveLength(1)
  view.pick('give', 6)
  view.pick('receive', 7)
  expect(
    view.panel.querySelector(
      '[data-side="give"] [data-resource-id="6"] .market-resource-amount',
    ).textContent,
  ).toBe('500')
  view.pick('give', 7)
  view.control('trade').click()
  vi.advanceTimersByTime(4000)
  expect(view.total().textContent).toBe('Exchange could not be confirmed.')
  view.market.update(marketState({ turn: false }))
  expect(view.control('trade').textContent).toBe('Available on your turn')
  view.control('trade').disabled = false
  view.control('trade').click()
  expect(view.command).toHaveBeenCalledOnce()
})

it('validates typed lot counts and keeps a focused field untouched', () => {
  const view = mountMarket()
  view.market.update(marketState())
  view.pick('give', 0)
  view.pick('receive', 6)
  view.amount().value = '3'
  view.amount().dispatchEvent(new Event('input'))
  expect(view.total().getAttribute('aria-label')).toBe(
    'Trade total: 6 Wood → 75 Gold',
  )
  view.amount().value = '99'
  view.amount().dispatchEvent(new Event('input'))
  expect(view.control('trade').disabled).toBe(true)
  view.amount().value = '1.5'
  view.amount().dispatchEvent(new Event('input'))
  view.amount().dispatchEvent(new Event('change'))
  expect(view.amount().value).toBe('3')
  view.amount().focus()
  view.amount().value = '4'
  view.market.update(marketState({ resources: [21, 0, 10, 0, 0, 0, 25000, 3] }))
  expect(view.amount().value).toBe('4')
})

it('switches to the classic screen, closes and follows the language', () => {
  const view = mountMarket()
  window.dispatchEvent(new Event('goonk-language'))
  view.market.update(marketState())
  view.pick('give', 0)
  view.pick('receive', 6)
  const staleTrade = view.control('trade')
  const staleClose = view.control('close')
  const staleAmount = view.amount()
  view.control('classic').click()
  expect(view.root.querySelector('.market-page')).toBeNull()
  expect(view.root.dataset.marketView).toBe('classic')
  expect(view.refresh).toHaveBeenCalledOnce()
  staleTrade.click()
  staleClose.click()
  staleAmount.value = '3'
  staleAmount.dispatchEvent(new Event('input'))
  staleAmount.dispatchEvent(new Event('change'))
  expect(view.command).not.toHaveBeenCalled()
  view.market.showMobile()
  expect(view.root.querySelector('.market-page')).toBe(view.panel)
  expect(view.amount()).not.toBe(staleAmount)
  expect(view.amount().value).toBe('1')
  view.control('close').click()
  expect(view.command).toHaveBeenCalledWith(74)
  localeSession.language = 'fr'
  window.dispatchEvent(new Event('goonk-language'))
  expect(view.panel.querySelector('#market-title').textContent).toBe('Marché')
  expect(
    view.panel.querySelector('[data-side="give"] [data-resource-id="0"]')
      .textContent,
  ).toMatch(/Bois/)
  view.panel.querySelector('h2').click()
  const removedClose = view.control('close')
  view.market.update({ mode: 'map' })
  removedClose.click()
  expect(view.command).toHaveBeenCalledOnce()
  view.market.update(
    marketState({
      resourceTypes: [
        {},
        {},
        {},
        {},
        {},
        {},
        {},
        { id: 7, scope: 'mod', icon: 'x.png' },
      ],
    }),
  )
  window.goonkAssetURLs = [
    { path: 'Mods/mod/Content/Sprites/x.png', url: 'mithril-url' },
  ]
  view.market.update(
    marketState({
      resources: [1, 0, 0, 0, 0, 0, 0, 0],
      resourceTypes: [
        {},
        {},
        {},
        {},
        {},
        {},
        {},
        { id: 7, scope: 'mod', icon: 'x.png', name: 'Mithril' },
      ],
    }),
  )
  delete window.goonkAssetURLs
  view.panel.querySelector('[data-market="unknown"]')
  const stray = document.createElement('button')
  stray.dataset.market = 'unknown'
  view.panel.append(stray)
  stray.click()
})

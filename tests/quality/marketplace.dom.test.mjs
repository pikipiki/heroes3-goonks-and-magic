import { screen, within } from 'storybook/test'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createMarketplace } from '../../web/marketplace.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { setLanguage } from '../../web/i18n.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { playerControls } from './mobile-user-fixtures.mjs'
import { controlNetworkLimits, passLimits } from './network-limit-fixture.mjs'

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
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  localeSession.language = 'en'

  for (const market of installedMarkets) market.update({ mode: 'map' })

  installedMarkets.clear()
  installScreenComponents().dispose()
  document.body.innerHTML = ''
})

const sides = {
  give: /^(?:You give|Tu donnes)$/u,
  receive: /^(?:You receive|Tu reçois)$/u,
}
const controls = {
  minus: 'Fewer lots',
  plus: 'More lots',
  max: 'Max',
  trade: /^(?:Exchange|Exchanging…|Available on your turn)$/u,
  classic: 'Classic',
  close: /^(?:Close|Fermer)/u,
}

const marketPage = () =>
  screen.queryByRole('region', { name: /^(?:Marketplace|Marché)$/u })

const resource = (side, name) =>
  within(screen.getByRole('region', { name: sides[side] })).getByRole(
    'button',
    { name: new RegExp(`^${name}(?: ·|$)`, 'u') },
  )

const total = () => within(marketPage()).getByRole('status')

const amount = () => screen.getByRole('spinbutton', { name: 'Lots' })

function mountMarket() {
  const root = document.createElement('div')

  root.innerHTML = '<div class="mobile-play"></div>'
  document.body.append(root)

  const command = vi.fn()
  const refresh = vi.fn()
  const market = createMarketplace({ root, command, refresh })

  installedMarkets.add(market)

  expect(marketPage()).toBeNull()

  market.update(marketState())

  const { user, button } = playerControls(root)

  const control = (name) => button(controls[name])

  return {
    root,
    command,
    refresh,
    market,
    user,
    control,
    panel: marketPage(),
    pick: (side, name) => user.click(resource(side, name)),
    press: (name) => user.click(control(name)),
    async writeLots(value) {
      await user.clear(amount())
      await user.paste(value)
    },
  }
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

it('trades between two resources and confirms when the stock changes', async () => {
  const limits = controlNetworkLimits()
  const view = mountMarket()

  view.market.update({ mode: 'map' })

  expect(marketPage()).toBeNull()
  expect(view.root.dataset.marketView).toBeUndefined()

  view.market.update(marketState())

  expect(view.market.active).toBe(true)
  expect(view.root.dataset.marketView).toBe('mobile')
  expect(screen.getByRole('heading', { name: 'Marketplace' })).toBeTruthy()
  expect(total().textContent).toBe('Choose two different resources.')
  expect(view.control('trade').disabled).toBe(true)

  await view.pick('give', 'Wood')
  await view.pick('receive', 'Gold')

  expect(resource('receive', 'Wood').disabled).toBe(true)
  expect(total().getAttribute('aria-label')).toBe(
    'Trade total: 2 Wood → 25 Gold',
  )
  expect(amount().max).toBe('10')

  await view.press('plus')
  await view.press('plus')
  await view.press('minus')

  expect(amount().value).toBe('2')

  await view.press('max')

  expect(amount().value).toBe('10')
  expect(view.control('plus').disabled).toBe(true)

  await view.press('trade')

  expect(view.command).toHaveBeenCalledWith(73, 0, 6, 10, 2, 25)
  expect(view.control('trade').textContent).toBe('Exchanging…')
  expect(total().textContent).toBe('Exchanging…')

  view.market.update(marketState({ resources: [5, 0, 10, 0, 0, 0, 25000, 3] }))

  expect(view.control('trade').getAttribute('aria-busy')).toBe('true')

  view.market.update(marketState({ resources: [0, 0, 10, 0, 0, 0, 25250, 3] }))

  expect(total().textContent).toBe('Exchange completed.')
  expect(limits.map(({ duration }) => duration)).toEqual([4000])

  await passLimits(limits)
  view.market.update(marketState({ resources: [0, 0, 10, 0, 0, 0, 25250, 3] }))

  expect(total().textContent).toBe('Exchange completed.')
})

it.each(['fr', 'en'])(
  'renders stock counts only in the give column in %s',
  (language) => {
    localeSession.language = language

    const gold = language === 'fr' ? 'Or' : 'Gold'
    const { market } = mountMarket()

    market.update(marketState())

    const stock = within(resource('give', gold)).getByText('25 000')

    expect(resource('receive', gold).textContent).toBe(gold)

    market.update(marketState({ resources: [20, 0, 10, 0, 0, 0, 24000, 3] }))

    expect(within(resource('give', gold)).getByText('24 000')).toBe(stock)
    expect(resource('receive', gold).textContent).toBe(gold)
  },
)

it('reports shortages, timeouts and off-turn trades, and uses fallback names', async () => {
  const limits = controlNetworkLimits()
  const view = mountMarket()

  view.market.update(marketState({ resources: [1, 0, 10, 0, 0, 0, 500, 3] }))
  await view.pick('give', 'Wood')
  await view.pick('receive', 'Gold')

  expect(total().textContent).toBe('You cannot afford this exchange.')

  await view.pick('give', 'Mithril')

  expect(total().getAttribute('aria-label')).toBe(
    'Trade total: 1 Mithril → 2 500 Gold',
  )
  expect(within(total()).getAllByRole('img')).toHaveLength(1)

  await view.pick('give', 'Gold')
  await view.pick('receive', 'Mithril')

  expect(within(resource('give', 'Gold')).getByText('500')).toBeTruthy()

  await view.pick('give', 'Mithril')
  await view.press('trade')
  await passLimits(limits)

  expect(total().textContent).toBe('Exchange could not be confirmed.')
  expect(view.control('trade').disabled).toBe(false)

  await view.press('trade')

  expect(view.command).toHaveBeenCalledTimes(2)
  expect(total().textContent).toBe('Exchanging…')

  await passLimits(limits)
  view.market.update(marketState({ turn: false }))

  expect(view.control('trade').textContent).toBe('Available on your turn')

  view.control('trade').disabled = false
  await view.press('trade')

  expect(view.command).toHaveBeenCalledTimes(2)
})

it('validates typed lot counts and keeps a focused field untouched', async () => {
  const view = mountMarket()

  view.market.update(marketState())
  await view.pick('give', 'Wood')
  await view.pick('receive', 'Gold')
  await view.writeLots('3')

  expect(total().getAttribute('aria-label')).toBe(
    'Trade total: 6 Wood → 75 Gold',
  )

  await view.writeLots('99')

  expect(view.control('trade').disabled).toBe(true)

  await view.writeLots('1.5')

  expect(amount().value).toBe('1.5')

  await view.user.tab()

  expect(amount().value).toBe('3')

  await view.writeLots('99')
  view.market.update(marketState({ resources: [21, 0, 10, 0, 0, 0, 25000, 3] }))

  expect(document.activeElement).toBe(amount())
  expect(amount().value).toBe('99')
})

it('switches to the classic screen, closes and follows the language', async () => {
  const view = mountMarket()

  setLanguage(localeSession.language)
  view.market.update(marketState())
  await view.pick('give', 'Wood')
  await view.pick('receive', 'Gold')

  const staleTrade = view.control('trade')
  const staleClose = view.control('close')
  const staleAmount = amount()

  await view.press('classic')

  expect(marketPage()).toBeNull()
  expect(view.market.classic).toBe(true)
  expect(view.root.dataset.marketView).toBe('classic')
  expect(view.refresh).toHaveBeenCalledOnce()

  staleTrade.click()
  staleClose.click()
  document.body.append(staleAmount)
  await view.user.clear(staleAmount)
  await view.user.type(staleAmount, '3')
  await view.user.tab()
  staleAmount.remove()

  expect(view.command).not.toHaveBeenCalled()

  view.market.showMobile()

  expect(marketPage()).toBe(view.panel)
  expect(view.market.classic).toBe(false)
  expect(amount()).not.toBe(staleAmount)
  expect(amount().value).toBe('1')

  await view.press('close')

  expect(view.command).toHaveBeenCalledWith(74)

  setLanguage('fr')

  const heading = screen.getByRole('heading', { name: 'Marché' })

  expect(resource('give', 'Bois').textContent).toMatch(/Bois/u)

  await view.user.click(heading)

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

  const stray = document.createElement('button')

  stray.dataset.market = 'unknown'
  view.panel.append(stray)
  await view.user.click(stray)
  stray.remove()
})

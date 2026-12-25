import { screen, waitFor, within } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import { orderCodes } from '../../generated/web/engine/order-codes.mjs'
import { setLanguage } from '../../generated/web/i18n.mjs'
import { createMarketplace } from '../../generated/web/marketplace.mjs'
import { RESOURCE_TYPES, marketFrame } from './market-fixtures.mts'
import { setupUser } from './mobile-user-fixtures.mjs'
import { controlNetworkLimits, passLimits } from './network-limit-fixture.mjs'
import type { Marketplace } from '../../src/browser/marketplace.mts'
import type { MarketFrame } from './market-fixtures.mts'

const MITHRIL = {
  id: 7,
  key: 'mithril',
  scope: 'mod',
  name: 'Mithril',
  icon: 'x.png',
}

const FULL_MARKET: Partial<MarketFrame> = {
  resources: [20, 0, 10, 0, 0, 0, 25000, 3],
  resourceTypes: [...RESOURCE_TYPES, MITHRIL],
  marketQuotes: [
    [0, 6, 2, 25],
    [6, 7, 1000, 1],
    [7, 6, 1, 2500],
  ],
}

const SIDES = {
  give: /^(?:You give|Tu donnes)$/u,
  receive: /^(?:You receive|Tu reçois)$/u,
}

const MARKET_NAME = /^(?:Marketplace|Marché)$/u
const TRADE_NAME = /^(?:Exchange|Exchanging…|Available on your turn)$/u
const LEFT_THE_MARKET = { mode: 'map' }

interface OpenedMarket {
  readonly root: HTMLElement
  readonly command: ReturnType<typeof vi.fn>
  readonly refresh: ReturnType<typeof vi.fn>
  readonly market: Marketplace
  readonly show: (extra?: Partial<MarketFrame>) => void
}

const openedMarkets = new Set<Marketplace>()

function marketPage(): HTMLElement | null {
  return screen.queryByRole('dialog', { name: MARKET_NAME })
}

function mountMarket(): OpenedMarket {
  const root = document.createElement('div')
  const playArea = document.createElement('div')
  const command = vi.fn()
  const refresh = vi.fn()

  playArea.className = 'mobile-play'
  root.append(playArea)
  document.body.replaceChildren(root)

  const market = createMarketplace({ root, command, refresh })

  function show(extra: Partial<MarketFrame> = {}): void {
    market.update(marketFrame({ ...FULL_MARKET, ...extra }))
  }

  openedMarkets.add(market)
  show()

  return { root, command, refresh, market, show }
}

function resource(side: keyof typeof SIDES, name: string): HTMLElement {
  return within(screen.getByRole('region', { name: SIDES[side] })).getByRole(
    'button',
    { name: new RegExp(`^${name}(?: |$)`, 'u') },
  )
}

function pick(side: keyof typeof SIDES, name: string): Promise<void> {
  return setupUser().click(resource(side, name))
}

function control(name: RegExp | string): HTMLElement {
  return screen.getByRole('button', { name })
}

function press(name: RegExp | string): Promise<void> {
  return setupUser().click(control(name))
}

function lots(): HTMLElement {
  return screen.getByRole('spinbutton', { name: 'Lots' })
}

async function writeLots(value: string): Promise<void> {
  const user = setupUser()

  await user.clear(lots())
  await user.paste(value)
}

function expectTotal(name: string): void {
  expect(screen.getByRole('status', { name })).toBeTruthy()
}

function expectMessage(message: string): Promise<void> {
  return waitFor(() =>
    expect(screen.getByRole('status').textContent).toBe(message),
  )
}

afterEach(() => {
  for (const market of openedMarkets) {
    market.update(LEFT_THE_MARKET)
  }

  openedMarkets.clear()
  document.body.replaceChildren()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  setLanguage('en')
})

it('trades between two resources and confirms when the stock changes', async () => {
  const limits = controlNetworkLimits()
  const { root, command, market, show } = mountMarket()

  market.update(LEFT_THE_MARKET)

  expect(marketPage()).toBeNull()
  expect(market.active).toBe(false)
  expect(root.dataset['marketView']).toBeUndefined()

  show()

  expect(market.active).toBe(true)
  expect(root.dataset['marketView']).toBe('mobile')
  expect(screen.getByRole('heading', { name: 'Marketplace' })).toBeTruthy()

  await expectMessage('Choose two different resources.')
  await pick('give', 'Wood')
  await pick('receive', 'Gold')

  expect(resource('receive', 'Wood')).toHaveProperty('disabled', true)

  expectTotal('Trade total: 2 Wood → 25 Gold')

  expect(lots()).toHaveProperty('max', '10')

  await press('More lots')
  await press('More lots')
  await press('Fewer lots')

  expect(lots()).toHaveProperty('value', '2')

  await press('Max')

  expect(lots()).toHaveProperty('value', '10')
  expect(control('More lots')).toHaveProperty('disabled', true)

  await press('Exchange')

  expect(command).toHaveBeenCalledExactlyOnceWith(
    orderCodes.tradeResources,
    0,
    6,
    10,
    2,
    25,
  )

  await expectMessage('Exchanging…')

  show({ resources: [5, 0, 10, 0, 0, 0, 25000, 3] })

  expect(control(TRADE_NAME).getAttribute('aria-busy')).toBe('true')

  show({ resources: [0, 0, 10, 0, 0, 0, 25250, 3] })

  await expectMessage('Exchange completed.')

  expect(limits).toMatchObject([{ duration: 4000 }])

  await passLimits(limits)
  show({ resources: [0, 0, 10, 0, 0, 0, 25250, 3] })

  await expectMessage('Exchange completed.')
})

it.each([
  { language: 'fr', gold: 'Or' },
  { language: 'en', gold: 'Gold' },
])(
  'renders stock counts only in the give column in $language',
  async ({ language, gold }) => {
    setLanguage(language)

    const { show } = mountMarket()
    const stock = within(resource('give', gold)).getByText('25 000')

    expect(resource('receive', gold).textContent).toBe(gold)

    show({ resources: [20, 0, 10, 0, 0, 0, 24000, 3] })

    expect(await within(resource('give', gold)).findByText('24 000')).toBe(
      stock,
    )
    expect(resource('receive', gold).textContent).toBe(gold)
  },
)

it('reports shortages, timeouts and off-turn trades, and uses fallback names', async () => {
  const limits = controlNetworkLimits()
  const { command, show } = mountMarket()

  show({ resources: [1, 0, 10, 0, 0, 0, 500, 3] })
  await pick('give', 'Wood')
  await pick('receive', 'Gold')

  await expectMessage('You cannot afford this exchange.')

  await pick('give', 'Mithril')

  expectTotal('Trade total: 1 Mithril → 2 500 Gold')

  expect(within(screen.getByRole('status')).getAllByRole('img')).toHaveLength(1)

  await press('Exchange')
  await passLimits(limits)

  await expectMessage('Exchange could not be confirmed.')

  expect(control('Exchange')).toHaveProperty('disabled', false)

  await press('Exchange')

  expect(command).toHaveBeenCalledTimes(2)

  await expectMessage('Exchanging…')

  await passLimits(limits)
  show({ turn: false })

  expect(
    await screen.findByRole('button', { name: 'Available on your turn' }),
  ).toHaveProperty('disabled', true)
})

it('validates typed lot counts and keeps a focused field untouched', async () => {
  const { show } = mountMarket()

  await pick('give', 'Wood')
  await pick('receive', 'Gold')
  await writeLots('3')

  expectTotal('Trade total: 6 Wood → 75 Gold')

  await writeLots('99')

  expect(control('Exchange')).toHaveProperty('disabled', true)

  await writeLots('1.5')

  expect(lots()).toHaveProperty('value', '1.5')

  await setupUser().tab()

  expect(lots()).toHaveProperty('value', '3')

  await writeLots('99')
  show({ resources: [21, 0, 10, 0, 0, 0, 25000, 3] })

  expect(await screen.findByRole('button', { name: 'Wood 21' })).toBeTruthy()
  expect(document.activeElement).toBe(lots())
  expect(lots()).toHaveProperty('value', '99')
})

it('switches to the classic screen, closes and follows the language', async () => {
  const { root, command, refresh, market, show } = mountMarket()
  const panel = marketPage()

  await pick('give', 'Wood')
  await pick('receive', 'Gold')
  await press('Classic')

  expect(marketPage()).toBeNull()
  expect(market.classic).toBe(true)
  expect(root.dataset['marketView']).toBe('classic')
  expect(refresh).toHaveBeenCalledOnce()

  show({ resources: [30, 0, 10, 0, 0, 0, 25000, 3] })

  expect(marketPage()).toBeNull()

  market.showMobile()

  expect(marketPage()).toBe(panel)
  expect(market.classic).toBe(false)
  expect(refresh).toHaveBeenCalledTimes(2)

  expectTotal('Trade total: 2 Wood → 25 Gold')

  await press('Close')

  expect(command).toHaveBeenCalledExactlyOnceWith(orderCodes.closeMarket)

  setLanguage('fr')

  expect(await screen.findByRole('heading', { name: 'Marché' })).toBeTruthy()
  expect(resource('give', 'Bois').textContent).toContain('Bois')

  market.update(LEFT_THE_MARKET)
  show()

  await expectMessage('Choisis deux ressources différentes.')
})

it('uses the icon that a mod adds for its own resource', () => {
  vi.stubGlobal('goonkAssetURLs', [
    { path: 'Mods/mod/Content/Sprites/x.png', url: 'mithril-url' },
  ])
  mountMarket()

  expect(
    within(resource('receive', 'Mithril')).getByAltText('').getAttribute('src'),
  ).toBe('mithril-url')
})

it('keeps the last market when the engine state is unexpected', async () => {
  const reportError = vi.fn()

  vi.stubGlobal('reportError', reportError)

  const { market } = mountMarket()

  market.update({ mode: 'market' })

  expect(reportError).toHaveBeenCalled()
  expect(resource('give', 'Wood').textContent).toContain('20')
})

import { afterAll, afterEach, beforeAll, beforeEach, vi } from 'vitest'
import englishAliases from '../../web/i18n-aliases.json'
import frenchCatalogue from '../../web/i18n-dictionary.json'
import { localeSession } from '../../web/locale-state.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { pikeman, useStyleIterator } from './creature-presentation-fixtures.mjs'
import { stubDialog } from './session-recovery-fixtures.mjs'
import { simulateTime } from './simulated-time-fixture.mts'

useStyleIterator()
const previousLanguage = localeSession.language
let closeActiveExchange
let createHeroExchange
const originalDecode = HTMLImageElement.prototype.decode
const originalShowModal = HTMLDialogElement.prototype.showModal
const originalClose = HTMLDialogElement.prototype.close

function serveCatalogues() {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url) =>
      Response.json(
        url.pathname.endsWith('/i18n-dictionary.json')
          ? frenchCatalogue
          : englishAliases,
      ),
    ),
  )
}

beforeAll(async () => {
  serveCatalogues()
  stubDialog()
  HTMLImageElement.prototype.decode = vi.fn().mockResolvedValue()
  const module = await import('../../web/hero-exchange.mjs')
  createHeroExchange = module.createHeroExchange
})

afterAll(() => {
  HTMLImageElement.prototype.decode = originalDecode
  HTMLDialogElement.prototype.showModal = originalShowModal
  HTMLDialogElement.prototype.close = originalClose
  vi.unstubAllGlobals()
})

beforeEach(() => {
  serveCatalogues()
  simulateTime()
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
})

afterEach(() => {
  closeActiveExchange?.()
  closeActiveExchange = undefined
  installScreenComponents().dispose()
  document.body.replaceChildren()
  localeSession.language = previousLanguage
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

export const pikemen = (count) => ({ ...pikeman, name: 'Piquiers', count })
export const emptyStack = () => ({ id: -1, name: '', count: 0 })

export function heroExchangeState(options = {}) {
  return {
    mode: 'hero-exchange',
    turn: true,
    heroExchange: {
      heroes: [
        {
          id: 21,
          name: 'Lys <Rouge>',
          owned: true,
          army: { needsLastStack: true, slots: [pikemen(6), emptyStack()] },
          slots: [
            {
              slot: 3,
              id: 30,
              name: 'Hache',
              icon: 11,
              backpack: false,
              destinations: [3],
            },
          ],
        },
        {
          id: 24,
          name: 'Orrin',
          owned: true,
          army: { needsLastStack: true, slots: [pikemen(2), emptyStack()] },
          slots: [
            { slot: 3, id: -1, name: '', backpack: false, destinations: [] },
          ],
        },
      ],
      ...options,
    },
  }
}

export function mountExchange(state, language = 'fr', portrait = () => null) {
  localeSession.language = language
  const root = document.createElement('main')
  root.innerHTML = '<div class="mobile-play"></div>'
  document.body.append(root)
  const command = vi.fn()
  const refresh = vi.fn()
  const exchange = createHeroExchange({
    root,
    command,
    refresh,
    portrait,
  })
  exchange.update(state)
  const panel = root.querySelector('.hero-exchange-page')
  const select = (name) => panel.querySelector(name)
  const click = (name) => select(name).click()
  const slot = (side, index) =>
    select(`[data-exchange-slot="${side}:${index}"]`)
  closeActiveExchange = () => exchange.update({ mode: 'map' })
  return { root, panel, exchange, command, refresh, select, click, slot }
}

export function guardedGarrisonExchange() {
  return heroExchangeState({
    troopsOnly: true,
    garrison: true,
    heroes: [
      {
        id: 50,
        name: 'Garrison',
        owned: true,
        withdrawAllowed: false,
        army: { needsLastStack: false, slots: [pikemen(4), emptyStack()] },
        slots: [],
      },
      {
        id: 24,
        name: 'Orrin',
        owned: true,
        army: {
          needsLastStack: true,
          slots: [{ id: 2, name: 'Archers', count: 3 }, emptyStack()],
        },
        slots: [],
      },
    ],
  })
}

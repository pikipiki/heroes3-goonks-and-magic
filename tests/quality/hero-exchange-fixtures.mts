import { afterAll, afterEach, beforeAll, beforeEach, vi } from 'vitest'
import englishAliases from '../../web/i18n-aliases.json'
import frenchCatalogue from '../../web/i18n-dictionary.json'
import { localeSession } from '../../web/locale-state.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { pikeman, useStyleIterator } from './creature-presentation-fixtures.mjs'
import { stubDialog } from './session-recovery-fixtures.mts'
import { simulateTime } from './simulated-time-fixture.mts'
import { required } from '../../src/browser/required-value.mts'

import type { ExchangeState } from '../../src/browser/exchange-state.mts'
import type { NativeExchangeHero } from '../../src/browser/exchange-data.mts'
import type { createHeroExchange as createHeroExchangeSource } from '../../src/browser/hero-exchange.mts'
import type {
  ExchangeFlags,
  ExchangePortrait,
  FixtureExchangeState,
  FixturePair,
  MountedExchange,
} from './hero-exchange-fixtures.types.mts'

useStyleIterator()
const previousLanguage = localeSession.language
let closeActiveExchange: (() => void) | undefined
let createHeroExchange: typeof createHeroExchangeSource | undefined
const originalDecode = HTMLImageElement.prototype.decode
const originalShowModal = HTMLDialogElement.prototype.showModal
const originalClose = HTMLDialogElement.prototype.close

function serveCatalogues(): void {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: URL): Promise<Response> =>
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
  HTMLImageElement.prototype.decode = vi
    .fn<() => Promise<void>>()
    .mockResolvedValue()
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

export const pikemen: (count: number) => typeof pikeman = (count) => ({
  ...pikeman,
  name: 'Piquiers',
  count,
})
export const emptyStack: () => Pick<
  typeof pikeman,
  'id' | 'name' | 'count'
> = () => ({ id: -1, name: '', count: 0 })

export function heroExchangeState(
  options?: ExchangeFlags & { heroes?: never },
): FixtureExchangeState<FixturePair>

export function heroExchangeState<Heroes extends readonly NativeExchangeHero[]>(
  options: ExchangeFlags & { heroes: Heroes },
): FixtureExchangeState<Heroes>

export function heroExchangeState(
  options: ExchangeFlags & { heroes?: readonly NativeExchangeHero[] } = {},
): FixtureExchangeState<readonly NativeExchangeHero[]> {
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

export function mountExchange(
  state: ExchangeState,
  language: typeof localeSession.language = 'fr',
  portrait: ExchangePortrait = () => null,
): MountedExchange {
  localeSession.language = language
  const root = document.createElement('main')
  root.innerHTML = '<div class="mobile-play"></div>'
  document.body.append(root)
  const command =
    vi.fn<Parameters<typeof createHeroExchangeSource>[0]['command']>()
  const refresh = vi.fn<() => void>()

  if (createHeroExchange === undefined) {
    throw new Error('Missing hero exchange factory')
  }

  const exchange = createHeroExchange({
    root,
    command,
    refresh,
    portrait,
  })
  exchange.update(state)
  const panel = root.querySelector<HTMLElement>('.hero-exchange-page')
  const select: MountedExchange['select'] = <Selected extends Element>(
    name: string,
  ) => {
    if (panel === null) {
      throw new Error('Missing hero exchange panel')
    }

    return panel.querySelector<Selected>(name)
  }

  const click: MountedExchange['click'] = (name) =>
    required(select<HTMLElement>(name), 'exchange click target').click()
  const slot: MountedExchange['slot'] = (side, index) =>
    select<HTMLButtonElement>(`[data-exchange-slot="${side}:${index}"]`)
  closeActiveExchange = () => exchange.update({ mode: 'map' })
  return { root, panel, exchange, command, refresh, select, click, slot }
}

export function guardedGarrisonExchange(): FixtureExchangeState<FixturePair> {
  return heroExchangeState<FixturePair>({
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

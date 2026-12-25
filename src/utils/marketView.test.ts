import { expect, it } from 'vitest'
import { EMPTY_DRAFT } from '../browser/market-exchange.mjs'
import { marketView } from './marketView'
import type { MarketState } from '../browser/engine/market-schema.mjs'
import type { Language } from '../browser/locale-state.mjs'
import type { MarketDraft } from '../browser/market-exchange.mjs'
import type { MarketView } from './marketView.types'

const WOOD = 0
const GOLD = 6
const MITHRIL = 7

const BASELINES = [
  'wood',
  'mercury',
  'ore',
  'sulfur',
  'crystal',
  'gems',
  'gold',
].map((name, index) => ({ id: index, key: name, scope: 'core', name }))

const MARKET: MarketState = {
  turn: true,
  resources: [20, 0, 1500, 0, 0, 0, 1250000, 42],
  resourceTypes: [
    ...BASELINES,
    { id: MITHRIL, key: 'mithril', scope: 'goonk', name: 'Mithril' },
  ],
  marketQuotes: [
    [WOOD, GOLD, 2, 1250],
    [GOLD, MITHRIL, 2500, 1],
    [1, GOLD, 1, 250],
    [WOOD, 99, 1, 1],
    [99, GOLD, 1, 1],
  ],
}

function pictureOf(resource: { readonly key: string }): string {
  return `${resource.key}.png`
}

function viewOf(
  draft: Partial<MarketDraft> = {},
  market: Partial<MarketState> = {},
  language: Language = 'en',
): MarketView {
  return marketView(
    { market: { ...MARKET, ...market }, draft: { ...EMPTY_DRAFT, ...draft } },
    language,
    pictureOf,
  )
}

it('describes the stock on the give side only', () => {
  const { give, receive, message, choice, canTrade, hasBank } = viewOf()

  expect(give[GOLD]).toEqual({
    id: GOLD,
    name: 'Gold',
    label: 'Gold 1 250 000',
    exactLabel: 'Gold · 1250000',
    picture: 'gold.png',
    stock: '1 250 000',
    chosen: false,
    blocked: false,
  })
  expect(give[2]?.stock).toBe('1.5k')
  expect(receive[GOLD]).toMatchObject({
    label: 'Gold',
    exactLabel: 'Gold',
    stock: '',
  })
  expect(message).toBe('market.prompt')
  expect(choice).toEqual({ shown: '', lots: 1, max: 0, blocked: true })
  expect(canTrade).toBe(false)
  expect(hasBank).toBe(false)
})

it('sums up the chosen exchange', () => {
  const { give, receive, total, choice, canTrade, tradeLabel } = viewOf({
    give: WOOD,
    receive: GOLD,
    lots: 4,
  })

  expect(total).toEqual({
    give: { name: 'Wood', picture: 'wood.png', amount: '8' },
    receive: { name: 'Gold', picture: 'gold.png', amount: '5 000' },
  })
  expect(give[WOOD]).toMatchObject({ chosen: true, blocked: false })
  expect(receive[WOOD]).toMatchObject({ chosen: false, blocked: true })
  expect(choice).toEqual({ shown: '4', lots: 4, max: 10, blocked: false })
  expect(canTrade).toBe(true)
  expect(tradeLabel).toBe('market.exchange')
})

it.each([
  { typed: '3', canTrade: true },
  { typed: '99', canTrade: false },
  { typed: '1.5', canTrade: false },
  { typed: '', canTrade: false },
])('keeps "$typed" as typed', ({ typed, canTrade }) => {
  const view = viewOf({ give: WOOD, receive: GOLD, typed })

  expect(view.choice.shown).toBe(typed)
  expect(view.canTrade).toBe(canTrade)
})

it('explains a shortage and an unknown resource', () => {
  const shortage = viewOf({ give: 1, receive: GOLD })
  const unknown = viewOf({ give: WOOD, receive: 99 })
  const absent = viewOf({ give: 99, receive: GOLD })

  expect(shortage.total).toBeNull()
  expect(shortage.message).toBe('market.shortage')
  expect(unknown.total).toBeNull()
  expect(absent.message).toBe('market.shortage')
})

it('blocks every choice while the engine answers', () => {
  const view = viewOf({ give: WOOD, receive: GOLD, status: 'waiting' })

  expect(view.give.every(({ blocked }) => blocked)).toBe(true)
  expect(view.receive.every(({ blocked }) => blocked)).toBe(true)
  expect(view).toMatchObject({
    total: null,
    message: 'market.waiting',
    tradeLabel: 'market.waiting',
    waiting: true,
    canTrade: false,
  })
})

it('waits for the turn of the player and follows the language', () => {
  const view = viewOf(
    { give: WOOD, receive: GOLD },
    { turn: false, loanBank: { loan: null, offers: [] } },
    'fr',
  )

  expect(view.tradeLabel).toBe('market.offTurn')
  expect(view.canTrade).toBe(false)
  expect(view.hasBank).toBe(true)
  expect(view.total?.give.name).toBe('Bois')
})

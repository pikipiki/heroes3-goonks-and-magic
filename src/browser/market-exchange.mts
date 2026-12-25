import { resourceDescriptors } from './resources.mjs'
import type { MarketState } from './engine/market-schema.mjs'
import type { TradeOffer } from './engine/town-orders.mjs'

export type MarketStatus = '' | 'success' | 'timeout' | 'waiting'

export interface MarketDraft {
  readonly give: number | null
  readonly receive: number | null
  readonly lots: number
  readonly typed: string | null
  readonly status: MarketStatus
}

export interface MarketTerms {
  readonly price: number
  readonly amount: number
  readonly max: number
}

export interface ExpectedStock {
  readonly give: number
  readonly receive: number
  readonly source: number
  readonly target: number
}

export interface MarketTrade {
  readonly offer: TradeOffer
  readonly expected: ExpectedStock
}

const LARGEST_AMOUNT = 2147483647

export const EMPTY_DRAFT: MarketDraft = {
  give: null,
  receive: null,
  lots: 1,
  typed: null,
  status: '',
}

function stockOf(
  { resources, resourceTypes }: MarketState,
  resourceId: number,
): number {
  const rows = resourceDescriptors(resources, resourceTypes)

  return rows.find((entry) => entry.id === resourceId)?.value ?? 0
}

export function termsOf(
  market: MarketState,
  { give, receive }: MarketDraft,
): MarketTerms | null {
  const quote = market.marketQuotes.find(
    ([given, received]) => given === give && received === receive,
  )

  if (!quote) {
    return null
  }

  const [given, , price, amount] = quote
  const affordable = Math.floor(stockOf(market, given) / price)
  const largestTrade = Math.floor(LARGEST_AMOUNT / Math.max(price, amount))

  return { price, amount, max: Math.min(affordable, largestTrade) }
}

export function isLotCount(typed: string, limit: number): boolean {
  const lots = Number(typed)

  return Number.isInteger(lots) && lots >= 1 && lots <= limit
}

export function withValidLots(
  market: MarketState,
  draft: MarketDraft,
): MarketDraft {
  const limit = termsOf(market, draft)?.max ?? 0

  return { ...draft, lots: Math.max(1, Math.min(limit, draft.lots)) }
}

export function tradeOf(
  market: MarketState,
  draft: MarketDraft,
): MarketTrade | null {
  const { give, receive, lots, status } = draft
  const terms = termsOf(market, draft)
  const isReady = market.turn && status !== 'waiting'

  if (give === null || receive === null || !terms || !isReady) {
    return null
  }

  const { price, amount } = terms

  if (lots > terms.max) {
    return null
  }

  return {
    offer: { give, receive, lots, price, amount },
    expected: {
      give,
      receive,
      source: stockOf(market, give) - lots * price,
      target: stockOf(market, receive) + lots * amount,
    },
  }
}

export function isSettled(
  market: MarketState,
  { give, receive, source, target }: ExpectedStock,
): boolean {
  return stockOf(market, give) === source && stockOf(market, receive) === target
}

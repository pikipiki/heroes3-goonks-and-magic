import type { renderLoanBank } from './market-loan-bank.mjs'
import type { MarketDeal, MarketQuote } from './market-total.mjs'
import { required } from './required-value.mjs'
import { resourceDescriptors } from './resources.mjs'

export type LoanMarket = Parameters<typeof renderLoanBank>[1]

export interface MarketState {
  readonly mode?: string
  readonly turn?: boolean
  readonly resources?: unknown
  readonly resourceTypes?: unknown
  readonly marketQuotes?: readonly MarketQuote[]
  readonly loanBank?: LoanMarket['loanBank'] | null
}

export interface Draft {
  give: number | null
  receive: number | null
  lots: number
  status: MarketDeal['status']
  pending: ExpectedStock | null
}

interface ExpectedStock {
  readonly give: number
  readonly receive: number
  readonly source: number
  readonly target: number
}

export interface Market {
  readonly draft: Draft
  state: MarketState
  classic: boolean
}

const largestAmount = 2147483647
export const untouched: Draft = {
  give: null,
  receive: null,
  lots: 1,
  status: '',
  pending: null,
}

export const rowsOf = ({ resources, resourceTypes }: MarketState) =>
  resourceDescriptors(resources, resourceTypes)

const stockOf = (state: MarketState, resourceId: number | null) =>
  rowsOf(state).find((resource) => resource.id === resourceId)?.value

export function termsOf(state: MarketState, { give, receive }: Draft) {
  const quote = state.marketQuotes?.find(
    ([given, received]) => given === give && received === receive,
  )
  const stock = stockOf(state, give)
  if (!quote || stock === undefined) return { quote, max: 0 }

  const [, , price, amount] = quote
  const largestTrade = Math.floor(largestAmount / Math.max(price, amount))

  return { quote, max: Math.min(Math.floor(stock / price), largestTrade) }
}

export const isSettled = (state: MarketState, expected: ExpectedStock) =>
  stockOf(state, expected.give) === expected.source &&
  stockOf(state, expected.receive) === expected.target

export function expectedStock(
  state: MarketState,
  [give, receive, price, amount]: MarketQuote,
  lots: number,
): ExpectedStock {
  const paid = required(stockOf(state, give), 'traded resource')
  const received = required(stockOf(state, receive), 'traded resource')

  return {
    ...{ give, receive },
    source: paid - lots * price,
    target: received + lots * amount,
  }
}

export const contentKey = (state: MarketState) =>
  JSON.stringify([
    state.resources,
    state.resourceTypes,
    state.turn,
    state.marketQuotes,
    state.loanBank,
  ])

export function dealOf({ state, draft }: Market): MarketDeal {
  const { quote, max } = termsOf(state, draft)
  if (max) draft.lots = Math.min(max, Math.max(1, draft.lots))

  const { give, receive, lots, status, pending } = draft

  return {
    ...{ rows: rowsOf(state), give, receive, quote, max, lots, status },
    pending: pending !== null,
    turn: Boolean(state.turn),
    bank: Boolean(state.loanBank),
  }
}

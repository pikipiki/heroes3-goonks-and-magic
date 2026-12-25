import { resourceDescriptors } from './resources.mjs'
const LARGEST_AMOUNT = 2147483647
export const EMPTY_DRAFT = {
  give: null,
  receive: null,
  lots: 1,
  typed: null,
  status: '',
}
function stockOf({ resources, resourceTypes }, resourceId) {
  const rows = resourceDescriptors(resources, resourceTypes)
  return rows.find((entry) => entry.id === resourceId)?.value ?? 0
}
export function termsOf(market, { give, receive }) {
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
export function isLotCount(typed, limit) {
  const lots = Number(typed)
  return Number.isInteger(lots) && lots >= 1 && lots <= limit
}
export function withValidLots(market, draft) {
  const limit = termsOf(market, draft)?.max ?? 0
  return { ...draft, lots: Math.max(1, Math.min(limit, draft.lots)) }
}
export function tradeOf(market, draft) {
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
export function isSettled(market, { give, receive, source, target }) {
  return stockOf(market, give) === source && stockOf(market, receive) === target
}

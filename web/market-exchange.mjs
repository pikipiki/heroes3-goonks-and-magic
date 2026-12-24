import { required } from './required-value.mjs'
import { resourceDescriptors } from './resources.mjs'
const largestAmount = 2147483647
export const untouched = {
  give: null,
  receive: null,
  lots: 1,
  status: '',
  pending: null,
}
export const rowsOf = ({ resources, resourceTypes }) =>
  resourceDescriptors(resources, resourceTypes)
const stockOf = (state, resourceId) =>
  rowsOf(state).find((resource) => resource.id === resourceId)?.value
export function termsOf(state, { give, receive }) {
  const quote = state.marketQuotes?.find(
    ([given, received]) => given === give && received === receive,
  )
  const stock = stockOf(state, give)
  if (!quote || stock === undefined) return { quote, max: 0 }
  const [, , price, amount] = quote
  const largestTrade = Math.floor(largestAmount / Math.max(price, amount))
  return { quote, max: Math.min(Math.floor(stock / price), largestTrade) }
}
export const isSettled = (state, expected) =>
  stockOf(state, expected.give) === expected.source &&
  stockOf(state, expected.receive) === expected.target
export function expectedStock(state, [give, receive, price, amount], lots) {
  const paid = required(stockOf(state, give), 'traded resource')
  const received = required(stockOf(state, receive), 'traded resource')
  return {
    ...{ give, receive },
    source: paid - lots * price,
    target: received + lots * amount,
  }
}
export const contentKey = (state) =>
  JSON.stringify([
    state.resources,
    state.resourceTypes,
    state.turn,
    state.marketQuotes,
    state.loanBank,
  ])
export function dealOf({ state, draft }) {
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

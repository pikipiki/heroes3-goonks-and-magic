import { createOrderWait } from './engine/order-wait.mjs'
import { createStateStore } from './engine/state-store.mjs'
import { marketOrders } from './engine/town-orders.mjs'
import {
  EMPTY_DRAFT,
  isLotCount,
  isSettled,
  termsOf,
  tradeOf,
  withValidLots,
} from './market-exchange.mjs'
import { createTimer } from './timed-wait.mjs'
import { createScrollAnchor } from './ui/scroll-anchor.mjs'
const ANSWER_LIMIT = 4000
const FIRST_VIEW = {
  market: { turn: false, resources: [], resourceTypes: [], marketQuotes: [] },
  draft: EMPTY_DRAFT,
  bankOpen: false,
}
function attachTo(anchors, side) {
  function attach(section) {
    function detach() {
      anchors.delete(side)
    }
    anchors.set(side, createScrollAnchor(section))
    return detach
  }
  return attach
}
function createSideAnchors() {
  const anchors = new Map()
  const give = attachTo(anchors, 'give')
  const receive = attachTo(anchors, 'receive')
  function anchorOf(side) {
    return anchors.get(side)
  }
  return {
    sections: { give, receive },
    anchorOf,
  }
}
export function createMarketSession(send) {
  const state = createStateStore(FIRST_VIEW)
  const { sections, anchorOf } = createSideAnchors()
  const answer = createOrderWait({
    isObserved: isSettled,
  })
  const limit = createTimer(ANSWER_LIMIT, expire)
  function change(next) {
    const current = state.read()
    const draft = withValidLots(current.market, { ...current.draft, ...next })
    state.publish({ ...current, draft })
  }
  function stopWaiting() {
    limit.stop()
    answer.forget()
  }
  function expire() {
    stopWaiting()
    change({ status: 'timeout' })
  }
  function choose(side, resourceId) {
    const chosen =
      side === 'give' ? { give: resourceId } : { receive: resourceId }
    change({ ...chosen, lots: 1, typed: null, status: '' })
    anchorOf(side)?.restore()
  }
  function changeLots(lots) {
    change({ lots, typed: null })
  }
  function typeLots(typed) {
    const { market, draft } = state.read()
    const isValid = isLotCount(typed, termsOf(market, draft)?.max ?? 0)
    change(isValid ? { lots: Number(typed), typed, status: '' } : { typed })
  }
  function leaveLots() {
    change({ typed: null })
  }
  function trade() {
    const { market, draft } = state.read()
    const next = tradeOf(market, draft)
    if (!next) {
      return
    }
    const anchor = anchorOf('give')
    anchor?.begin()
    change({ typed: null, status: 'waiting' })
    answer.begin(next.expected)
    limit.start()
    marketOrders.trade(send, next.offer)
    anchor?.restore()
  }
  function showBank(bankOpen) {
    state.publish({ ...state.read(), bankOpen })
  }
  function receive(market) {
    const { draft, bankOpen } = state.read()
    const isAnswered = answer.settle(market) !== null
    const answered = { ...draft, lots: 1, status: 'success' }
    if (isAnswered) {
      limit.stop()
    }
    state.publish({
      market,
      draft: withValidLots(market, isAnswered ? answered : draft),
      bankOpen: bankOpen && market.loanBank !== undefined,
    })
  }
  function forget() {
    stopWaiting()
    state.publish(FIRST_VIEW)
  }
  return {
    state,
    actions: { choose, changeLots, typeLots, leaveLots, trade, showBank },
    sections,
    receive,
    forget,
  }
}

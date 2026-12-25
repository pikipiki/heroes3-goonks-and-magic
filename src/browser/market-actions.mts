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
import type { MarketState } from './engine/market-schema.mjs'
import type { SendOrder } from './engine/order-codes.mjs'
import type { StateSource } from './engine/state-store.mjs'
import type { ExpectedStock, MarketDraft } from './market-exchange.mjs'
import type { ScrollAnchor } from './ui/scroll-anchor.mjs'

export type MarketSide = 'give' | 'receive'

export type AttachSection = (section: HTMLElement) => () => void

export interface MarketScreenState {
  readonly market: MarketState
  readonly draft: MarketDraft
  readonly bankOpen: boolean
}

export interface MarketActions {
  readonly choose: (side: MarketSide, resourceId: number) => void
  readonly changeLots: (lots: number) => void
  readonly typeLots: (typed: string) => void
  readonly leaveLots: () => void
  readonly trade: () => void
  readonly showBank: (bankOpen: boolean) => void
}

export interface MarketSession {
  readonly state: StateSource<MarketScreenState>
  readonly actions: MarketActions
  readonly sections: Readonly<Record<MarketSide, AttachSection>>
  readonly receive: (market: MarketState) => void
  readonly forget: () => void
}

interface SideAnchors {
  readonly sections: MarketSession['sections']
  readonly anchorOf: (side: MarketSide) => ScrollAnchor | undefined
}

const ANSWER_LIMIT = 4000

const FIRST_VIEW: MarketScreenState = {
  market: { turn: false, resources: [], resourceTypes: [], marketQuotes: [] },
  draft: EMPTY_DRAFT,
  bankOpen: false,
}

function createSideAnchors(): SideAnchors {
  const anchors = new Map<MarketSide, ScrollAnchor>()

  function attachTo(side: MarketSide): AttachSection {
    function attach(section: HTMLElement): () => void {
      function detach(): void {
        anchors.delete(side)
      }

      anchors.set(side, createScrollAnchor(section))

      return detach
    }

    return attach
  }

  function anchorOf(side: MarketSide): ScrollAnchor | undefined {
    return anchors.get(side)
  }

  return {
    sections: { give: attachTo('give'), receive: attachTo('receive') },
    anchorOf,
  }
}

export function createMarketSession(send: SendOrder): MarketSession {
  const state = createStateStore(FIRST_VIEW)
  const { sections, anchorOf } = createSideAnchors()
  const answer = createOrderWait<ExpectedStock, MarketState>({
    isObserved: isSettled,
  })
  const limit = createTimer(ANSWER_LIMIT, expire)

  function change(next: Partial<MarketDraft>): void {
    const current = state.read()
    const draft = withValidLots(current.market, { ...current.draft, ...next })

    state.publish({ ...current, draft })
  }

  function stopWaiting(): void {
    limit.stop()
    answer.forget()
  }

  function expire(): void {
    stopWaiting()
    change({ status: 'timeout' })
  }

  function choose(side: MarketSide, resourceId: number): void {
    const chosen =
      side === 'give' ? { give: resourceId } : { receive: resourceId }

    change({ ...chosen, lots: 1, typed: null, status: '' })
    anchorOf(side)?.restore()
  }

  function changeLots(lots: number): void {
    change({ lots, typed: null })
  }

  function typeLots(typed: string): void {
    const { market, draft } = state.read()
    const isValid = isLotCount(typed, termsOf(market, draft)?.max ?? 0)

    change(isValid ? { lots: Number(typed), typed, status: '' } : { typed })
  }

  function leaveLots(): void {
    change({ typed: null })
  }

  function trade(): void {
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

  function showBank(bankOpen: boolean): void {
    state.publish({ ...state.read(), bankOpen })
  }

  function receive(market: MarketState): void {
    const { draft, bankOpen } = state.read()
    const isAnswered = answer.settle(market) !== null
    const answered: MarketDraft = { ...draft, lots: 1, status: 'success' }

    if (isAnswered) {
      limit.stop()
    }

    state.publish({
      market,
      draft: withValidLots(market, isAnswered ? answered : draft),
      bankOpen: bankOpen && market.loanBank !== undefined,
    })
  }

  function forget(): void {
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

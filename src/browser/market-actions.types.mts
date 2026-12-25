import type { MarketState } from './engine/market-schema.mjs'
import type { StateSource } from './engine/state-store.types.mjs'
import type { MarketDraft } from './market-exchange.mjs'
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

export interface SideAnchors {
  readonly sections: MarketSession['sections']
  readonly anchorOf: (side: MarketSide) => ScrollAnchor | undefined
}

import type { MarketScreenState } from '../browser/market-actions.mjs'
import type { ResourceDescriptor } from '../browser/resources.mjs'
import type { MessageKey } from '../i18n/messages'

export type ResourcePicture = (resource: ResourceDescriptor) => string

export interface MarketTile {
  readonly id: number
  readonly name: string
  readonly label: string
  readonly exactLabel: string
  readonly picture: string
  readonly stock: string
  readonly chosen: boolean
  readonly blocked: boolean
}

export interface TradePart {
  readonly name: string
  readonly picture: string
  readonly amount: string
}

export interface TradeSummary {
  readonly give: TradePart
  readonly receive: TradePart
}

export interface LotChoice {
  readonly shown: string
  readonly lots: number
  readonly max: number
  readonly blocked: boolean
}

export interface MarketView {
  readonly give: readonly MarketTile[]
  readonly receive: readonly MarketTile[]
  readonly total: TradeSummary | null
  readonly message: MessageKey
  readonly choice: LotChoice
  readonly tradeLabel: MessageKey
  readonly waiting: boolean
  readonly canTrade: boolean
  readonly hasBank: boolean
}

export type MarketScreen = Pick<MarketScreenState, 'draft' | 'market'>

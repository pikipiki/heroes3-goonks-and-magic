import type { MarketTradeResource } from '../../../browser/market-trade-options.types.mts'
import type {
  ServiceAssetProps,
  TradeSelection,
  TradeQuote,
} from '../services.types'

export interface MarketTradePanelProps extends ServiceAssetProps {
  readonly resources: readonly MarketTradeResource[]
  readonly value: TradeSelection
  readonly onChange?: (selection: TradeSelection) => void
  readonly onTrade?: (selection: TradeSelection) => void
  readonly quote?: TradeQuote
  readonly max?: number
  readonly busy?: boolean
}

export interface TradeQuotePanelProps extends ServiceAssetProps {
  readonly quote: TradeQuote
}

export interface TradeConfirmationProps extends ServiceAssetProps {
  readonly open: boolean
  readonly onClose: () => void
  readonly onConfirm: () => void
  readonly quote?: TradeQuote | undefined
}

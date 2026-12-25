import type { TradePart, TradeSummary } from '../../../utils/marketView.types'

export interface TradeTotalProps {
  readonly label: string
  readonly total: TradeSummary | null
  readonly message: string
}

export interface TradePartProps {
  readonly part: TradePart
}

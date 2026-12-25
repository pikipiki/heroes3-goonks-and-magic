import type {
  LoanBankState,
  MarketState,
} from '../../../browser/engine/market-schema.mjs'

export interface LoanBankContainerProps {
  readonly titleId: string
  readonly market: MarketState
  readonly bank: LoanBankState
  readonly onReturn: () => void
}

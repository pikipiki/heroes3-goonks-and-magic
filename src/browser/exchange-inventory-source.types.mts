import type {
  ExchangeChoice,
  ExchangeItem,
  ExchangeSession,
} from './exchange-data.mjs'

export interface ExchangeScreen {
  readonly session: ExchangeSession
  readonly french: boolean
  readonly portrait: (unit: ExchangeItem) => Node | null
}

export interface DrawnExchange extends ExchangeScreen {
  readonly choice: ExchangeChoice
}

export interface SlotState {
  readonly side: number
  readonly compatible: boolean
  readonly current: boolean
  readonly disabled: boolean
  readonly label: string
}

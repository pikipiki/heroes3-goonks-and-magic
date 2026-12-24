import type {
  ExchangeAdvice,
  ExchangeUnit,
} from './creature-exchange-advisor.mjs'

export declare function adviceTriggerMarkup(options: {
  readonly unit: ExchangeUnit
  readonly advice: ExchangeAdvice<ExchangeUnit>
  readonly attrs?: string
  readonly extraClass?: string
}): string

export declare function openCreatureAdviceDialog(options: {
  readonly container: Element
  readonly unit: ExchangeUnit
  readonly advice: ExchangeAdvice<ExchangeUnit>
  readonly fr: boolean
  readonly select?: {
    readonly label: string
    readonly onSelect: () => void
  } | null
  readonly belowTop?: boolean
}): HTMLDialogElement

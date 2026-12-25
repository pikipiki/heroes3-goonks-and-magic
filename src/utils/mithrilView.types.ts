import type { MithrilOffer } from '../browser/engine/mithril-schema.mjs'
import type { SelectChoice } from '../components/setup/SelectField/SelectField.types'
import type { MessageKey } from '../i18n/messages'

export interface MithrilPricesView {
  readonly title: string
  readonly help: string
  readonly rows: readonly string[]
}

export interface TerrainChoiceView {
  readonly value: string
  readonly choices: readonly SelectChoice[]
}

export interface MithrilOfferView {
  readonly offer: MithrilOffer
  readonly place: string
  readonly effect: string
  readonly details: readonly string[]
  readonly terrain: TerrainChoiceView | null
  readonly status: string
  readonly purchaseLabel: string
  readonly isLocked: boolean
  readonly canPurchase: boolean
}

export interface MithrilView {
  readonly total: string
  readonly hasInformation: boolean
  readonly prices: MithrilPricesView | null
  readonly offers: readonly MithrilOfferView[] | null
}

export type Translate = (messageKey: MessageKey) => string

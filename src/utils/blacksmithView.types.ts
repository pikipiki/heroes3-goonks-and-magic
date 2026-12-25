import type { Language } from '../browser/locale-state.mjs'
import type { MessageKey } from '../i18n/messages'

export interface Wording {
  readonly language: Language
  readonly translate: (messageKey: MessageKey) => string
}

export interface NamedValue {
  readonly name: string
  readonly value: string
}

export interface ForgePurchase {
  readonly label: string
  readonly disabled: boolean
}

export interface ForgeView {
  readonly machine: string
  readonly notes: readonly string[]
  readonly statsTitle: string
  readonly stats: readonly NamedValue[]
  readonly price: string
  readonly refusal: string
  readonly purchase: ForgePurchase
  readonly extraUnit: ForgePurchase | null
}

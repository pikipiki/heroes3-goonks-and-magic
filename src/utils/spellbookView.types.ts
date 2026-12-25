import type { MessageKey } from '../i18n/messages'
import type { Wording } from './gameText.types'

export interface SpellRowView {
  readonly id: number
  readonly rowKey: string
  readonly name: string
  readonly cost: string
  readonly enabled: boolean
  readonly selected: boolean
}

export interface SpellTargetView {
  readonly kind: string
  readonly symbol: string
  readonly label: string
}

export interface SpellDetailView {
  readonly id: number
  readonly name: string
  readonly summary: string
  readonly target: SpellTargetView | null
  readonly description: string
  readonly warning: string
}

export interface ReusableSpellView {
  readonly id: number
  readonly name: string
  readonly cost: string
}

export interface SpellReuseView {
  readonly hint: string
  readonly spell: ReusableSpellView | null
}

export interface CastView {
  readonly label: string
  readonly disabled: boolean
}

export interface SpellbookView {
  readonly mana: string
  readonly power: string
  readonly spells: readonly SpellRowView[]
  readonly detail: SpellDetailView | null
  readonly reuse: SpellReuseView
  readonly cast: CastView
}

export type Translate = Wording['translate']

export interface TargetWords {
  readonly symbol: string
  readonly label: MessageKey
}

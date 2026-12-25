import type { Language } from '../browser/locale-state.mjs'
import type { MessageKey } from '../i18n/messages'

export interface Wording {
  readonly language: Language
  readonly translate: (messageKey: MessageKey) => string
}

import english from './en.json'
import french from './fr.json'
import type { Language } from '../browser/locale-state.mjs'
import type { Messages } from './messages.types'

export type MessageKey = keyof typeof french

const messages: Readonly<Record<Language, Messages>> = {
  en: english,
  fr: french,
}

export function readMessage(
  messageKey: MessageKey,
  language: Language,
): string {
  return messages[language][messageKey]
}

import english from './en.json'
import french from './fr.json'
import type { Language } from '../browser/locale-state.mjs'

export type MessageKey = keyof typeof french

type Messages = Readonly<Record<MessageKey, string>>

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

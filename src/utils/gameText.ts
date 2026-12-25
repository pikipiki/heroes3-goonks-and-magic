import type { Language } from '../browser/locale-state.mjs'

const LOCALES: Readonly<Record<Language, string>> = {
  en: 'en-US',
  fr: 'fr-FR',
}

const PLACE = '{value}'

export function formatAmount(amount: number, language: Language): string {
  return new Intl.NumberFormat(LOCALES[language]).format(amount)
}

export function fillMessage(message: string, value: number | string): string {
  return message.split(PLACE).join(String(value))
}

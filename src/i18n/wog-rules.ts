import english from './wog-rules.en.json'
import french from './wog-rules.fr.json'
import type { Language } from '../browser/locale-state.mjs'

export interface WogRuleText {
  readonly title: string
  readonly help: string
}

const rules: Readonly<Record<Language, readonly WogRuleText[]>> = {
  en: english,
  fr: french,
}

export function readWogRules(language: Language): readonly WogRuleText[] {
  return rules[language]
}

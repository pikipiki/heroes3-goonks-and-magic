import english from './wog-rules.en.json'
import french from './wog-rules.fr.json'
import type { Language } from '../browser/locale-state.mjs'
import type { WogRuleText } from './wog-rules.types'

const rules: Readonly<Record<Language, readonly WogRuleText[]>> = {
  en: english,
  fr: french,
}

export function readWogRules(language: Language): readonly WogRuleText[] {
  return rules[language]
}

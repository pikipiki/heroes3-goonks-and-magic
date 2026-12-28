import type { HeroSheetPrimaryStat } from '../components/hero/HeroSheetShell/HeroSheetShell.types'
import type { MessageKey } from '../i18n/messages.js'
import type { Language } from './locale-state.mjs'

export interface HeroSheetShellProjectionOptions {
  readonly language: Language
  readonly atlasReady: boolean
}

export interface HeroSheetStatDefinition {
  readonly key: HeroSheetPrimaryStat['key']
  readonly label: MessageKey
  readonly abbreviation: MessageKey
}

import type { NativeJourney } from './native-journey.mjs'
import type { NativeSpellbook } from './native-hero-sheet.types.mts'

export type { BookSpell, NativeSpellbook } from './native-hero-sheet.types.mts'

export function openSpellbook(
  journey: NativeJourney,
  language: 'en' | 'fr',
): Promise<NativeSpellbook>

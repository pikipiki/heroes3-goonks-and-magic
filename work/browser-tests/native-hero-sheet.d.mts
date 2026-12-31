import type { NativeJourney } from './native-journey.mjs'

interface BookSpell {
  readonly name: string
  readonly enabled: boolean
  readonly cost: number
}

interface NativeSpellbook {
  readonly mana: number
  readonly spells?: readonly BookSpell[]
}

export function openSpellbook(
  journey: NativeJourney,
  language: 'en' | 'fr',
): Promise<NativeSpellbook>

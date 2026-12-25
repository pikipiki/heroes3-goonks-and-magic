import type { BookSpell } from './engine/spellbook-schema.mjs'

export type HeroIdentity = number | string

export interface UsedSpell extends BookSpell {
  readonly hero: HeroIdentity
  readonly mana: number
  readonly school: number
  readonly page: number
  readonly combatSpells: boolean
}

export interface CastObservation {
  readonly hero: HeroIdentity
  readonly mode: string | undefined
  readonly mana: number | undefined
  readonly reopened: boolean
}

export interface SpellMemory {
  readonly previousOf: (hero: HeroIdentity) => UsedSpell | null
  readonly isWaiting: () => boolean
  readonly begin: (spell: UsedSpell) => void
  readonly forget: () => void
  readonly settle: (observation: CastObservation) => void
}

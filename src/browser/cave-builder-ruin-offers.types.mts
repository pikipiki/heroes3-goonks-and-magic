import type { GhostOffer } from './engine/cave-builder-schema.mjs'

export interface RuinGhosts {
  readonly count: number
  readonly needsArmySpace: boolean
  readonly recruitment: readonly GhostOffer[]
}

export interface RuinOffer {
  readonly rebuilding: boolean
  readonly readyDay: number
  readonly reason: string | undefined
  readonly gold: number
  readonly minimumExperience: number | undefined
  readonly minimumArmyHealth: number | undefined
  readonly factions: readonly number[]
  readonly ghosts: RuinGhosts | null
}

import type { ThievesGuildState } from '../browser/engine/thieves-guild-schema.mjs'
import type { MessageKey } from '../i18n/messages'

export type Translate = (messageKey: MessageKey) => string

export interface InspectedKingdom {
  readonly guild: ThievesGuildState
  readonly color: number | null
}

export interface ComparedKingdoms extends InspectedKingdom {
  readonly comparison: number | null
}

export interface GuildKingdom {
  readonly color: number
  readonly name: string
  readonly code: string
}

export interface RankingLine {
  readonly label: string
  readonly ranks: readonly (number | null)[]
}

export interface GuildRankings {
  readonly kingdoms: readonly GuildKingdom[]
  readonly lines: readonly RankingLine[]
}

export interface HeroSkill {
  readonly name: string
  readonly code: string
  readonly value: string
  readonly icon: number | undefined
}

export interface KingdomProfile {
  readonly hero: string
  readonly heroPortrait: number | undefined
  readonly creature: string
  readonly creatureId: number | undefined
  readonly personality: string
  readonly skills: readonly HeroSkill[]
}

export type MessagePair = readonly [name: MessageKey, code: MessageKey]

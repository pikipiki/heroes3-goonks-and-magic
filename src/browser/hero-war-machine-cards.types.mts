import type { Language } from './locale-state.mjs'
import type { EquippedArtifact } from './war-machine-stats.mjs'

export interface HeroWarMachineCardOptions {
  readonly language: Language
  readonly canChange: boolean
  readonly equipped: readonly EquippedArtifact[]
}

export interface HeroWarMachineStat {
  readonly name: string
  readonly value: string
}

export interface HeroWarMachineService {
  readonly artifact: number
  readonly active: boolean
  readonly fieldOnly: boolean
}

export interface HeroWarMachineCard {
  readonly name: string
  readonly level: number | undefined
  readonly count: number | undefined
  readonly icon: number | undefined
  readonly stats: readonly HeroWarMachineStat[] | null
  readonly service: HeroWarMachineService | null
  readonly discard: number | undefined
}

export interface HeroWarMachineCards {
  readonly canChange: boolean
  readonly cards: readonly HeroWarMachineCard[]
}

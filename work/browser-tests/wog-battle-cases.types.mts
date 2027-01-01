import type { Page } from 'playwright-core'

interface BattleControls {
  command(code: number, ...values: number[]): Promise<unknown>
  page(): Page
  wait(predicate: () => unknown): Promise<unknown>
}

interface CompanionSheet {
  readonly experience: number
  readonly henchman: {
    readonly alive: boolean
    readonly experience: number
    readonly stackExperience: number
  }
}

interface SpellTargeting {
  readonly spellTargeting?: boolean
  readonly battleCells: readonly { spellTarget?: boolean; hex: number }[]
}

export interface HenchmanLossScenario extends BattleControls {
  boot(options: {
    companionChoice: number
    adventureFixture: string
    henchmanType: string
    stackExperience: number
  }): Promise<unknown>
  sheet(): Promise<CompanionSheet>
  state(): Promise<SpellTargeting & { battleResult: { won: boolean } }>
  startBattle(): Promise<void>
  resolve(): Promise<unknown>
  report: {
    scenarios: {
      victoriousHero: boolean
      companionExperience: number
      companionStackExperience: number
    }[]
  }
}

interface SpecialtyUnit {
  readonly enemy: boolean
  readonly key: string
  readonly armySlot: number
  readonly nativeFlags: { flying: boolean }
  readonly spellEffects?: readonly { id: number }[]
  readonly damageMin: number
  readonly maximumHealth: number
}

export interface SpecializationObservation {
  flying: boolean
  pikemanFlying: boolean
  precision: { id: number } | null
  mana: number
  commanderFlying: boolean | null
  elf: { damage: number; health: number } | null
}

export interface SpecializationScenario extends BattleControls {
  approachEnemy(): Promise<void>
  boot(options: {
    enabled: boolean
    adventureFixture: string
    enemyHero: boolean
    artifactLanguage: string
    adventureSeed: number
    adventureChoices: readonly (readonly [number, number])[]
  }): Promise<unknown>
  state(): Promise<{
    battleUnits: readonly SpecialtyUnit[]
    heroMana: number
  }>
  report: {
    scenarios: {
      heroSpecializations: Record<string, SpecializationObservation>
    }[]
  }
}

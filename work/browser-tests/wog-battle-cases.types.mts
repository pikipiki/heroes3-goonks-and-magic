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

interface FirstAidUnit {
  readonly enemy: boolean
  readonly armySlot: number
  readonly currentHealth: number
  readonly maximumHealth: number
  readonly occupied: readonly number[]
  readonly count: number
  readonly stackId: number
  readonly key: string
}

interface FirstAidFrame extends SpellTargeting {
  readonly activeUnit: { stackId: number }
  readonly round: number
  readonly battleUnits: readonly FirstAidUnit[]
  readonly spellbook: { spells: readonly { id: number }[] }
  readonly battleCamera: { targets: readonly unknown[] }
}

interface FirstAidControls {
  command(code: number, ...values: number[]): Promise<unknown>
  state(): Promise<FirstAidFrame>
  wait(predicate: () => unknown): Promise<unknown>
  wait(
    predicate: (actor: number) => unknown,
    actor: number,
    timeout: number,
  ): Promise<unknown>
  wait(
    predicate: (turn: [number, number]) => unknown,
    turn: [number, number],
  ): Promise<unknown>
}

export interface MassCureScenario extends FirstAidControls {
  tent: FirstAidUnit
}

export interface FirstAidScenario extends FirstAidControls {
  page(): Page
  sheet(): Promise<{ level: number }>
  approachEnemy(): Promise<void>
  boot(options: {
    enabled: boolean
    adventureFixture: string
    adventureChoices: readonly (readonly [number, number])[]
    enemyType: string
    enemyCount: number
    artifactLanguage: string
  }): Promise<unknown>
  report: {
    scenarios: {
      magic: boolean
      balance: boolean
      tents: number
      spells: number[]
    }[]
  }
}

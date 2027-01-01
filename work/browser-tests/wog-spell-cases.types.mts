import type { Page } from 'playwright-core'
import type { compileErm } from '../../scripts/era-bridge/campaigns/parser.mjs'

export type TrainingProgram = ReturnType<typeof compileErm> & {
  originalMessages?: string[]
}

interface SpellControls {
  command(code: number, ...values: number[]): Promise<unknown>
  wait(predicate: () => unknown): Promise<unknown>
  page(): Page
}

interface CombatUnit {
  readonly enemy: boolean
  readonly occupied: readonly number[]
  readonly count: number
  readonly currentHealth: number
  readonly key: string
  readonly stackId: number
  readonly armySlot: number
}

export interface SpellProjection {
  readonly mode: string
  readonly turn?: boolean
  readonly heroes?: readonly { name: string }[]
  readonly spellbook?: { combatSpells?: boolean }
  readonly selectedSpellId?: number
  readonly canAct?: boolean
  readonly activeUnit?: { stackId: number }
  readonly round?: number
  readonly creatureSpellTargeting?: boolean
  readonly battleUnits?: readonly CombatUnit[]
}

interface TrainingSetup {
  enabled: boolean
  adventureFixture: string
  adventureSeed: number
  adventureChoices: readonly (readonly number[])[]
  enemyType?: string
  enemyCount?: number
  scriptAI?: boolean
  enemyHero?: boolean
  scriptProgram?: TrainingProgram
}

interface TrainingReport {
  spellTraining: boolean
  before: string
  after: string
}

export interface TrainingScenario extends SpellControls {
  boot(
    options: (TrainingSetup | { save: number[] }) & {
      artifactLanguage: string
    },
  ): Promise<unknown>
  state(): Promise<{
    spellbook: { spells: readonly { id: number; description: string }[] }
    battleUnits: readonly CombatUnit[]
  }>
  approachEnemy(): Promise<void>
  resolve(): Promise<unknown>
  save(): Promise<number[]>
  report: {
    scenarios: (TrainingReport | { ai: string; description: string })[]
  }
}

export interface CompanionFrame {
  readonly activeUnit: { stackId: number }
  readonly round: number
  readonly battleUnits: readonly CombatUnit[]
}

export interface CompanionTurn {
  state(): Promise<CompanionFrame>
  command(code: number, ...values: number[]): Promise<unknown>
  wait(predicate: () => unknown): Promise<unknown>
  wait(predicate: (health: number) => unknown, health: number): Promise<unknown>
  wait(
    predicate: (turn: [number, number]) => unknown,
    turn: [number, number],
  ): Promise<unknown>
}

export interface CompanionSpellScenario extends CompanionTurn {
  boot(options: {
    adventureFixture: string
    spellDamageFixture: boolean
    companionChoice: number
    henchmanType: string
    enemyType: string
    enemyCount: number
    settings: { bonusSpellDmgPerPwr: number }
    artifactLanguage: string
  }): Promise<unknown>
  page(): Page
  startBattle(): Promise<void>
  report: {
    scenarios: {
      heroSpellPower: number
      damageWithoutBonus: number
      damageWithBonus: number
    }[]
  }
}

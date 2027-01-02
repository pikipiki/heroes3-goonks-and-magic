import type { AdventureResources } from './wog-adventure.types.mts'
import type { Page } from 'playwright-core'

export interface CombatStats {
  attack: number
  defense: number
}

export interface FortuneStats extends CombatStats {
  key: string
  fortune: boolean
}

export interface SecondaryUnit extends CombatStats {
  readonly stackId: number
  readonly enemy: boolean
  readonly key: string
  readonly count: number
  readonly maximumHealth: number
  readonly currentHealth: number
  readonly occupied: readonly number[]
  readonly spellEffects?: readonly { id: number }[]
}

export interface SkillSheet {
  readonly skills: readonly { name: string; description: string }[]
  readonly level: number
  readonly experience: number
}

export interface SecondaryFrame {
  readonly mode: string
  readonly turn?: boolean
  readonly day: number
  readonly battleUnits: readonly SecondaryUnit[]
  readonly canAct?: boolean
  readonly selectedSpellId?: number
  readonly heroMana: number
  readonly heroes: readonly { movementLimit: number }[]
  readonly movement: number
  readonly heroWindow: SkillSheet
}

interface SecondarySetup {
  enabled: boolean
  adventureFixture: string
  adventureChoices: readonly (readonly [number, number])[]
  artifactLanguage: string
  adventureSeed?: number
  enemyCount?: number
  enemyHero?: boolean
  heroLevelLimit?: number
}

interface SecondaryControls {
  boot(options: SecondarySetup): Promise<unknown>
  state(): Promise<SecondaryFrame>
  page(): Page
  approachEnemy(): Promise<void>
  command(code: number, ...values: number[]): Promise<unknown>
  wait(
    predicate: () => unknown,
    previous?: null,
    timeout?: number,
  ): Promise<unknown>
  wait(
    predicate: (previous: number) => unknown,
    previous: number,
    timeout?: number,
  ): Promise<unknown>
  wait(
    predicate: (previous: [number, number]) => unknown,
    previous: [number, number],
  ): Promise<unknown>
}

interface NavigationReport {
  navigation: string
  sea: CombatStats
  seaEnhanced: CombatStats
  land: CombatStats
  landEnhanced: CombatStats
}

interface MysticismReport {
  mysticism: string
  enabled: boolean
  initial: number
  battle: number
  remaining: number
  restored: number
}

interface FortuneReport {
  luck: string
  seed: number
  enhanced: FortuneStats[]
  ordinary: FortuneStats[]
}

export interface CombatScenario extends SecondaryControls {
  resolve(): Promise<unknown>
  report: { scenarios: (NavigationReport | MysticismReport | FortuneReport)[] }
}

interface ResistanceTrial {
  orb: boolean
  enabled: boolean
  targetable: boolean
}

export interface BlessResult {
  spent: number
  blessed: boolean
  castLimitReached: boolean
}

interface CounterReport {
  eagleEye: string
  seed: number
  enchanted: BlessResult
  ordinary: BlessResult
}

interface CreatureCounterReport {
  eagleEye: string
  seed: number
  chargesSpent: number
  countered: string
}

interface MagicUnit extends SecondaryUnit {
  occupied: readonly [number, ...number[]]
  magicResistance: number
  remainingCasts: number
}

export interface MagicFrame extends SecondaryFrame {
  round: number
  activeUnit: MagicUnit
  battleUnits: readonly MagicUnit[]
  battleCells: readonly { hex: number; spellTarget?: boolean }[]
  heroSpellCastLimitReached: boolean
  spellTargeting: boolean
  creatureSpellTargeting: boolean
}

type MagicReport =
  | { resistance: string; trials: ResistanceTrial[] }
  | CounterReport
  | CreatureCounterReport

export interface MagicScenario extends SecondaryControls {
  state(): Promise<MagicFrame>
  report: { scenarios: MagicReport[] }
}

interface DamageReport {
  normalDamage: number
  enhancedDamage: number
}

interface LearningResult {
  learning: string
  enabled: boolean
  firstDay: number
  secondDay: number
}

interface LearningCap {
  learningStart: number
  scenarioLevelCap: number
  cappedExperience: number
}

type AbilityReport =
  | (DamageReport & { sorcery: string; unmodified: number })
  | (DamageReport & { armorer: string })
  | LearningResult
  | LearningCap

export interface AbilityScenario extends SecondaryControls {
  report: { scenarios: AbilityReport[] }
}

interface EstateResult {
  estates: string
  dailyGold: number[]
  weeklyResources: number[][]
  recurringResources: number[]
}

type ExplorationResult =
  | { pathfinding: string; movement: number[] }
  | EstateResult
  | { scholar: string; enabled: boolean; week: number; spells: number[] }

export interface ExplorationFrame extends SecondaryFrame {
  resources: AdventureResources
  spellbook: {
    combatSpells?: boolean
    spells?: readonly { id: number }[]
  }
}

export interface ExplorationScenario extends SecondaryControls {
  boot(
    options:
      | SecondarySetup
      | { save: number[]; enabled: boolean; artifactLanguage: string },
  ): Promise<unknown>
  state(): Promise<ExplorationFrame>
  save(): Promise<number[]>
  report: { scenarios: ExplorationResult[] }
}

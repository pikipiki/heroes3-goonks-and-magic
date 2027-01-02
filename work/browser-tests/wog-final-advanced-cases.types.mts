import type { Page } from 'playwright-core'
import type { WornArtifact } from './native-published-state.types.mts'

interface AdventureProfile {
  enabled?: boolean
  adventureFixture?: string
  adventureSeed?: number
  adventureChoices?: readonly (readonly [number, number])[]
  artifactLanguage?: string
  save?: number[]
  enemyType?: string
  enemyCount?: number
  heroLevelLimit?: number
}

interface AdvancedUnit {
  occupied: readonly [number, ...number[]]
  enemy: boolean
  stackId: number
  count: number
}

interface AdvancedHero {
  level: number
  picked?: WornArtifact
  primarySkills: readonly number[]
}

export interface AdvancedFrame {
  heroWindow: AdvancedHero
  mode: string
  canAct?: boolean
  heroCanCast?: boolean
  heroSpellCastLimitReached: boolean
  selectedSpellId?: number
  round: number
  activeUnit?: { name: string; commander: boolean }
  equipment: readonly WornArtifact[]
  dialogKind?: string
  dialogPresentation: {
    lines?: readonly string[]
    unit: { name: string }
    choices: readonly { selectable: boolean; skillId: number }[]
  }
  battleUnits: readonly AdvancedUnit[]
}

type AdvancedReport =
  | { mode: number; level: number }
  | {
      set: string
      primarySkills: readonly (readonly number[])[]
      unequipAndReload: boolean
    }
  | { classSet: string; primarySkills: readonly (readonly number[])[] }
  | { commander: string; survivedReload: boolean }
  | { wizardSet: string }

export interface EquipmentScenario {
  boot(options: AdventureProfile): Promise<unknown>
  sheet(): Promise<AdvancedHero>
  state(): Promise<AdvancedFrame>
  report: { scenarios: AdvancedReport[] }
  page(): Page
}

interface CombatActions {
  command(code: number, ...values: number[]): Promise<unknown>
  wait(predicate: () => unknown): Promise<unknown>
  wait(
    predicate: (prior: { stackId: number; count: number }) => unknown,
    prior: { stackId: number; count: number },
  ): Promise<unknown>
}

export interface SetScenario extends EquipmentScenario, CombatActions {
  output: string
  save(): Promise<number[]>
}

export interface CareerScenario extends SetScenario {
  approachEnemy(): Promise<void>
}

export interface WizardScenario
  extends Omit<EquipmentScenario, 'sheet'>, CombatActions {
  approachEnemy(): Promise<void>
}

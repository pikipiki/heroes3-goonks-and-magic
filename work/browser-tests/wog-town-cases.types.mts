import type { AdventureResources } from './wog-adventure.types.mts'
import type { Improvement } from '../../src/browser/town-building-model.mts'
import type { Page } from 'playwright-core'

interface AdventureControls {
  command(code: number, ...values: number[]): Promise<unknown>
  wait(predicate: () => unknown): Promise<unknown>
  page(): Page
}

interface AdventureOptions {
  enabled: boolean
  adventureFixture: string
  adventureChoices?: readonly (readonly [number, number])[]
  artifactLanguage?: string
  inTown?: boolean
}

interface LoanBank {
  readonly offers: readonly { resource: number; limit: number }[]
  readonly loan: { balance: number }
}

export interface TownProjection {
  readonly mode: string
  readonly turn?: boolean
  readonly day?: number
  readonly loanBank?: { loan?: { balance: number } }
}

export interface BankScenario extends AdventureControls {
  boot(options: AdventureOptions): Promise<unknown>
  state(): Promise<{ resources: readonly number[]; loanBank?: LoanBank }>
  report: {
    scenarios: { principal: number; repaid: number; fullRepaymentDay: number }[]
  }
}

interface WarfareSheet {
  readonly skills: readonly { name: string; mastery: string }[]
  readonly warMachines: readonly {
    artifact: number
    stats: { damagePercent: number }
  }[]
}

interface WarfareSetup extends AdventureOptions {
  enemyType: string
  enemyCount: number
}

interface WarfareReport {
  enabled: boolean
  skillNames: string[]
  shots: number
  shotDamagePercent: number
}

export interface WarfareScenario extends AdventureControls {
  boot(
    options: WarfareSetup | { save: number[]; artifactLanguage: string },
  ): Promise<unknown>
  sheet(): Promise<WarfareSheet>
  save(): Promise<Iterable<number>>
  state(): Promise<{
    battleUnits: readonly {
      enemy: boolean
      key: string
      remainingShots: number
    }[]
  }>
  approachEnemy(): Promise<void>
  report: { scenarios: WarfareReport[] }
}

interface SiegeUnit {
  readonly enemy: boolean
  readonly key: string
  readonly occupied: readonly number[]
  readonly count: number
  readonly maximumHealth: number
  readonly remainingShots: number
  readonly canShootAt: boolean
  readonly stackId: number
}

export interface SiegeFrame {
  readonly mode: string
  readonly battleUnits: readonly SiegeUnit[]
  readonly canAct?: boolean
  readonly activeUnit: SiegeUnit
}

export interface SiegeScenario {
  boot(options: WarfareSetup): Promise<unknown>
  sheet(): Promise<{ level: number }>
  state(): Promise<SiegeFrame>
  approachEnemy(): Promise<void>
  page(): Page
  command(code: number, ...values: number[]): Promise<unknown>
  wait(predicate: () => unknown): Promise<unknown>
  wait(
    predicate: (previous: number) => boolean,
    previous: number,
  ): Promise<unknown>
  report: { scenarios: { catapult: SiegeUnit; shotsAfter: number }[] }
}

export interface CastleBuilding {
  readonly id: number
  readonly improvement?: Improvement & { readonly cost: AdventureResources }
}

export interface CastleProjection extends TownProjection {
  readonly weeklyRecruitsReady?: boolean
  readonly buildings?: readonly CastleBuilding[]
}

interface CastleTown {
  readonly weeklyRecruits: readonly [
    { growth: number },
    ...{ growth: number }[],
  ]
}

export interface CastleScenario extends AdventureControls {
  boot(options: AdventureOptions): Promise<unknown>
  state(): Promise<{
    buildings: readonly CastleBuilding[]
    resources: AdventureResources
    towns: readonly [CastleTown, ...CastleTown[]]
  }>
  report: {
    scenarios: { townIncomeIncrease: number; dwellingGrowthIncrease: number }[]
  }
}

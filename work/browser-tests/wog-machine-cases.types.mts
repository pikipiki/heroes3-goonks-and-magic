import type { Page } from 'playwright-core'
import type { AdventureResources } from './wog-adventure.types.mts'

interface Blacksmith {
  readonly cost: number
  readonly canBuy: boolean
  readonly fleet: { owned: number; stock: number }
}

export interface FleetFrame {
  readonly mode: string
  readonly heroName: string
  readonly hasPath?: boolean
  readonly heroMoving?: boolean
  readonly mapOverview?: unknown
  readonly resources: AdventureResources
  readonly dialogKind?: string
  readonly blacksmith: Blacksmith
  readonly battleUnits: readonly {
    key: string
    enemy: boolean
    count: number
  }[]
  readonly recruitUnit: { key: string }
  readonly recruitMaximum: number
  readonly recruitAmount: number
}

interface FleetSetup {
  enabled: boolean
  inTown?: boolean
  adventureFixture: string
  adventureChoices: readonly (readonly [number, number])[]
  artifactLanguage: string
  enemyType?: string
  enemyCount?: number
}

interface TownPurchase {
  boughtBallistas: number
  totalGoldPaid: number
  combatCount: number
  townStockExhausted: boolean
}

interface FactoryPurchase {
  factoryBallistasBoughtTogether: number
  totalGoldPaid: number
}

export interface FleetScenario {
  boot(options: FleetSetup): Promise<unknown>
  sheet(): Promise<{ warMachines: readonly { name: string; count: number }[] }>
  state(): Promise<FleetFrame>
  command(code: number, ...values: number[]): Promise<unknown>
  wait(predicate: () => unknown): Promise<unknown>
  wait<Value>(
    predicate: (value: Value) => unknown,
    previous: Value,
    timeout: number,
  ): Promise<unknown>
  approachEnemy(distance: number): Promise<void>
  page(): Page
  report: { scenarios: (TownPurchase | FactoryPurchase)[] }
}

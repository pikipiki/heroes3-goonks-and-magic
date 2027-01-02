import type { AdventureResources } from './wog-adventure.types.mts'
import type { Page } from 'playwright-core'

interface AdventureGuard {
  enemy: boolean
  key: string
  armySlot: number
  count: number
  remainingShots: number
  maximumHealth: number
  experienceRank: number
  experiencePerUnit: number
}

export interface AdventureFrame {
  mode: string
  turn?: boolean
  day: number
  battleUnits: readonly AdventureGuard[]
  resources: AdventureResources
  towns?: readonly unknown[]
  dialogPresentation: { lines: readonly string[] }
  creatureUpgrades: readonly { key: string; id: number; affordable: boolean }[]
  creatureUnit: { key: string; count: number }
  armies: readonly {
    id: number
    slots: readonly ({ key: string } | null)[]
  }[]
}

export interface AdventureSetup {
  enabled: boolean
  adventureChoices: readonly (readonly [number, number])[]
  adventureFixture?: string
  artifactLanguage?: string
  viewport?: { width: number; height: number }
  enemyType?: string
  enemyCount?: number
  difficulty?: number
  save?: number[]
}

type Observation =
  | { enabled: boolean; guardCount: number; startingExperience: number }
  | { neutralRank: number; day: number; difficulty: number }
  | { survivedWithoutTowns: boolean; day: number }
  | { paidNeutralJoining: number }
  | { crossFactionUpgrade: string }

export interface AdventureScenario {
  boot(setup: AdventureSetup): Promise<unknown>
  page(): Page
  wait(predicate: () => unknown): Promise<unknown>
  wait(predicate: (day: number) => unknown, day: number): Promise<unknown>
  command(code: number, ...values: number[]): Promise<unknown>
  approachEnemy(): Promise<void>
  state(): Promise<AdventureFrame>
  report: { scenarios: Observation[] }
}

export interface GuardScenario extends AdventureScenario {
  sheet(): Promise<{ level: number; experience: number }>
  save(): Promise<number[]>
}

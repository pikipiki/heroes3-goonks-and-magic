import type { Page } from 'playwright-core'
import type { AdventureResources } from './wog-adventure.types.mts'

interface Companion {
  readonly unit?: { key: string }
  readonly bannerStyle?: number
  readonly alive: boolean
  readonly experience: number
  readonly canResurrect: boolean
  readonly resurrectionCost: number
}

export interface CompanionLobbyFrame {
  readonly mode: string
  readonly heroWindow?: { henchman?: Companion }
  readonly battleUnits: readonly {
    armySlot: number
    enemy: boolean
    key: string
    count: number
  }[]
  readonly resources: AdventureResources
}

interface LobbySetup {
  enabled: boolean
  companionChoice?: number
  bannerInventory?: boolean
  viewport?: { width: number; height: number }
  artifactLanguage?: string
  save?: number[]
  dead?: boolean
  inTown?: boolean
}

export interface ResurrectionScenario {
  boot(options: LobbySetup): Promise<unknown>
  page(): Page
  wait(predicate: () => unknown): Promise<unknown>
  state(): Promise<CompanionLobbyFrame>
  sheet(): Promise<{ henchman?: Companion }>
}

export interface CompanionLobbyScenario extends ResurrectionScenario {
  startBattle(): Promise<void>
  resolve(): Promise<unknown>
  command(code: number): Promise<unknown>
  save(): Promise<number[]>
  report: { scenarios: string[] }
}

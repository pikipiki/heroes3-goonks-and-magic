import type { AdventureResources } from './wog-adventure.types.mts'
import type { Page } from 'playwright-core'

export interface CalendarFrame {
  readonly mode: string
  readonly turn?: boolean
  readonly day: number
  readonly heroId: number
  readonly resources: AdventureResources
  readonly creatureUnit: {
    key: string
    health: number
    damageMin: number
    damageMax: number
  }
  readonly fortFamilies: readonly { level: number; count: number }[]
  readonly monsterWeekDetails: string
}

export interface CalendarResult {
  before: number[]
  resourceWeek: number[]
  beforeStats: number[]
  armyWeekStats: number[]
  beforeStock: number
  armyWeekStock: number
}

interface WeekForecast {
  prediction: string
  nextWeek: string
  savedWanderingGroups: boolean
}

interface WeekComparison {
  monsterWeeks: string
  vanilla: CalendarResult
  enhanced: CalendarResult
}

export interface CalendarScenario {
  boot(options: {
    enabled?: boolean
    adventureFixture?: string
    adventureSeed?: number
    artifactLanguage: string
    adventureChoices?: readonly (readonly [number, number])[]
    save?: number[]
  }): Promise<unknown>
  state(): Promise<CalendarFrame>
  command(code: number, ...values: number[]): Promise<unknown>
  wait(predicate: () => unknown): Promise<unknown>
  wait(
    predicate: (day: number) => unknown,
    day: number,
    timeout: number,
  ): Promise<unknown>
  page(): Page
  save(): Promise<number[]>
  report: { scenarios: (WeekForecast | WeekComparison)[] }
}

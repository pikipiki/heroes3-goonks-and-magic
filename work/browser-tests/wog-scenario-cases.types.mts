import type { Page } from 'playwright-core'

interface ScenarioControls {
  command(code: number): Promise<unknown>
  page(): Page
}

interface BattleStack {
  readonly armySlot: number
  readonly enemy: boolean
  readonly key: string
  readonly remainingCasts: number
}

interface MagicReport {
  knowledgePerCast: number
  knowledge: number
  companionCasts: number
  regularCasts: number
}

export interface MagicScenario extends ScenarioControls {
  boot(options: {
    companionChoice: number
    henchmanType: string
    settings: { moreSpellEveryXKnl: number }
  }): Promise<unknown>
  sheet(): Promise<{ henchman: { unit: { key: string } } }>
  state(): Promise<{ battleUnits: readonly BattleStack[] }>
  startBattle(): Promise<unknown>
  wait(predicate: () => boolean): Promise<unknown>
  report: { scenarios: MagicReport[] }
}

export interface Discovery {
  steps: number
  wording: string
}

interface ScoutingFrame {
  readonly day: number
  readonly movement: number
  readonly mode: string
  readonly heroMana: number
  readonly dialogPresentation?: { lines?: readonly string[] }
}

export interface ScoutingScenario extends ScenarioControls {
  boot(options: {
    enabled: boolean
    adventureFixture: string
    adventureSeed: number
    artifactLanguage: string
    adventureChoices: readonly (readonly [number, number])[]
  }): Promise<unknown>
  state(): Promise<ScoutingFrame>
  approachEnemy(direction: number): Promise<unknown>
  wait(
    predicate: (previous: number) => boolean | undefined,
    previous: number,
    timeout: number,
  ): Promise<unknown>
  report: { scenarios: { scouting: string; discovery: Discovery }[] }
}

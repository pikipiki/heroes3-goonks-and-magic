import type { Page } from 'playwright-core'

interface CommanderTree {
  readonly abilities: readonly { id: number; learned: boolean }[]
  readonly skills: readonly { id: number; rank: number }[]
}

interface CommanderDialog {
  readonly lines: readonly string[]
  readonly commanderTree: CommanderTree
}

interface HutObservation {
  enabled: boolean
  accepted: boolean
  learnedMaximumDamage: boolean
  increasedCommanderAttack: boolean
  heroLearnedHutSkill: boolean
}

export interface CommanderHutScenario {
  boot(options: {
    enabled: boolean
    adventureFixture: string
    adventureChoices: readonly (readonly [number, number])[]
    artifactLanguage: string
  }): Promise<unknown>
  sheet(): Promise<{ skills: readonly { name: string }[] }>
  state(): Promise<{ mode: string; dialogPresentation: CommanderDialog }>
  command(code: number): Promise<unknown>
  wait(predicate: () => unknown): Promise<unknown>
  wait(
    predicate: (original: string) => boolean,
    original: string,
  ): Promise<unknown>
  approachEnemy(distance: number): Promise<void>
  page(): Page
  report: { scenarios: HutObservation[] }
}

import type { NativeWaitResult } from './native-wait.types.mts'

interface ExperienceProgram {
  readonly sha256: string
  readonly originalMessages: readonly string[]
  readonly initializers: readonly unknown[]
  readonly blocks: readonly unknown[]
}

interface HeroSheet {
  readonly experience: number
  readonly henchman: {
    readonly experience: number
    readonly alive: boolean
    readonly stackExperience: number
  }
}

interface ExperienceRun {
  boot: (options: Readonly<Record<string, unknown>>) => Promise<void>
  sheet: () => Promise<HeroSheet>
  command: (action: number) => Promise<void>
  wait: (ready: () => boolean) => NativeWaitResult
  startBattle: () => Promise<void>
  resolve: () => Promise<void>
  page: () => { close: () => Promise<void> }
  report: { scenarios: unknown[] }
  output: string
  save: () => Promise<Uint8Array>
}

export function signedExperienceProgram(
  before: number,
  after: number,
): ExperienceProgram
export function runSignedExperience(context: ExperienceRun): Promise<void>

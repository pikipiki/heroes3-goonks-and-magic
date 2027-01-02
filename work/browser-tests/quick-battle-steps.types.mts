import type { Page } from 'playwright-core'
import type {
  HostedFixtureHost,
  HostedFixtureState,
} from './hosted-match-steps.types.mts'

interface QuickMap extends HostedFixtureState {
  readonly turn?: boolean
  readonly hasPath?: boolean
  readonly heroMoving?: boolean
  readonly autosaveAllowed?: boolean
  readonly dialogKind?: string
}
export type QuickState = QuickMap &
  (
    | { readonly canAct: true; readonly round: number }
    | { readonly canAct?: false; readonly round?: number }
  )

export interface QuickGame {
  readonly page: Page
  command(...values: number[]): Promise<void>
  settle(): Promise<void>
  prepare(
    message:
      { readonly pointer: readonly number[] } | { readonly file: string },
  ): Promise<void>
  reach(
    label: string,
    accepted: (state: QuickState) => boolean | undefined,
  ): Promise<QuickState>
  state(): QuickState
  turns(): number
  finish(): void
  close(): Promise<void>
}

export interface QuickSession {
  readonly game: QuickGame
  readonly host: HostedFixtureHost & { readonly failures: readonly unknown[] }
  readonly close: () => Promise<void>
}

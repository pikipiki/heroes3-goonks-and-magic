import type { Page, WebSocketRoute } from 'playwright-core'

export interface HostedFixtureSeat {
  currentPlayer?: number | undefined
  day?: number | undefined
  resources?: readonly number[] | undefined
  heroName?: string | undefined
}

export interface HostedFixtureState extends HostedFixtureSeat {
  mode?: string
  onlineGame?: boolean
  turn?: boolean
}

export interface HostedFixtureGame {
  page: Page
  reach: (
    label: string,
    accepted: (state: HostedFixtureState) => boolean | undefined,
  ) => Promise<HostedFixtureState>
}

export interface HostedFixtureHost {
  alertsPath: string
  roomCode: string
  accept: (socket: WebSocketRoute) => void
}

export interface HostedScenarioEngine {
  readonly game: string
  scenarios(
    players: string | number | null,
  ): Promise<readonly { readonly id: string }[]>
  remove(): void
}

export interface ResumableGame extends HostedFixtureGame {
  state(): HostedFixtureState
  finish(): void
  close(): Promise<void>
}

export interface CheckpointEngine {
  readonly journal: readonly string[]
  saved(): boolean
  running(): boolean
  remove(): void
}

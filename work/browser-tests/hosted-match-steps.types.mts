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

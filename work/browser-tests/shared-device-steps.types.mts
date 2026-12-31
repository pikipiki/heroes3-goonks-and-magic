import type { Page } from 'playwright-core'

export interface SharedDeviceState {
  readonly mode?: string
  readonly day?: number
  readonly heroName?: string
  readonly turn?: boolean
  readonly currentPlayer?: number
  readonly lobbyReady?: boolean
  readonly selectedMap?: string
  readonly lobbyHumanCount?: number
}

export interface SharedDeviceGame {
  readonly page: Page
  prepare(message: { readonly file: string }): Promise<void>
  command(...values: number[]): Promise<void>
  reach(
    label: string,
    accepted: (state: SharedDeviceState) => boolean | undefined,
  ): Promise<SharedDeviceState>
}

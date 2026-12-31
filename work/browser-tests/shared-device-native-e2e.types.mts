import type { Page } from 'playwright-core'
import type { SharedDeviceState } from './shared-device-steps.types.mjs'

export interface LocalState extends SharedDeviceState {
  readonly players: readonly {
    readonly name: string
    readonly color: number
    readonly human: boolean
  }[]
}

export interface LocalGame {
  readonly page: Page
  reach(
    label: string,
    accepted: (state: SharedDeviceState) => boolean | undefined,
  ): Promise<LocalState>
  finish(): void
  close(): Promise<void>
}

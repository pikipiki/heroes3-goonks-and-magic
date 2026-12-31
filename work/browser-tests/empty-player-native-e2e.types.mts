import type { SharedDeviceGame } from './shared-device-steps.types.mjs'

export interface EmptyPlayerGame extends SharedDeviceGame {
  finish(): void
  close(): Promise<void>
}

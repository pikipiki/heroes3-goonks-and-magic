import type { Mock } from 'vitest'
import type { AutosaveStatus } from '../../src/browser/autosave.mts'
export type Listener = (event?: { detail?: unknown }) => void
export interface WindowDouble {
  Module: { _vcmiMobileCommand: Mock }
  addEventListener: (name: string, handler: Listener) => Map<string, Listener>
  dispatchEvent: (event: unknown) => number
  goonkAutosaveStatus?: AutosaveStatus
}
export interface RecordedWindow {
  fakeWindow: WindowDouble
  winListeners: Map<string, Listener>
  command: Mock
  dispatched: unknown[]
}

import type { Page, ViewportSize } from 'playwright-core'
import type { PublishedStateObserver } from './native-published-state.mjs'

export interface JourneyWords {
  readonly adventure: string
  readonly browse: RegExp
  readonly more: RegExp
  readonly start: string
  readonly catalogue: string
  readonly scene: string
  readonly centre: string
  readonly actions: string
  readonly close: string
  readonly menu: string
  readonly settings: string
  readonly oneClickMovement: string
}

export interface JourneyOptions {
  readonly origin?: string
  readonly browserName?: string
  readonly language?: string
  readonly viewport?: ViewportSize
  readonly scenario?: Uint8Array
  readonly prepare?: (page: Page) => unknown
}

export interface JourneyControls {
  readonly page: Page
  readonly words: JourneyWords
}

export interface NativeJourney extends JourneyControls {
  readonly engine: PublishedStateObserver
  readonly errors: readonly string[]
  close(): Promise<void>
}

export type AdventureControls = Pick<NativeJourney, 'page' | 'engine' | 'words'>

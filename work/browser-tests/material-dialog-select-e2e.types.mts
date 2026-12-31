import type { Locator, Page } from 'playwright-core'
import type { EngineBridge } from './engine-bridge-fixture.mjs'

export interface DialogScene {
  readonly page: Page
  readonly bridge: EngineBridge
  readonly settings: Locator
}

import type { Page } from 'playwright-core'
import type { EngineBridge } from './engine-bridge-fixture.mjs'

export interface ExchangeCycle {
  page: Page
  bridge: EngineBridge
  label: string
  cycle: number
}

export interface ExchangeResult {
  kind: string
  language: string
  viewport: { width: number; height: number }
  cycles: number
}

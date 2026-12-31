import type { Locator, Page } from 'playwright-core'
import type { EngineBridge } from './engine-bridge-fixture.mjs'

type ModalCommand = [string, ...(string | boolean)[]]

export interface ModalJourney {
  page: Page
  bridge: EngineBridge
  panel(name: string): Locator
  button(name: string, label: string): Locator
  background: Locator
  focused(expected: string, message: string): Promise<string>
  inside(name: string, message: string): Promise<string>
  run(...commands: ModalCommand[]): Promise<void>
  preserved(): Promise<void>
  counted(kind: string, expected: readonly unknown[][]): Promise<void>
}

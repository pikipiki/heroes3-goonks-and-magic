import type { TemporaryBoot } from '../../src/browser/boot-screen.mts'

export interface BootFixtureGlobals {
  goonkEngineProgress?: typeof globalThis.goonkEngineProgress | null
  goonkEngineStartupError?: typeof globalThis.goonkEngineStartupError
}

export interface BootFixtureWindow {
  goonkTemporaryBoot?: Pick<TemporaryBoot, 'ready'>
}

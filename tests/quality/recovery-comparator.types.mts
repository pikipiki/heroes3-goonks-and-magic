import type { ComparisonRoute } from './comparison-route.types.mts'

export interface RecoveryPage {
  route: (
    pattern: string,
    handler: (request: ComparisonRoute) => Promise<void>,
  ) => void
  on: (event: string, handler: (issue: Error) => void) => void
  goto: (url: string) => Promise<void>
  locator: (selector: string) => object
  evaluate: (callback: (state: unknown) => unknown, state?: unknown) => unknown
  waitForFunction: (check: (phase: string) => boolean, phase: string) => void
  addInitScript: (install: (locale: string) => void, language: string) => void
  mouse: { move: () => void }
  screenshot: () => Buffer
  close: () => void
}

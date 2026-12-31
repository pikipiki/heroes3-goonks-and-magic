import type { ComparisonRoute } from './comparison-route.types.mts'

export interface LibraryPage {
  route: (
    pattern: string,
    handler: (request: ComparisonRoute) => Promise<void>,
  ) => void
  on: (event: string, handler: (issue: Error) => void) => void
  goto: () => Promise<void>
  evaluate: (
    callback: (argument: unknown) => unknown,
    argument?: unknown,
  ) => unknown
  locator: () => object
  addInitScript: (install: (locale: string) => void, language: string) => void
  setDefaultTimeout: () => void
  mouse: { move: () => void }
  screenshot: () => Buffer
  close: () => void
}

import type { ComparisonRoute } from './comparison-route.types.mts'

export interface BootPage {
  route: (
    pattern: string,
    handler: (request: ComparisonRoute) => Promise<void>,
  ) => void
  on: (event: string, handler: (issue: Error) => void) => void
  goto: () => Promise<void>
  evaluate: (callback: (step?: string) => unknown, phase?: string) => unknown
  locator: (selector: string) => object
  getByRole: () => object
  screenshot: () => Buffer
  close: () => void
}

import type { ComparisonRoute } from './comparison-route.types.mts'

export interface CaptureFailure {
  readonly route?: Error
  readonly script?: Error
  readonly status?: number
}

export interface StoryResponse {
  url: () => string
  status: () => number
}

export interface StoryPage {
  on: (event: string, handler: (value: Error | StoryResponse) => void) => void
  route: (
    pattern: string,
    handler: (request: ComparisonRoute) => Promise<void>,
  ) => void
  goto: (url: string) => Promise<void>
  getByRole: () => object
  setDefaultTimeout: () => void
  mouse: { move: () => void }
  evaluate: (callback: () => Promise<void>) => Promise<void>
  screenshot: () => Buffer
  close: () => void
}

import type { Page } from 'playwright-core'

interface SaveRequest {
  readonly path?: string
  readonly tag?: number
}

export function readCompletedNativeSave(
  page: Page,
  command: (action: 34, tag: number) => Promise<unknown>,
  options?: SaveRequest,
): Promise<Buffer>

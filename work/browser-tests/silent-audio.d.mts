import type { Page } from 'playwright-core'

export function silenceTestAudio(
  page: Pick<Page, 'addInitScript'>,
): Promise<void>

import type { Page } from 'playwright'
import type { MatrixCase } from './material-screen-cases.types.mts'

export const mithrilPriceScreenCases: readonly MatrixCase[]
export function assertMithrilPriceScreen(
  page: Page,
  screen: string,
  language: 'fr' | 'en',
): Promise<void>

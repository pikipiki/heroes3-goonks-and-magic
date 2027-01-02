import type { Page } from 'playwright'
import type { MatrixCase } from './material-screen-cases.types.mts'

export const hostedDeleteScreenCases: readonly MatrixCase[]
export const hostedAlertsScreenCases: readonly MatrixCase[]
export function assertHostedAlertsScreen(
  page: Page,
  screen: string,
  language: 'fr' | 'en',
): Promise<void>
export function assertHostedDeleteScreen(
  page: Page,
  screen: string,
  language: 'fr' | 'en',
): Promise<void>

import type { Page } from 'playwright'
import type { MatrixCase } from './material-screen-cases.types.mts'

export const hostedFlowScreenCases: readonly MatrixCase[]
export function installHostedFlowFixture(
  page: Page,
  canCreate: boolean,
): Promise<void>
export function assertHostedFlowScreen(
  page: Page,
  screen: string,
  language: 'fr' | 'en',
): Promise<void>

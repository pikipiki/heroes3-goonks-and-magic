import type { Page } from 'playwright'
import type { MatrixCase } from './material-screen-cases.types.mts'

export const battleCameraScreenCases: readonly MatrixCase[]
export function assertBattleCameraScreen(
  page: Page,
  screen: string,
  language: 'fr' | 'en',
): Promise<void>

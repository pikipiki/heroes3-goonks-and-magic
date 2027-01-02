import type { Page } from 'playwright'
import type { MatrixCase } from './material-screen-cases.types.mts'

export const campaignMediaScreenCases: readonly MatrixCase[]
export function routeCampaignMedia(page: Page): Promise<void>
export function assertCampaignMediaScreen(
  page: Page,
  screen: string,
  language: 'fr' | 'en',
): Promise<void>

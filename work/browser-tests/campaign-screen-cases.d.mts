import type { Page } from 'playwright'
import type { MatrixCase } from './material-screen-cases.types.mts'

export const campaignScreenCases: readonly MatrixCase[]
export const campaignDialogScreenCases: readonly MatrixCase[]
export function assertCampaignDialog(page: Page, screen: string): Promise<void>
export function assertCampaignDialogReceipt(
  page: Page,
  screen: string,
  state: { readonly dialogPresentation: { readonly queryId: number } },
): Promise<void>
export function assertCampaignScreen(
  page: Page,
  screen: string,
  language: 'fr' | 'en',
): Promise<void>
export function assertCampaignClose(page: Page): Promise<void>

import type { ConfiguredPage } from './remaining-g2-actions.types.mts'

export type ScreenCheck = (
  page: ConfiguredPage,
  screen: string,
  language: 'fr' | 'en',
) => Promise<void>

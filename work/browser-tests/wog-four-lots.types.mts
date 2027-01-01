import type { Page } from 'playwright-core'
import type { mapTile } from './wog-four-lots-turns.mjs'

export type FourLotsCommand = (
  page: Page,
  action: number,
  ...payload: [number?, number?, number?, number?, number?]
) => Promise<void>

export type FourLotsTile = typeof mapTile

import type {
  GuildPlayer,
  GuildRow,
} from '../../src/browser/engine/thieves-guild-schema.mts'
import type { Page } from 'playwright-core'
import type { mapTile } from './wog-four-lots-turns.mjs'

export type FourLotsCommand = (
  page: Page,
  action: number,
  ...payload: [number?, number?, number?, number?, number?]
) => Promise<void>

export type FourLotsTile = typeof mapTile

export interface GuildObservation {
  readonly gold: GuildRow['ranks']
  readonly materials: GuildRow['ranks']
  readonly rare: GuildRow['ranks']
  readonly blue: GuildPlayer | undefined
  readonly tan: GuildPlayer | undefined
}

import type { JSHandle, Locator, Page } from 'playwright'

interface MapView {
  x: number
  y: number
  w: number
  h: number
}

type Command = (page: Page, action: number) => Promise<unknown>

export function centerMapTile(
  page: Page,
  tileX: number,
  tileY: number,
): Promise<MapView>
export function mapTile(
  page: Page,
  tileX: number,
  tileY: number,
  action: number,
): Promise<void>
export function advanceDay(
  page: Page,
  command: Command,
  targetDay: number,
): Promise<string[]>
export function reloadAtDay(
  page: Page,
  command: Command,
  day: number,
  save: Buffer,
): Promise<void>
export function acknowledgeVictory(page: Page, command: Command): Promise<void>
export function finishBattle(
  page: Page,
  command: Command,
  expectedNotice?: string,
): Promise<void>
export function waitForMap(
  page: Page,
  timeout?: number,
): Promise<JSHandle<unknown>>
export function expectDialog(
  page: Page,
  pattern: string | RegExp,
): Promise<Locator>
export function cancelDialog(page: Page): Promise<void>

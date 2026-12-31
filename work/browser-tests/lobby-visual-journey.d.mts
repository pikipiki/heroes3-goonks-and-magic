import type { Browser, Locator, Page, ViewportSize } from 'playwright-core'
import type { EngineBridge } from './engine-bridge-fixture.mjs'

interface Castle {
  readonly id: number
  readonly key: string
  readonly name: string
}
interface MapOption {
  readonly index: number
  readonly name: string
  readonly width: number
  readonly height: number
  readonly players: number
  readonly castleChoice?: boolean
}
export interface LobbyJourney {
  readonly page: Page
  readonly bridge: EngineBridge
  readonly picker: Locator
  readonly start: Locator
  readonly maps: Locator
  readonly own: Locator
  player(index: number): Locator
  choose(opener: Locator, option: string | RegExp): Promise<void>
  closePicker(): Promise<void>
}
export const portrait: ViewportSize
export const sizes: ViewportSize[]
export const decorative: { includeHidden: true }
export const players: {
  color: number
  name: string
  faction: number
  factions: Castle[]
}[]
export const lobby: {
  mode: string
  lobbyReady: boolean
  lobbyHumanCount: number
  selectedMap: string
  difficulty: number
  selectedFaction: number
  allowRandomFaction: boolean
  factions: Castle[]
  maps: [MapOption, MapOption]
  players: typeof players
}
export function openLobby(
  browser: Pick<Browser, 'newContext'>,
  language: string,
  prepare?: (page: Page) => void | Promise<void>,
): Promise<LobbyJourney>
export function artwork(button: Locator): Locator
export function waitForArtwork(button: Locator, source: string): Promise<void>
export function customise(scene: Pick<LobbyJourney, 'page'>): Promise<void>
export function checkCustomValues(
  scene: Pick<LobbyJourney, 'page'>,
): Promise<void>

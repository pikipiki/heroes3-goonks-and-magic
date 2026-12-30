import type { GameFixture } from './mobile-game-fixtures.mts'

export interface PortraitFallbacks {
  game: GameFixture
  hero: { id: number; name: string; owned: boolean }
  unit: { id: number; name: string; count: number; icon: string }
  openTab: (name: RegExp) => Promise<void>
  portrait: () => HTMLElement
  silhouettes: () => HTMLElement[]
  highResolution: { path: string; url: string }
}

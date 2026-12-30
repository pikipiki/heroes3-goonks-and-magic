import type { playerControls } from './mobile-user-fixtures.mts'
import type { TownFixture } from './town-building-menu-fixtures.types.mts'

export interface TownMenuPlayer extends TownFixture {
  readonly player: ReturnType<typeof playerControls>
  readonly title: (name: string) => HTMLElement | null
  readonly tile: (name: string) => HTMLElement | null
  readonly openBuilding: (name: string) => Promise<void>
  readonly step: (name: string | RegExp) => HTMLElement
  readonly openStep: (name: string | RegExp) => Promise<void>
  readonly lockedGroup: () => HTMLElement
  readonly lockedGroupOpen: () => boolean
}

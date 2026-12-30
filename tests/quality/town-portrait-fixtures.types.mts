import type { Mock } from 'vitest'

import type { TownState } from '../../src/browser/town-portrait-layout.mts'
import type { createTownPortrait } from '../../src/browser/town-portrait.mts'

export type PortraitFixtureFactory = (
  options: Parameters<typeof createTownPortrait>[0] & {
    readonly openBuildings: () => void
  },
) => ReturnType<typeof createTownPortrait>

export interface TownPortraitCanvasDouble {
  readonly drawImage: Mock<
    (image: CanvasImageSource, ...coordinates: number[]) => void
  >
  readonly save: Mock<() => void>
  readonly restore: Mock<() => void>
  readonly measureText: (text: string) => { readonly width: number }
}

export interface TownPortraitFixture {
  readonly root: HTMLDivElement
  readonly scene: HTMLCanvasElement
  readonly command: Mock<(action: number, value: number) => void>
  readonly portrait: ReturnType<PortraitFixtureFactory>
  readonly overlay: Element | null
  setState(next: TownState): void
}

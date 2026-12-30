import type { Mock } from 'vitest'

import type { createCreaturePresentation } from '../../src/browser/creature-presentation.mts'

type FixtureMock = Mock<(...args: unknown[]) => unknown>

export interface CreatureFixture {
  root: HTMLDivElement
  command: FixtureMock
  pointer: FixtureMock
  presentation: ReturnType<typeof createCreaturePresentation>
  panel: HTMLElement
  click(selector: string): void
}

export interface CanvasDouble {
  drawImage: FixtureMock
  clearRect: FixtureMock
  fillRect: FixtureMock
}

export interface HallDouble {
  update: FixtureMock
  panel: HTMLElement
  focusUnit: FixtureMock
  paint: Mock<() => boolean>
}

export interface StyleList {
  readonly length: number
  readonly [index: number]: string | undefined
  [Symbol.iterator]?:
    ((this: StyleList) => Iterator<string | undefined>) | undefined
}

export type PresentationFactory = (
  options: Parameters<typeof createCreaturePresentation>[0] & {
    buildingArt: FixtureMock
    openBuildings: FixtureMock
  },
) => ReturnType<typeof createCreaturePresentation>

import type { Mock } from 'vitest'

import type { createCreaturePresentation } from '../../src/browser/creature-presentation.mts'
import type { PreviewCreature } from '../../src/browser/creature-view-state.mts'

type FixtureMock = Mock<(...args: unknown[]) => unknown>

interface CreatureFixture {
  root: HTMLDivElement
  command: FixtureMock
  pointer: FixtureMock
  presentation: ReturnType<typeof createCreaturePresentation>
  panel: HTMLElement
  click(selector: string): void
}

export function useStyleIterator(): void

export function canvasContext(): {
  drawImage: FixtureMock
  clearRect: FixtureMock
  fillRect: FixtureMock
}

export function hallDouble(): {
  update: FixtureMock
  panel: HTMLElement
  focusUnit: FixtureMock
  paint: Mock<() => boolean>
}

export function mountPresentation(
  create: typeof createCreaturePresentation,
  reduced?: boolean,
): CreatureFixture

export const pikeman: PreviewCreature
export const halberdier: PreviewCreature
export const angelArmy: { slots: PreviewCreature[] }

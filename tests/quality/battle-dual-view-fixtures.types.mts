import type { Mock } from 'vitest'
import type { BattleDualView } from '../../src/browser/battle-dual-view.mts'

export interface FixtureLayout {
  mode?: string
  view?: string
  play?: number | null
}

interface OverviewCanvas {
  setPointerCapture(pointerId: number): void
  getBoundingClientRect(): Pick<
    DOMRect,
    'left' | 'top' | 'width' | 'height' | 'right' | 'bottom'
  >
}

export interface OverviewFixture {
  canvas: OverviewCanvas | null
  dual: Pick<BattleDualView, 'sync'> & {
    paint(
      original: Pick<HTMLCanvasElement, 'width' | 'height'>,
      detail: null,
      selected: null,
      tracking: null,
    ): void
  }
}

export interface MountedView {
  root: HTMLDivElement
  scene: HTMLCanvasElement
  state: { mode: string; battleUnits: { x: number; y: number }[] }
  dual: BattleDualView
  readonly canvas: HTMLCanvasElement | null
  readonly currentCanvas: HTMLCanvasElement | null
  onFocus: Mock<(...args: unknown[]) => unknown>
  setView(next: string): void
}

export type PointerSample = Event &
  Pick<
    PointerEvent,
    'pointerId' | 'isPrimary' | 'button' | 'clientX' | 'clientY'
  >

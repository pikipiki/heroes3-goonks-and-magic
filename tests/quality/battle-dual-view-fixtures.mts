import { vi } from 'vitest'

import type { createBattleDualView as BattleFactory } from '../../src/browser/battle-dual-view.mts'
import type {
  FixtureLayout,
  MountedView,
  PointerSample,
  OverviewFixture,
} from './battle-dual-view-fixtures.types.mts'

const cleanup: (() => void)[] = []

export function releaseViews(): void {
  cleanup.splice(0).forEach((dispose) => dispose())
}

export const context = {
  setTransform: vi.fn(),
  clearRect: vi.fn(),
  drawImage: vi.fn(),
}

export function size(element: object, width: number, height: number): void {
  Object.defineProperty(element, 'clientWidth', {
    configurable: true,
    value: width,
  })
  Object.defineProperty(element, 'clientHeight', {
    configurable: true,
    value: height,
  })
}

export function mountView(
  createBattleDualView: typeof BattleFactory,
  { mode = 'battle', view = 'whole', play = 700 }: FixtureLayout = {},
): MountedView {
  const root = document.createElement('div')
  const scene = document.createElement('canvas')
  root.append(scene)
  if (play !== null) {
    const playArea = document.createElement('div')
    playArea.className = 'mobile-play'
    size(playArea, 390, play)
    root.append(playArea)
  }
  document.body.append(root)
  size(root, 390, 844)
  const state = { mode, battleUnits: [{ x: 400, y: 307 }] }
  const onFocus = vi.fn()
  let currentView = view
  const dual = createBattleDualView({
    root,
    scene,
    getState: () => state,
    getView: () => currentView,
    onFocus,
  })
  cleanup.push(() => {
    state.mode = 'map'
    dual.sync()
  })
  const currentCanvas: () => HTMLCanvasElement | null = () =>
    root.querySelector<HTMLCanvasElement>('#battle-strategic-scene')
  let canvas: HTMLCanvasElement | null | undefined
  return {
    root,
    scene,
    state,
    dual,
    get canvas() {
      canvas ??= currentCanvas()
      return canvas
    },
    get currentCanvas() {
      return currentCanvas()
    },
    onFocus,
    setView(next: string): void {
      currentView = next
    },
  }
}

export function pointer(
  type: string,
  extra: PointerEventInit = {},
): PointerSample {
  const event = new Event(type, { bubbles: true, cancelable: true })
  return Object.assign(event, {
    pointerId: 1,
    isPrimary: true,
    button: 0,
    clientX: 195,
    clientY: 135,
    ...extra,
  })
}

export function readyCanvas(view: OverviewFixture): void {
  view.dual.sync()
  if (view.canvas === null) {
    throw new Error('Missing strategic canvas after sync')
  }

  size(view.canvas, 390, 271)
  view.canvas.setPointerCapture = vi.fn()
  vi.spyOn(view.canvas, 'getBoundingClientRect').mockReturnValue({
    left: 0,
    top: 0,
    width: 390,
    height: 271,
    right: 390,
    bottom: 271,
  })
  view.dual.paint({ width: 800, height: 600 }, null, null, null)
}

import { expect, vi } from 'vitest'
import { required } from '../../src/browser/required-value.mts'
import { sendState, setElementSize } from './mobile-fixtures.mts'

import type { PointerCaptureMocks } from './battle-player-fixtures.types.mts'
import type {
  BattlePoint,
  SceneEnvironment,
} from './mobile-battle-surface-fixtures.types.mts'

export function readyStrategicSurface(
  root: HTMLElement,
  width: number,
  height: number,
  top?: number,
  left?: number,
): HTMLCanvasElement & PointerCaptureMocks
export function readyStrategicSurface(
  root: HTMLElement,
  width: number,
  height: number,
  top = 0,
  left = 0,
): HTMLCanvasElement {
  const surface = required(
    root.querySelector<HTMLCanvasElement>('#battle-strategic-scene'),
    'strategic battle canvas',
  )
  setElementSize(surface, width, height, top, left)
  surface.setPointerCapture = vi.fn<(pointerId: number) => void>()
  surface.hasPointerCapture = vi.fn<(pointerId: number) => boolean>(() => true)
  surface.releasePointerCapture = vi.fn<(pointerId: number) => void>()
  return surface
}

export function openBattleSurface(
  environment: SceneEnvironment,
  root: HTMLElement,
  orientation: 'portrait',
  state: object,
): HTMLCanvasElement & PointerCaptureMocks
export function openBattleSurface(
  environment: SceneEnvironment,
  root: HTMLElement,
  orientation: 'portrait' | 'landscape',
  state: object,
): HTMLCanvasElement
export function openBattleSurface(
  environment: SceneEnvironment,
  root: HTMLElement,
  orientation: 'portrait' | 'landscape',
  state: object,
): HTMLCanvasElement {
  sendState({ mode: 'map', turn: true }, environment)
  const portrait = orientation === 'portrait'
  setElementSize(root, portrait ? 390 : 844, portrait ? 844 : 390)
  const scene = required(
    root.querySelector<HTMLCanvasElement>('#mobile-scene'),
    'mobile battle canvas',
  )
  setElementSize(scene, portrait ? 390 : 740, portrait ? 490 : 330, 48, 0)
  sendState(state, environment)
  const surface = portrait
    ? readyStrategicSurface(root, 390, 271, 48, 0)
    : scene
  vi.advanceTimersByTime(450)
  environment.runFrame(500)
  environment.runFrame(520)
  expect(root.dataset.battleLayout).toBe(portrait ? 'dual' : 'native')
  environment.runtime._vcmiMobileCommand.mockClear()
  environment.runtime._vcmiMobilePointer.mockClear()
  return surface
}

export function tapBattleCell(
  environment: SceneEnvironment,
  surface: HTMLCanvasElement,
  cell: BattlePoint,
  hold = 0,
): void {
  const mockedDrawing = required(
    surface.getContext('2d'),
    'battle canvas context',
  ).drawImage

  if (!vi.isMockFunction(mockedDrawing)) {
    throw new Error('Missing drawImage mock')
  }

  const [
    ,
    sourceX,
    sourceY,
    sourceWidth,
    sourceHeight,
    destinationX,
    destinationY,
    destinationWidth,
    destinationHeight,
  ] = required<readonly unknown[]>(
    mockedDrawing.mock.calls.findLast(
      ([canvas]: readonly unknown[]) => canvas === environment.canvas,
    ),
    'last battle image drawing',
  )

  if (typeof sourceX !== 'number' || typeof sourceY !== 'number') {
    throw new Error('Missing source image position')
  }

  if (typeof sourceWidth !== 'number' || typeof sourceHeight !== 'number') {
    throw new Error('Missing source image dimensions')
  }

  if (typeof destinationX !== 'number' || typeof destinationY !== 'number') {
    throw new Error('Missing destination image position')
  }

  if (
    typeof destinationWidth !== 'number' ||
    typeof destinationHeight !== 'number'
  ) {
    throw new Error('Missing destination image dimensions')
  }

  const viewport = surface.getBoundingClientRect()
  for (const type of ['pointerdown', 'pointerup']) {
    const pointer = new MouseEvent(type, {
      bubbles: true,
      clientX:
        viewport.left +
        destinationX +
        ((cell.x - sourceX) * destinationWidth) / sourceWidth,
      clientY:
        viewport.top +
        destinationY +
        ((cell.y - sourceY) * destinationHeight) / sourceHeight,
    })
    Object.defineProperty(pointer, 'pointerId', { value: 1 })
    surface.dispatchEvent(pointer)
    if (type === 'pointerdown' && hold > 0) vi.advanceTimersByTime(hold)
  }
}

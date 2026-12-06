import { expect, vi } from 'vitest'
import { sendState, setElementSize } from './mobile-fixtures.mjs'

export function openBattleSurface(environment, root, orientation, state) {
  sendState({ mode: 'map', turn: true }, environment)
  const portrait = orientation === 'portrait'
  setElementSize(root, portrait ? 390 : 844, portrait ? 844 : 390)
  const scene = root.querySelector('#mobile-scene')
  const strategy = root.querySelector('#battle-strategic-scene')
  setElementSize(scene, portrait ? 390 : 740, portrait ? 490 : 330, 48, 0)
  setElementSize(strategy, 390, 271, 48, 0)
  sendState(state, environment)
  vi.advanceTimersByTime(450)
  environment.runFrame(500)
  environment.runFrame(520)
  expect(root.dataset.battleLayout).toBe(portrait ? 'dual' : 'native')
  environment.runtime._vcmiMobileCommand.mockClear()
  environment.runtime._vcmiMobilePointer.mockClear()
  return portrait ? strategy : scene
}

export function tapBattleCell(environment, surface, cell, hold = 0) {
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
  ] = surface
    .getContext('2d')
    .drawImage.mock.calls.findLast(([canvas]) => canvas === environment.canvas)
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

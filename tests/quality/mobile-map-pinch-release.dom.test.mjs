import { afterEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  installMobileEnv,
  sampleMapState,
  sendState,
  setElementSize,
} from './mobile-fixtures.mjs'

let environment

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  installScreenComponents().dispose()
  environment?.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

it('waits for separated pinch points and requires a fresh map tap after release', async () => {
  vi.useFakeTimers()
  environment = installMobileEnv({ language: 'en' })
  await import('../../web/mobile.mjs')
  const root = document.querySelector('#mobile-app')
  const scene = root.querySelector('#mobile-scene')
  setElementSize(root, 390, 844)
  setElementSize(scene, 390, 620, 48, 0)
  scene.setPointerCapture = vi.fn()
  sendState({ ...sampleMapState, hasPath: false }, environment)
  const { _vcmiMobilePointer: pointer, _vcmiMobilePan: pan } =
    environment.runtime
  const context = scene.getContext('2d')
  const drawAt = (time) => {
    environment.runFrame(time)
    return context.drawImage.mock.calls.findLast(
      ([canvas]) => canvas === environment.canvas,
    )
  }
  const gesture = (type, pointerId, clientX) => {
    const event = new MouseEvent(type, { bubbles: true, clientX, clientY: 224 })
    Object.defineProperty(event, 'pointerId', { value: pointerId })
    scene.dispatchEvent(event)
  }

  const initialWidth = drawAt(500)[3]
  gesture('pointerdown', 1, 200)
  gesture('pointerdown', 2, 200)
  gesture('pointermove', 2, 220)
  expect(drawAt(520)[3]).toBe(initialWidth)
  gesture('pointermove', 2, 240)
  const pinchedWidth = drawAt(540)[3]
  expect(pinchedWidth).toBeLessThan(initialWidth)

  gesture('pointerup', 2, 240)
  gesture('pointermove', 1, 230)
  gesture('pointerup', 1, 230)
  expect(drawAt(560)[3]).toBe(pinchedWidth)
  expect(pointer).not.toHaveBeenCalled()
  expect(pan).not.toHaveBeenCalled()

  gesture('pointerdown', 3, 200)
  gesture('pointerup', 3, 200)
  expect(pointer).toHaveBeenCalledExactlyOnceWith(
    expect.any(Number),
    expect.any(Number),
    4,
  )
})

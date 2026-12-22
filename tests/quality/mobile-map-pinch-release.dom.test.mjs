import { afterEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { mobileScene, mobileShell, tapAt } from './battle-player-fixtures.mjs'
import { playerHand } from './touch-player-fixtures.mjs'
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
  const root = mobileShell()
  const scene = mobileScene()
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
  const finger = playerHand(scene)
  const [thumb, index] = [finger('thumb'), finger('index')]

  const initialWidth = drawAt(500)[3]
  thumb.press(200, 224)
  index.press(200, 224)
  index.move(220, 224)
  expect(drawAt(520)[3]).toBe(initialWidth)
  index.move(240, 224)
  const pinchedWidth = drawAt(540)[3]
  expect(pinchedWidth).toBeLessThan(initialWidth)

  index.release(240, 224)
  thumb.move(230, 224)
  thumb.release(230, 224)
  expect(drawAt(560)[3]).toBe(pinchedWidth)
  expect(pointer).not.toHaveBeenCalled()
  expect(pan).not.toHaveBeenCalled()

  await tapAt(scene, 200, 224)
  expect(pointer).toHaveBeenCalledExactlyOnceWith(
    expect.any(Number),
    expect.any(Number),
    4,
  )
})

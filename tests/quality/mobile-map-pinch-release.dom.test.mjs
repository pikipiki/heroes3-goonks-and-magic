import { afterEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { mobileScene, mobileShell, tapAt } from './battle-player-fixtures.mjs'
import { setupUser, touchGestures } from './mobile-user-fixtures.mjs'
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

it('waits for separated pinch points and sends each fresh tap to the open screen', async () => {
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

  const fingers = touchGestures(setupUser(), scene)

  const initialWidth = drawAt(500)[3]

  await fingers.press(200, 224)
  await fingers.press(200, 224, 'TouchB')
  await fingers.move(220, 224, 'TouchB')

  expect(drawAt(520)[3]).toBe(initialWidth)

  await fingers.move(240, 224, 'TouchB')

  const pinchedWidth = drawAt(540)[3]

  expect(pinchedWidth).toBeLessThan(initialWidth)

  await fingers.release(240, 224, 'TouchB')
  await fingers.move(230, 224)
  await fingers.release(230, 224)

  expect(drawAt(560)[3]).toBe(pinchedWidth)
  expect(pointer).not.toHaveBeenCalled()
  expect(pan).not.toHaveBeenCalled()

  await tapAt(scene, 200, 224)

  expect(pointer).toHaveBeenCalledExactlyOnceWith(
    expect.any(Number),
    expect.any(Number),
    4,
  )

  sendState({ mode: 'dialog', dialogKind: 'other' }, environment)
  drawAt(1200)
  await tapAt(scene, 200, 224)

  expect(pointer).toHaveBeenLastCalledWith(
    expect.any(Number),
    expect.any(Number),
    1,
  )
})

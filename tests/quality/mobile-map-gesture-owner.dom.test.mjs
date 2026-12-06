import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  installMobileEnv,
  sampleMapState,
  sendState,
  setElementSize,
} from './mobile-fixtures.mjs'

let environment
let scene

beforeAll(async () => {
  vi.useFakeTimers()
  environment = installMobileEnv({ language: 'en' })
  await import('../../web/mobile.mjs')
  const root = document.querySelector('#mobile-app')
  scene = root.querySelector('#mobile-scene')
  setElementSize(root, 390, 844)
  setElementSize(scene, 390, 620, 48, 0)
  scene.setPointerCapture = vi.fn()
})

afterAll(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  installScreenComponents().dispose()
  environment.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

function sendPointer(type, pointerId) {
  const event = new MouseEvent(type, {
    bubbles: true,
    clientX: 200,
    clientY: 224,
  })
  Object.defineProperty(event, 'pointerId', { value: pointerId })
  scene.dispatchEvent(event)
}

it.each(['pointerup', 'pointercancel'])(
  'ignores a %s from a finger that started outside the scene',
  (unrelated) => {
    sendState({ mode: 'menu' }, environment)
    sendState({ ...sampleMapState, hasPath: false }, environment)
    environment.runFrame(500)
    const pointer = environment.runtime._vcmiMobilePointer
    const command = environment.runtime._vcmiMobileCommand
    pointer.mockClear()
    command.mockClear()

    sendPointer('pointerdown', 21)
    sendPointer(unrelated, 42)
    expect(pointer).not.toHaveBeenCalled()
    expect(command).not.toHaveBeenCalled()

    sendPointer('pointerup', 21)
    expect(pointer).toHaveBeenCalledExactlyOnceWith(
      expect.any(Number),
      expect.any(Number),
      4,
    )
    expect(command).not.toHaveBeenCalled()
  },
)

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

function sendPointer(type, pointerId, clientX = 200) {
  const event = new MouseEvent(type, {
    bubbles: true,
    clientX,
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

it.each(['pointermove', 'pointerup'])(
  'discards a contact when the viewport changes before %s',
  (nextEvent) => {
    sendState({ mode: 'menu' }, environment)
    setElementSize(scene, 390, 620, 48, 0)
    sendState({ ...sampleMapState, hasPath: false }, environment)
    environment.runFrame(500)
    const pointer = environment.runtime._vcmiMobilePointer
    const pan = environment.runtime._vcmiMobilePan
    pointer.mockClear()
    pan.mockClear()

    sendPointer('pointerdown', 21)
    setElementSize(scene, 380, 600, 60, 0)
    sendPointer(nextEvent, 21)
    environment.runFrame(520)
    sendPointer('pointerup', 21)
    expect(pointer).not.toHaveBeenCalled()
    expect(pan).not.toHaveBeenCalled()

    sendPointer('pointerdown', 42)
    sendPointer('pointerup', 42)
    expect(pointer).toHaveBeenCalledExactlyOnceWith(
      expect.any(Number),
      expect.any(Number),
      4,
    )
  },
)

it('does not turn a remaining pinch contact into a map drag or click', () => {
  sendState({ mode: 'menu' }, environment)
  setElementSize(scene, 390, 620, 48, 0)
  sendState({ ...sampleMapState, hasPath: false }, environment)
  environment.runFrame(500)
  const pointer = environment.runtime._vcmiMobilePointer
  const pan = environment.runtime._vcmiMobilePan
  pointer.mockClear()
  pan.mockClear()

  sendPointer('pointerdown', 21, 100)
  sendPointer('pointerdown', 42, 220)
  sendPointer('pointermove', 42, 260)
  sendPointer('pointerup', 42, 260)
  sendPointer('pointermove', 21, 160)
  sendPointer('pointerup', 21, 160)
  environment.runFrame(520)
  expect(pan).not.toHaveBeenCalled()
  expect(pointer).not.toHaveBeenCalled()

  sendPointer('pointerdown', 75)
  sendPointer('pointerup', 75)
  expect(pointer).toHaveBeenCalledExactlyOnceWith(
    expect.any(Number),
    expect.any(Number),
    4,
  )
})

it('leaves a pinch in progress when a third finger taps the map', () => {
  sendState({ mode: 'menu' }, environment)
  setElementSize(scene, 390, 620, 48, 0)
  sendState({ ...sampleMapState, hasPath: false }, environment)
  environment.runFrame(500)
  const pointer = environment.runtime._vcmiMobilePointer
  const pan = environment.runtime._vcmiMobilePan
  pointer.mockClear()
  pan.mockClear()

  sendPointer('pointerdown', 21, 100)
  sendPointer('pointerdown', 42, 220)
  sendPointer('pointerdown', 63, 180)
  sendPointer('pointerup', 63, 180)
  expect(pointer).not.toHaveBeenCalled()

  sendPointer('pointermove', 42, 250)
  sendPointer('pointermove', 42, 280)
  sendPointer('pointerup', 21, 100)
  sendPointer('pointerup', 42, 280)
  environment.runFrame(520)
  expect(pan).not.toHaveBeenCalled()
  expect(pointer).not.toHaveBeenCalled()

  sendPointer('pointerdown', 75)
  sendPointer('pointerup', 75)
  expect(pointer).toHaveBeenCalledExactlyOnceWith(
    expect.any(Number),
    expect.any(Number),
    4,
  )
})

it('does not turn a cancelled two-finger gesture into a map drag', () => {
  sendState({ mode: 'menu' }, environment)
  setElementSize(scene, 390, 620, 48, 0)
  sendState({ ...sampleMapState, hasPath: false }, environment)
  environment.runFrame(500)
  const pointer = environment.runtime._vcmiMobilePointer
  const pan = environment.runtime._vcmiMobilePan
  pointer.mockClear()
  pan.mockClear()

  sendPointer('pointerdown', 21, 100)
  sendPointer('pointerdown', 42, 220)
  sendPointer('pointercancel', 21, 100)
  sendPointer('pointermove', 42, 275)
  sendPointer('pointerup', 42, 275)
  environment.runFrame(520)
  expect(pan).not.toHaveBeenCalled()
  expect(pointer).not.toHaveBeenCalled()

  sendPointer('pointerdown', 75)
  sendPointer('pointerup', 75)
  expect(pointer).toHaveBeenCalledExactlyOnceWith(
    expect.any(Number),
    expect.any(Number),
    4,
  )
})

it('cancels the map contact when the canvas collapses before release', () => {
  sendState({ mode: 'menu' }, environment)
  setElementSize(scene, 390, 620, 48, 0)
  const baseRect = scene.getBoundingClientRect
  let renderedHeight = 0.75
  scene.getBoundingClientRect = () => ({
    ...baseRect(),
    top: 223.75,
    height: renderedHeight,
    bottom: 223.75 + renderedHeight,
  })
  try {
    sendState({ ...sampleMapState, hasPath: false }, environment)
    environment.runFrame(500)
    const pointer = environment.runtime._vcmiMobilePointer
    const pan = environment.runtime._vcmiMobilePan
    pointer.mockClear()
    pan.mockClear()
    scene.setPointerCapture.mockClear()

    renderedHeight = 0
    sendPointer('pointerdown', 10)
    expect(scene.setPointerCapture).not.toHaveBeenCalled()
    renderedHeight = 0.75
    sendPointer('pointerdown', 21)
    expect(scene.setPointerCapture).toHaveBeenCalledExactlyOnceWith(21)
    renderedHeight = 0
    sendPointer('pointermove', 21)
    renderedHeight = 0.75
    sendPointer('pointerup', 21)

    environment.runFrame(515)
    sendPointer('pointerdown', 33)
    renderedHeight = 0
    sendPointer('pointerup', 33)

    expect(pointer).not.toHaveBeenCalled()
    expect(pan).not.toHaveBeenCalled()
  } finally {
    scene.getBoundingClientRect = baseRect
  }
  environment.runFrame(520)
  sendPointer('pointerdown', 42)
  sendPointer('pointerup', 42)
  expect(
    environment.runtime._vcmiMobilePointer,
  ).toHaveBeenCalledExactlyOnceWith(expect.any(Number), expect.any(Number), 4)
})

it('opens the native map context action from the overview without panning', () => {
  const overview = document.querySelector('#mobile-overview')
  const pointer = environment.runtime._vcmiMobilePointer
  const mapOverview = { rect: { x: 610, y: 26, w: 144, h: 144 } }
  const openContext = () => {
    const event = new MouseEvent('contextmenu', {
      button: 2,
      bubbles: true,
      cancelable: true,
    })
    overview.dispatchEvent(event)
    return event.defaultPrevented
  }
  pointer.mockClear()
  sendState({ mode: 'map', turn: true, mapOverview }, environment)
  overview.dispatchEvent(new MouseEvent('pointerdown', { button: 2 }))
  expect(pointer).not.toHaveBeenCalled()
  expect(openContext()).toBe(true)
  expect(pointer).toHaveBeenCalledExactlyOnceWith(682, 98, 2)

  sendState({ mode: 'map', turn: false, mapOverview }, environment)
  expect(openContext()).toBe(false)
  sendState({ mode: 'map', turn: true }, environment)
  expect(openContext()).toBe(false)
  sendState({ mode: 'dialog', dialogKind: 'other' }, environment)
  expect(openContext()).toBe(false)
  expect(pointer).toHaveBeenCalledTimes(1)
})

it('forgets a contact when a menu removes the scene under the finger', () => {
  sendState({ mode: 'menu' }, environment)
  setElementSize(scene, 390, 620, 48, 0)
  sendState({ ...sampleMapState, hasPath: false }, environment)
  environment.runFrame(500)
  sendPointer('pointerdown', 21)
  sendState({ mode: 'menu' }, environment)

  sendState({ ...sampleMapState, hasPath: false }, environment)
  environment.runFrame(520)
  const pointer = environment.runtime._vcmiMobilePointer
  pointer.mockClear()
  sendPointer('pointerdown', 42)
  sendPointer('pointerup', 42)
  expect(pointer).toHaveBeenCalledExactlyOnceWith(
    expect.any(Number),
    expect.any(Number),
    4,
  )
})

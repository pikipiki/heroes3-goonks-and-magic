import { screen } from 'storybook/test'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { mobileScene, mobileShell } from './battle-player-fixtures.mjs'
import { setupPlayer } from './panel-player-fixtures.mjs'
import { playerHand } from './touch-player-fixtures.mjs'
import {
  installMobileEnv,
  sampleMapState,
  sendState,
  setElementSize,
} from './mobile-fixtures.mjs'

let environment
let scene
let finger

beforeAll(async () => {
  vi.useFakeTimers()
  environment = installMobileEnv({ language: 'en' })
  await import('../../web/mobile.mjs')
  const root = mobileShell()
  scene = mobileScene()
  setElementSize(root, 390, 844)
  setElementSize(scene, 390, 620, 48, 0)
  scene.setPointerCapture = vi.fn()
  finger = playerHand(scene)
})

afterAll(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  installScreenComponents().dispose()
  environment.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

const height = 224

function tapMap() {
  finger('C').press(200, height)
  finger('C').release(200, height)
}

it.each(['release', 'cancel'])(
  'ignores a %s from a finger that started outside the scene',
  (unrelated) => {
    sendState({ mode: 'menu' }, environment)
    sendState({ ...sampleMapState, hasPath: false }, environment)
    environment.runFrame(500)
    const pointer = environment.runtime._vcmiMobilePointer
    const command = environment.runtime._vcmiMobileCommand
    pointer.mockClear()
    command.mockClear()

    finger('A').press(200, height)
    finger('B').press(200, height, document.body)
    finger('B')[unrelated](200, height)
    expect(pointer).not.toHaveBeenCalled()
    expect(command).not.toHaveBeenCalled()

    finger('A').release(200, height)
    expect(pointer).toHaveBeenCalledExactlyOnceWith(
      expect.any(Number),
      expect.any(Number),
      4,
    )
    expect(command).not.toHaveBeenCalled()
  },
)

it.each(['move', 'release'])(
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

    const contact = finger('A')
    contact.press(200, height)
    setElementSize(scene, 380, 600, 60, 0)
    contact[nextEvent](200, height)
    environment.runFrame(520)
    if (nextEvent === 'move') contact.release(200, height)
    expect(pointer).not.toHaveBeenCalled()
    expect(pan).not.toHaveBeenCalled()

    tapMap()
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

  finger('A').press(100, height)
  finger('B').press(220, height)
  finger('B').move(260, height)
  finger('B').release(260, height)
  finger('A').move(160, height)
  finger('A').release(160, height)
  environment.runFrame(520)
  expect(pan).not.toHaveBeenCalled()
  expect(pointer).not.toHaveBeenCalled()

  tapMap()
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

  finger('A').press(100, height)
  finger('B').press(220, height)
  finger('C').press(180, height)
  finger('C').release(180, height)
  expect(pointer).not.toHaveBeenCalled()

  finger('B').move(250, height)
  finger('B').move(280, height)
  finger('A').release(100, height)
  finger('B').release(280, height)
  environment.runFrame(520)
  expect(pan).not.toHaveBeenCalled()
  expect(pointer).not.toHaveBeenCalled()

  tapMap()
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

  finger('A').press(100, height)
  finger('B').press(220, height)
  finger('A').cancel(100, height)
  finger('B').move(275, height)
  finger('B').release(275, height)
  environment.runFrame(520)
  expect(pan).not.toHaveBeenCalled()
  expect(pointer).not.toHaveBeenCalled()

  tapMap()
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
    finger('A').press(200, height)
    expect(scene.setPointerCapture).not.toHaveBeenCalled()
    finger('A').release(200, height)
    renderedHeight = 0.75
    finger('A').press(200, height)
    expect(scene.setPointerCapture).toHaveBeenCalledExactlyOnceWith(
      finger('A').contact(),
    )
    renderedHeight = 0
    finger('A').move(200, height)
    renderedHeight = 0.75
    finger('A').release(200, height)

    environment.runFrame(515)
    finger('B').press(200, height)
    renderedHeight = 0
    finger('B').release(200, height)

    expect(pointer).not.toHaveBeenCalled()
    expect(pan).not.toHaveBeenCalled()
  } finally {
    scene.getBoundingClientRect = baseRect
  }
  environment.runFrame(520)
  tapMap()
  expect(
    environment.runtime._vcmiMobilePointer,
  ).toHaveBeenCalledExactlyOnceWith(expect.any(Number), expect.any(Number), 4)
})

it('opens the native map context action from the overview without panning', async () => {
  const pointer = environment.runtime._vcmiMobilePointer
  const mapOverview = { rect: { x: 610, y: 26, w: 144, h: 144 } }
  const overviewName = /^(?:Vue d’ensemble|Map overview|Town overview)/u
  const browserMenu = vi.fn((event) => event.defaultPrevented)
  window.addEventListener('contextmenu', browserMenu)
  const openContext = async () => {
    const overview = screen.getByLabelText(overviewName)
    await setupPlayer().pointer({ keys: '[MouseRight]', target: overview })
    return browserMenu.mock.results.at(-1).value
  }
  try {
    pointer.mockClear()
    sendState({ mode: 'map', turn: true, mapOverview }, environment)
    expect(await openContext()).toBe(true)
    expect(pointer).toHaveBeenCalledExactlyOnceWith(682, 98, 2)

    sendState({ mode: 'map', turn: false, mapOverview }, environment)
    expect(await openContext()).toBe(false)
    sendState({ mode: 'map', turn: true })
    expect(await openContext()).toBe(false)
    sendState({ mode: 'town', townId: 1 }, environment)
    expect(await openContext()).toBe(false)
    expect(browserMenu).toHaveBeenCalledTimes(4)
    for (const screenState of [
      { mode: 'map', turn: true },
      { mode: 'dialog', dialogKind: 'other' },
    ]) {
      sendState(screenState, environment)
      expect(screen.queryByLabelText(overviewName)).toBeNull()
    }
    expect(pointer).toHaveBeenCalledTimes(1)
  } finally {
    window.removeEventListener('contextmenu', browserMenu)
  }
})

import { required } from '../../src/browser/required-value.mts'
import { screen } from 'storybook/test'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { mobileScene, mobileShell } from './battle-player-fixtures.mjs'
import { setupUser, touchGestures } from './mobile-user-fixtures.mts'
import {
  installMobileEnv,
  sampleMapState,
  sendState,
  setElementSize,
} from './mobile-fixtures.mts'

interface MobileSceneDouble extends HTMLCanvasElement {
  setPointerCapture: ((pointerId: number) => void) & {
    mockClear?: () => void
  }
}

let environment: ReturnType<typeof installMobileEnv>
let scene: MobileSceneDouble
let fingers: ReturnType<typeof touchGestures>
let user: ReturnType<typeof setupUser>

beforeAll(async () => {
  vi.useFakeTimers()
  environment = installMobileEnv({ language: 'en' })
  await import('../../web/mobile.mjs')

  const root = mobileShell()

  scene = mobileScene()
  setElementSize(root, 390, 844)
  setElementSize(scene, 390, 620, 48, 0)
  scene.setPointerCapture = vi.fn<(pointerId: number) => void>()
  user = setupUser()
  fingers = touchGestures(user, scene)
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

async function tapMap(): Promise<void> {
  await fingers.press(200, height, 'TouchC')
  await fingers.release(200, height, 'TouchC')
}

it.each<'release' | 'cancel'>(['release', 'cancel'])(
  'ignores a %s from a finger that started outside the scene',
  async (unrelated) => {
    sendState({ mode: 'menu' }, environment)
    sendState({ ...sampleMapState, hasPath: false }, environment)
    environment.runFrame(500)

    const pointer = environment.runtime._vcmiMobilePointer
    const command = environment.runtime._vcmiMobileCommand

    pointer.mockClear()
    command.mockClear()

    await fingers.press(200, height)

    const stranger = touchGestures(user, document.body)

    await stranger.press(200, height, 'TouchB')

    if (unrelated === 'cancel') fingers.cancel('TouchB')
    else await fingers.release(200, height, 'TouchB')

    expect(pointer).not.toHaveBeenCalled()
    expect(command).not.toHaveBeenCalled()

    await fingers.release(200, height)

    expect(pointer).toHaveBeenCalledExactlyOnceWith(
      expect.any(Number),
      expect.any(Number),
      4,
    )

    if (unrelated === 'cancel') await fingers.release(200, height, 'TouchB')

    expect(pointer).toHaveBeenCalledOnce()
    expect(command).not.toHaveBeenCalled()
  },
)

it.each<'move' | 'release'>(['move', 'release'])(
  'discards a contact when the viewport changes before %s',
  async (nextEvent) => {
    sendState({ mode: 'menu' }, environment)
    setElementSize(scene, 390, 620, 48, 0)
    sendState({ ...sampleMapState, hasPath: false }, environment)
    environment.runFrame(500)

    const pointer = environment.runtime._vcmiMobilePointer
    const pan = environment.runtime._vcmiMobilePan

    pointer.mockClear()
    pan.mockClear()

    await fingers.press(200, height)
    setElementSize(scene, 380, 600, 60, 0)
    await fingers[nextEvent](201, height)
    environment.runFrame(520)

    if (nextEvent === 'move') await fingers.release(200, height)

    expect(pointer).not.toHaveBeenCalled()
    expect(pan).not.toHaveBeenCalled()

    await tapMap()

    expect(pointer).toHaveBeenCalledExactlyOnceWith(
      expect.any(Number),
      expect.any(Number),
      4,
    )
  },
)

it('does not turn a remaining pinch contact into a map drag or click', async () => {
  sendState({ mode: 'menu' }, environment)
  setElementSize(scene, 390, 620, 48, 0)
  sendState({ ...sampleMapState, hasPath: false }, environment)
  environment.runFrame(500)

  const pointer = environment.runtime._vcmiMobilePointer
  const pan = environment.runtime._vcmiMobilePan

  pointer.mockClear()
  pan.mockClear()

  await fingers.press(100, height)
  await fingers.press(220, height, 'TouchB')
  await fingers.move(260, height, 'TouchB')
  await fingers.release(260, height, 'TouchB')
  await fingers.move(160, height)
  await fingers.release(160, height)
  environment.runFrame(520)

  expect(pan).not.toHaveBeenCalled()
  expect(pointer).not.toHaveBeenCalled()

  await tapMap()

  expect(pointer).toHaveBeenCalledExactlyOnceWith(
    expect.any(Number),
    expect.any(Number),
    4,
  )
})

it('leaves a pinch in progress when a third finger taps the map', async () => {
  sendState({ mode: 'menu' }, environment)
  setElementSize(scene, 390, 620, 48, 0)
  sendState({ ...sampleMapState, hasPath: false }, environment)
  environment.runFrame(500)

  const pointer = environment.runtime._vcmiMobilePointer
  const pan = environment.runtime._vcmiMobilePan

  pointer.mockClear()
  pan.mockClear()

  await fingers.press(100, height)
  await fingers.press(220, height, 'TouchB')
  await fingers.press(180, height, 'TouchC')
  await fingers.release(180, height, 'TouchC')

  expect(pointer).not.toHaveBeenCalled()

  await fingers.move(250, height, 'TouchB')
  await fingers.move(280, height, 'TouchB')
  await fingers.release(100, height)
  await fingers.release(280, height, 'TouchB')
  environment.runFrame(520)

  expect(pan).not.toHaveBeenCalled()
  expect(pointer).not.toHaveBeenCalled()

  await tapMap()

  expect(pointer).toHaveBeenCalledExactlyOnceWith(
    expect.any(Number),
    expect.any(Number),
    4,
  )
})

it('does not turn a cancelled two-finger gesture into a map drag', async () => {
  sendState({ mode: 'menu' }, environment)
  setElementSize(scene, 390, 620, 48, 0)
  sendState({ ...sampleMapState, hasPath: false }, environment)
  environment.runFrame(500)

  const pointer = environment.runtime._vcmiMobilePointer
  const pan = environment.runtime._vcmiMobilePan

  pointer.mockClear()
  pan.mockClear()

  await fingers.press(100, height)
  await fingers.press(220, height, 'TouchB')
  fingers.cancel()
  await fingers.move(275, height, 'TouchB')
  await fingers.release(275, height, 'TouchB')
  await fingers.release(100, height)
  environment.runFrame(520)

  expect(pan).not.toHaveBeenCalled()
  expect(pointer).not.toHaveBeenCalled()

  await tapMap()

  expect(pointer).toHaveBeenCalledExactlyOnceWith(
    expect.any(Number),
    expect.any(Number),
    4,
  )
})

it('cancels the map contact when the canvas collapses before release', async () => {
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

    if (scene.setPointerCapture.mockClear === undefined) {
      throw new Error('Missing pointer capture mock clear')
    }

    scene.setPointerCapture.mockClear()

    renderedHeight = 0
    await fingers.press(200, height)

    expect(scene.setPointerCapture).not.toHaveBeenCalled()

    await fingers.release(200, height)
    renderedHeight = 0.75

    const contact = await fingers.press(200, height)

    expect(scene.setPointerCapture).toHaveBeenCalledExactlyOnceWith(contact)

    renderedHeight = 0
    await fingers.move(201, height)
    renderedHeight = 0.75
    await fingers.release(200, height)

    environment.runFrame(515)
    await fingers.press(200, height, 'TouchB')
    renderedHeight = 0
    await fingers.release(200, height, 'TouchB')

    expect(pointer).not.toHaveBeenCalled()
    expect(pan).not.toHaveBeenCalled()
  } finally {
    scene.getBoundingClientRect = baseRect
  }

  environment.runFrame(520)
  await tapMap()

  expect(
    environment.runtime._vcmiMobilePointer,
  ).toHaveBeenCalledExactlyOnceWith(expect.any(Number), expect.any(Number), 4)
})

it('opens the native map context action from the overview without panning', async () => {
  const pointer = environment.runtime._vcmiMobilePointer
  const mapOverview = { rect: { x: 610, y: 26, w: 144, h: 144 } }
  const overviewName = /^(?:Vue d’ensemble|Map overview|Town overview)/u
  const browserMenu = vi.fn<(event: Event) => boolean>(
    (event) => event.defaultPrevented,
  )

  window.addEventListener('contextmenu', browserMenu)

  const openContext = async (): Promise<boolean> => {
    const overview = screen.getByLabelText(overviewName)

    await setupUser().pointer({ keys: '[MouseRight]', target: overview })

    const acceptedMenu: unknown = required(
      browserMenu.mock.results.at(-1),
      'browser menu result',
    ).value

    if (typeof acceptedMenu !== 'boolean') {
      throw new Error('Expected the browser menu decision')
    }

    return acceptedMenu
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

it('forgets a contact when a menu removes the scene under the finger', async () => {
  sendState({ mode: 'menu' }, environment)
  setElementSize(scene, 390, 620, 48, 0)
  sendState({ ...sampleMapState, hasPath: false }, environment)
  environment.runFrame(500)
  await fingers.press(200, height)
  sendState({ mode: 'menu' }, environment)

  sendState({ ...sampleMapState, hasPath: false }, environment)
  environment.runFrame(520)

  const pointer = environment.runtime._vcmiMobilePointer

  pointer.mockClear()
  await tapMap()

  expect(pointer).toHaveBeenCalledExactlyOnceWith(
    expect.any(Number),
    expect.any(Number),
    4,
  )
})

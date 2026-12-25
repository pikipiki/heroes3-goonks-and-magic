import { screen, within } from 'storybook/test'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { setMapTwoClicks } from '../../web/map-click-preferences.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  installMobileEnv,
  sampleMapState,
  sendState,
  setElementSize,
  setOverviewSize,
} from './mobile-fixtures.mjs'
import { signalWindow } from './browser-signal-fixtures.mjs'
import { setupUser, touchGestures } from './mobile-user-fixtures.mjs'

let env
let root
let scene
let finger
const browserViewport = Object.assign(new EventTarget(), {
  width: 390,
  height: 844,
  offsetLeft: 0,
  offsetTop: 0,
  scale: 1,
})

const navigation = () =>
  within(root).getByRole('navigation', { name: 'Actions du jeu' })

const resizeScreen = (width, height) => {
  setElementSize(root, width, height)
  Object.assign(browserViewport, { width, height })
  signalWindow('resize', browserViewport)
}

beforeAll(async () => {
  vi.useFakeTimers()
  env = installMobileEnv({ language: 'fr' })
  vi.stubGlobal('visualViewport', browserViewport)
  await import('../../web/mobile.mjs')
  root = screen.getByRole('region', { name: 'Heroes Goonk tactile' })
  scene = within(root).getByLabelText('Scène de jeu tactile')
  finger = touchGestures(setupUser(), scene)
  scene.setPointerCapture = vi.fn()
  setElementSize(root, 390, 844)
  setElementSize(within(root).getByRole('banner'), 390, 48)
  setElementSize(navigation(), 390, 56, 788, 0)
  setElementSize(scene, 390, 620, 48, 0)
  setOverviewSize(240, 240, 48, 0)
  vi.advanceTimersByTime(500)
})

afterAll(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  installScreenComponents().dispose()
  env.restore()
  document.body.innerHTML = ''
})

async function tapMap(clientX = 120, clientY = 180, holdTime = 0) {
  await finger.press(clientX, clientY)

  if (holdTime) vi.advanceTimersByTime(holdTime)

  await finger.release(clientX, clientY)
}

it.each([
  ['the same hero on the same turn', {}, 0, true],
  ['a different hero', { heroId: 7 }, 0, false],
  ['the opponent’s turn', { turn: false }, 0, false],
  ['leaving the map before confirmation', { mode: 'town' }, 0, false],
  ['an expired request', {}, 1501, false],
])(
  'uses a delayed map path only for %s',
  async (reason, state, delay, moves) => {
    setMapTwoClicks(false)

    const initial = { ...sampleMapState, hasPath: false }

    sendState(initial, env)

    const command = env.runtime._vcmiMobileCommand
    const pointer = env.runtime._vcmiMobilePointer

    command.mockClear()
    pointer.mockClear()

    await tapMap()

    expect(pointer).toHaveBeenLastCalledWith(
      expect.any(Number),
      expect.any(Number),
      4,
    )
    expect(command).not.toHaveBeenCalled()

    vi.advanceTimersByTime(delay)
    sendState({ ...initial, ...state, hasPath: true }, env)

    if (moves) {
      expect(command).toHaveBeenCalledExactlyOnceWith(2, 0, 0, 0, 0, 0)
    } else {
      expect(command).not.toHaveBeenCalled()

      sendState({ ...initial, hasPath: true }, env)

      expect(command).not.toHaveBeenCalled()
    }
  },
)

it('drops an unconfirmed map move when the player switches to double-click mode', async () => {
  setMapTwoClicks(false)

  const initial = { ...sampleMapState, hasPath: false }

  sendState(initial, env)

  const command = env.runtime._vcmiMobileCommand
  const pointer = env.runtime._vcmiMobilePointer

  command.mockClear()
  pointer.mockClear()

  await tapMap()

  expect(pointer.mock.calls.map((call) => call[2])).toEqual([4])

  setMapTwoClicks(true)
  sendState({ ...initial, hasPath: true }, env)

  expect(command).not.toHaveBeenCalled()

  await tapMap()

  expect(command).not.toHaveBeenCalled()
  expect(pointer.mock.calls.map((call) => call[2])).toEqual([4, 4])

  await tapMap()

  expect(command).toHaveBeenCalledExactlyOnceWith(2, 0, 0, 0, 0, 0)

  setMapTwoClicks(false)
})

it('keeps a second tap on the same tile pending until the native path arrives', async () => {
  setMapTwoClicks(true)

  try {
    const initial = { ...sampleMapState, hasPath: false }

    sendState(initial, env)

    const command = env.runtime._vcmiMobileCommand
    const pointer = env.runtime._vcmiMobilePointer

    command.mockClear()
    pointer.mockClear()

    await tapMap()
    sendState(initial, env)
    await tapMap()
    vi.advanceTimersByTime(500)
    sendState(initial, env)

    expect(pointer.mock.calls.map((call) => call[2])).toEqual([4])
    expect(command).not.toHaveBeenCalled()

    sendState({ ...initial, hasPath: true }, env)
    sendState({ ...initial, hasPath: true }, env)

    expect(command).toHaveBeenCalledExactlyOnceWith(2, 0, 0, 0, 0, 0)
  } finally {
    setMapTwoClicks(false)
  }
})

it('drops an early confirmation after the player selects a different destination', async () => {
  setMapTwoClicks(true)

  try {
    const initial = { ...sampleMapState, hasPath: false }

    sendState(initial, env)

    const command = env.runtime._vcmiMobileCommand
    const pointer = env.runtime._vcmiMobilePointer

    command.mockClear()
    pointer.mockClear()

    await tapMap()
    await tapMap()
    await tapMap(200)
    sendState({ ...initial, hasPath: true }, env)

    expect(pointer.mock.calls.map((call) => call[2])).toEqual([4, 4])
    expect(pointer.mock.calls[0][0]).not.toBe(pointer.mock.calls[1][0])
    expect(command).not.toHaveBeenCalled()
  } finally {
    setMapTwoClicks(false)
  }
})

it('waits for the player’s turn before previewing a destination by touch', async () => {
  setMapTwoClicks(false)
  sendState({ ...sampleMapState, turn: false, hasPath: false }, env)

  const command = env.runtime._vcmiMobileCommand
  const pointer = env.runtime._vcmiMobilePointer

  command.mockClear()
  pointer.mockClear()

  await tapMap()

  expect(command).not.toHaveBeenCalled()
  expect(pointer).not.toHaveBeenCalled()

  sendState({ ...sampleMapState, turn: true, hasPath: false }, env)
  await tapMap()

  expect(pointer.mock.calls.map((call) => call[2])).toEqual([4])
})

it('drops a center-button release when the active hero changes mid-gesture', async () => {
  sendState(sampleMapState, env)

  const command = env.runtime._vcmiMobileCommand

  const heroButton = () =>
    within(root).getByRole('button', { name: 'Recentrer sur le héros' })

  const centerHero = heroButton()

  setElementSize(centerHero, 80, 48, 48, 10)

  const touch = touchGestures(setupUser(), centerHero)

  command.mockClear()

  await touch.press(36, 72)
  sendState({ ...sampleMapState, heroId: 7 }, env)

  expect(heroButton()).toBe(centerHero)

  await touch.release(36, 72)

  expect(command).not.toHaveBeenCalled()

  await touch.press(36, 72)
  await touch.release(36, 72)

  expect(command).toHaveBeenCalledExactlyOnceWith(6, 0, 0, 0, 0, 0)
})

it('recomposes map controls when only the visual viewport reports rotation', async () => {
  sendState(sampleMapState, env)

  const nav = navigation()

  const moveButton = () =>
    within(nav).getByRole('button', { name: /Marcher$/u })

  const command = env.runtime._vcmiMobileCommand

  command.mockClear()

  expect(nav.dataset.uiLayout).toBe('regular')

  try {
    resizeScreen(844, 390)

    expect(nav.dataset.uiLayout).toBe('compact')

    const move = moveButton()

    expect(move.disabled).toBe(false)

    resizeScreen(844, 360)

    expect(nav.dataset.uiLayout).toBe('compact')
    expect(moveButton()).toBe(move)
  } finally {
    resizeScreen(390, 844)
  }

  expect(nav.dataset.uiLayout).toBe('regular')
  expect(command).not.toHaveBeenCalled()
})

it('releases a captured map gesture if the canvas moves before the next pointer movement', async () => {
  const state = { ...sampleMapState, hasPath: false }

  sendState(state, env)

  const capture = vi.fn()
  const release = vi.fn()

  scene.setPointerCapture = capture
  scene.hasPointerCapture = () => true
  scene.releasePointerCapture = release

  const { _vcmiMobilePan: pan, _vcmiMobilePointer: pointer } = env.runtime

  pan.mockClear()
  pointer.mockClear()
  await finger.move(120, 180)

  expect(capture).not.toHaveBeenCalled()

  await finger.press(120, 180)

  expect(capture).toHaveBeenCalledOnce()

  const [[pointerId]] = capture.mock.calls

  setElementSize(scene, 390, 620, 72, 0)
  await finger.move(150, 210)

  expect(release).toHaveBeenCalledExactlyOnceWith(pointerId)

  await finger.release(150, 210)

  expect(pan).not.toHaveBeenCalled()
  expect(pointer).not.toHaveBeenCalled()

  setElementSize(scene, 390, 620, 48, 0)
  sendState(state, env)
  await tapMap()

  expect(pointer.mock.calls.map((call) => call[2])).toEqual([4])
})

it('opens and closes native map inspection without sending a move order', async () => {
  setMapTwoClicks(false)
  sendState({ ...sampleMapState, hasPath: false }, env)

  const command = env.runtime._vcmiMobileCommand
  const pointer = env.runtime._vcmiMobilePointer

  command.mockClear()
  pointer.mockClear()

  await tapMap(120, 180, 551)

  expect(pointer.mock.calls.map((call) => call[2])).toEqual([2])

  vi.advanceTimersByTime(1699)

  expect(pointer).toHaveBeenCalledTimes(1)

  vi.advanceTimersByTime(250)

  expect(pointer.mock.calls.map((call) => call[2])).toEqual([2, 3])
  expect(pointer.mock.calls[0].slice(0, 2)).toEqual(
    pointer.mock.calls[1].slice(0, 2),
  )
  expect(command).not.toHaveBeenCalled()
})

it('leaves a newer inspection open when the held one ends', async () => {
  const mapOverview = {
    rect: { x: 600, y: 20, w: 180, h: 180 },
    view: { x: 0, y: 0, w: 600, h: 560 },
  }

  sendState({ ...sampleMapState, hasPath: false, mapOverview }, env)

  const pointer = env.runtime._vcmiMobilePointer

  pointer.mockClear()
  await tapMap(120, 180, 551)

  const overview = within(root).getByRole('group', { name: /Vue d’ensemble/u })

  await setupUser().pointer({ keys: '[MouseRight]', target: overview })
  vi.advanceTimersByTime(2000)

  expect(pointer.mock.calls.map((call) => call[2])).toEqual([2, 3, 2])

  sendState({ ...sampleMapState, hasPath: false }, env)
})

it.each([120, 200])(
  'confirms a preview only on the same tile at x=%i',
  async (targetX) => {
    setMapTwoClicks(true)

    const command = env.runtime._vcmiMobileCommand
    const pointer = env.runtime._vcmiMobilePointer
    const initial = { ...sampleMapState, hasPath: false }

    sendState(initial, env)
    command.mockClear()
    pointer.mockClear()
    await tapMap()
    sendState({ ...initial, hasPath: true }, env)

    expect(command).not.toHaveBeenCalled()

    await tapMap(targetX)

    if (targetX === 120) {
      expect(command).toHaveBeenCalledExactlyOnceWith(2, 0, 0, 0, 0, 0)
    } else {
      expect(command).not.toHaveBeenCalled()
      expect(pointer.mock.calls.map((call) => call[2])).toEqual([4, 4])
      expect(pointer.mock.calls[0][0]).not.toBe(pointer.mock.calls[1][0])
    }

    setMapTwoClicks(false)
  },
)

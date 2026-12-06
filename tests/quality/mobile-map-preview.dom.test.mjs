import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { setMapTwoClicks } from '../../web/map-click-preferences.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  installMobileEnv,
  sampleMapState,
  sendState,
  setElementSize,
} from './mobile-fixtures.mjs'

let env
let root
const browserViewport = Object.assign(new EventTarget(), {
  width: 390,
  height: 844,
  offsetLeft: 0,
  offsetTop: 0,
  scale: 1,
})

beforeAll(async () => {
  vi.useFakeTimers()
  env = installMobileEnv({ language: 'fr' })
  vi.stubGlobal('visualViewport', browserViewport)
  await import('../../web/mobile.mjs')
  root = document.querySelector('#mobile-app')
  setElementSize(root, 390, 844)
  setElementSize(root.querySelector('.mobile-top'), 390, 48)
  setElementSize(root.querySelector('.mobile-nav'), 390, 56, 788, 0)
  setElementSize(root.querySelector('#mobile-scene'), 390, 620, 48, 0)
  setElementSize(root.querySelector('#mobile-overview'), 240, 240, 48, 0)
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

function sendMapPointer(type, clientX, clientY) {
  const pointer = new MouseEvent(type, { clientX, clientY, bubbles: true })
  Object.defineProperty(pointer, 'pointerId', { value: 1 })
  root.querySelector('#mobile-scene').dispatchEvent(pointer)
}

function tapMap(clientX = 120, clientY = 180, holdTime = 0) {
  const scene = root.querySelector('#mobile-scene')
  scene.setPointerCapture = vi.fn()
  for (const type of ['pointerdown', 'pointerup']) {
    if (type === 'pointerup' && holdTime) vi.advanceTimersByTime(holdTime)
    sendMapPointer(type, clientX, clientY)
  }
}

it.each([
  ['the same hero on the same turn', {}, 0, true],
  ['a different hero', { heroId: 7 }, 0, false],
  ['the opponent’s turn', { turn: false }, 0, false],
  ['leaving the map before confirmation', { mode: 'town' }, 0, false],
  ['an expired request', {}, 1501, false],
])('uses a delayed map path only for %s', (reason, state, delay, moves) => {
  setMapTwoClicks(false)
  const initial = { ...sampleMapState, hasPath: false }
  sendState(initial, env)
  const command = env.runtime._vcmiMobileCommand
  const pointer = env.runtime._vcmiMobilePointer
  command.mockClear()
  pointer.mockClear()

  tapMap()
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
})

it('drops an unconfirmed map move when the player switches to double-click mode', () => {
  setMapTwoClicks(false)
  const initial = { ...sampleMapState, hasPath: false }
  sendState(initial, env)
  const command = env.runtime._vcmiMobileCommand
  const pointer = env.runtime._vcmiMobilePointer
  command.mockClear()
  pointer.mockClear()

  tapMap()
  expect(pointer.mock.calls.map((call) => call[2])).toEqual([4])
  setMapTwoClicks(true)
  sendState({ ...initial, hasPath: true }, env)
  expect(command).not.toHaveBeenCalled()

  tapMap()
  expect(command).not.toHaveBeenCalled()
  expect(pointer.mock.calls.map((call) => call[2])).toEqual([4, 4])
  tapMap()
  expect(command).toHaveBeenCalledExactlyOnceWith(2, 0, 0, 0, 0, 0)
  setMapTwoClicks(false)
})

it('keeps a second tap on the same tile pending until the native path arrives', () => {
  setMapTwoClicks(true)
  try {
    const initial = { ...sampleMapState, hasPath: false }
    sendState(initial, env)
    const command = env.runtime._vcmiMobileCommand
    const pointer = env.runtime._vcmiMobilePointer
    command.mockClear()
    pointer.mockClear()

    tapMap()
    sendState(initial, env)
    tapMap()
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

it('drops an early confirmation after the player selects a different destination', () => {
  setMapTwoClicks(true)
  try {
    const initial = { ...sampleMapState, hasPath: false }
    sendState(initial, env)
    const command = env.runtime._vcmiMobileCommand
    const pointer = env.runtime._vcmiMobilePointer
    command.mockClear()
    pointer.mockClear()

    tapMap()
    tapMap()
    tapMap(200)
    sendState({ ...initial, hasPath: true }, env)

    expect(pointer.mock.calls.map((call) => call[2])).toEqual([4, 4])
    expect(pointer.mock.calls[0][0]).not.toBe(pointer.mock.calls[1][0])
    expect(command).not.toHaveBeenCalled()
  } finally {
    setMapTwoClicks(false)
  }
})

it('waits for the player’s turn before previewing a destination by touch', () => {
  setMapTwoClicks(false)
  sendState({ ...sampleMapState, turn: false, hasPath: false }, env)
  const command = env.runtime._vcmiMobileCommand
  const pointer = env.runtime._vcmiMobilePointer
  command.mockClear()
  pointer.mockClear()

  tapMap()
  expect(command).not.toHaveBeenCalled()
  expect(pointer).not.toHaveBeenCalled()

  sendState({ ...sampleMapState, turn: true, hasPath: false }, env)
  tapMap()
  expect(pointer.mock.calls.map((call) => call[2])).toEqual([4])
})

it('drops a center-button release when the active hero changes mid-gesture', () => {
  sendState(sampleMapState, env)
  const command = env.runtime._vcmiMobileCommand
  const centerHero = root.querySelector('[data-ui="center"]')
  setElementSize(centerHero, 80, 48, 48, 10)
  const touch = (type) => {
    const pointer = new MouseEvent(type, {
      clientX: 36,
      clientY: 72,
      bubbles: true,
      cancelable: true,
    })
    Object.defineProperty(pointer, 'pointerId', { value: 1 })
    centerHero.dispatchEvent(pointer)
  }
  command.mockClear()

  touch('pointerdown')
  sendState({ ...sampleMapState, heroId: 7 }, env)
  expect(root.querySelector('[data-ui="center"]')).toBe(centerHero)
  touch('pointerup')
  expect(command).not.toHaveBeenCalled()

  touch('pointerdown')
  touch('pointerup')
  expect(command).toHaveBeenCalledExactlyOnceWith(6, 0, 0, 0, 0, 0)
})

it('recomposes map controls when only the visual viewport reports rotation', () => {
  sendState(sampleMapState, env)
  const nav = root.querySelector('.mobile-nav')
  const command = env.runtime._vcmiMobileCommand
  command.mockClear()
  expect(nav.dataset.uiLayout).toBe('regular')

  try {
    setElementSize(root, 844, 390)
    Object.assign(browserViewport, { width: 844, height: 390 })
    browserViewport.dispatchEvent(new Event('resize'))
    expect(nav.dataset.uiLayout).toBe('compact')
    const move = nav.querySelector('[data-ui="move"]')
    expect(move.disabled).toBe(false)

    setElementSize(root, 844, 360)
    Object.assign(browserViewport, { width: 844, height: 360 })
    browserViewport.dispatchEvent(new Event('resize'))
    expect(nav.dataset.uiLayout).toBe('compact')
    expect(nav.querySelector('[data-ui="move"]')).toBe(move)
  } finally {
    setElementSize(root, 390, 844)
    Object.assign(browserViewport, { width: 390, height: 844 })
    browserViewport.dispatchEvent(new Event('resize'))
  }

  expect(nav.dataset.uiLayout).toBe('regular')
  expect(command).not.toHaveBeenCalled()
})

it('releases a captured map gesture if the canvas moves before the next pointer movement', () => {
  const state = { ...sampleMapState, hasPath: false }
  sendState(state, env)
  const scene = root.querySelector('#mobile-scene')
  const capture = vi.fn()
  const release = vi.fn()
  scene.setPointerCapture = capture
  scene.hasPointerCapture = () => true
  scene.releasePointerCapture = release
  const { _vcmiMobilePan: pan, _vcmiMobilePointer: pointer } = env.runtime
  pan.mockClear()
  pointer.mockClear()
  sendMapPointer('pointermove', 120, 180)
  expect(capture).not.toHaveBeenCalled()
  sendMapPointer('pointerdown', 120, 180)
  expect(capture).toHaveBeenCalledExactlyOnceWith(1)

  setElementSize(scene, 390, 620, 72, 0)
  sendMapPointer('pointermove', 150, 210)
  expect(release).toHaveBeenCalledExactlyOnceWith(1)
  sendMapPointer('pointerup', 150, 210)
  expect(pan).not.toHaveBeenCalled()
  expect(pointer).not.toHaveBeenCalled()

  setElementSize(scene, 390, 620, 48, 0)
  sendState(state, env)
  tapMap()
  expect(pointer.mock.calls.map((call) => call[2])).toEqual([4])
})

it('opens and closes native map inspection without sending a move order', () => {
  setMapTwoClicks(false)
  sendState({ ...sampleMapState, hasPath: false }, env)
  const command = env.runtime._vcmiMobileCommand
  const pointer = env.runtime._vcmiMobilePointer
  command.mockClear()
  pointer.mockClear()

  tapMap(120, 180, 551)
  expect(pointer.mock.calls.map((call) => call[2])).toEqual([2])
  vi.advanceTimersByTime(1699)
  expect(pointer).toHaveBeenCalledTimes(1)
  vi.advanceTimersByTime(1)
  expect(pointer.mock.calls.map((call) => call[2])).toEqual([2, 3])
  expect(pointer.mock.calls[0].slice(0, 2)).toEqual(
    pointer.mock.calls[1].slice(0, 2),
  )
  expect(command).not.toHaveBeenCalled()
})

it.each([120, 200])(
  'confirms a preview only on the same tile at x=%i',
  (targetX) => {
    setMapTwoClicks(true)
    const command = env.runtime._vcmiMobileCommand
    const pointer = env.runtime._vcmiMobilePointer
    const initial = { ...sampleMapState, hasPath: false }
    sendState(initial, env)
    command.mockClear()
    pointer.mockClear()
    tapMap()
    sendState({ ...initial, hasPath: true }, env)
    expect(command).not.toHaveBeenCalled()
    tapMap(targetX)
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

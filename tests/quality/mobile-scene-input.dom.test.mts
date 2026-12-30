import { expect, it, vi } from 'vitest'

import { announceState } from '../../src/browser/engine/engine-state.mjs'
import { required } from '../../src/browser/required-value.mjs'
import { announceGameEvent } from './browser-signal-fixtures.mts'

import type { VerticalGeometry } from '../../src/browser/battle-vertical.mjs'

vi.mock('../../web/scene-gestures.mjs', () => ({
  connectSceneGestures: vi.fn(),
}))

const { watchMobileEngine, watchMobileNotice } = await vi.importActual<
  typeof import('../../src/browser/mobile-engine-events.mjs')
>('../../web/mobile-engine-events.mjs')
const { connectMobileSceneInput, projectMobileTouch } = await vi.importActual<
  typeof import('../../src/browser/mobile-scene-input.mjs')
>('../../web/mobile-scene-input.mjs')
const { createMobileSceneActions } = await vi.importActual<
  typeof import('../../src/browser/mobile-scene-actions.mjs')
>('../../web/mobile-scene-actions.mjs')
const { connectSceneGestures } = await vi.importMock<
  typeof import('../../src/browser/scene-gestures.mjs')
>('../../web/scene-gestures.mjs')

const LAYOUT = { x: 10, y: 30, w: 200, h: 150, scale: 2, dx: 4, dy: 8 }
const LOCAL_POINT = { x: 24, y: 28 }
const UNIT_POINT = { x: 72, y: 86 }
const ACTIVE_CAMERA = { mode: 'battle', battleCamera: { active: true } }

function unchangedPoint(point: typeof LOCAL_POINT): typeof LOCAL_POINT {
  return point
}

function mapMode(): string {
  return 'map'
}

it('resolves a painted unit before unprojecting the battlefield', () => {
  const pick = vi.fn<VerticalGeometry['pick']>()
  const unproject = vi
    .fn<VerticalGeometry['unproject']>()
    .mockReturnValue(UNIT_POINT)
  const vertical: VerticalGeometry = {
    scale: 2,
    left: 0,
    top: 0,
    project: unchangedPoint,
    unproject,
    units: [],
    markers: [],
    pick,
  }
  const unit = { stackId: 7, ...UNIT_POINT }

  pick.mockReturnValueOnce(unit)

  const firstPoint = projectMobileTouch(LOCAL_POINT, LAYOUT, vertical)
  const secondPoint = projectMobileTouch(LOCAL_POINT, null, vertical)
  const normalPoint = projectMobileTouch(LOCAL_POINT, LAYOUT)
  const unpaintedPoint = projectMobileTouch(LOCAL_POINT, null)

  expect(firstPoint).toBe(unit)
  expect(secondPoint).toBe(UNIT_POINT)
  expect(unproject).toHaveBeenCalledExactlyOnceWith(LOCAL_POINT)
  expect(normalPoint).toEqual({ x: 20, y: 40 })
  expect(unpaintedPoint).toBeNull()
})

it('refreshes portrait geometry before deciding whether a touch can start', () => {
  const active = vi.fn().mockReturnValueOnce(true).mockReturnValue(false)
  const paintPortrait = vi.fn(() => true)
  const inBattle = vi.fn().mockReturnValueOnce(true).mockReturnValue(false)
  const blocksBattleTouch = vi
    .fn()
    .mockReturnValueOnce(true)
    .mockReturnValue(false)
  const input = {
    scene: document.body,
    verticalActive: active,
    paintPortrait,
    inBattle,
    blocksBattleTouch,
    isPainted: vi.fn(() => true),
    getPaintedGeometry: vi.fn(() => null),
    onPinch: vi.fn(),
    onDrag: vi.fn(),
    onTap: vi.fn(),
    onLost: vi.fn(),
  }

  connectMobileSceneInput(input)

  const argumentsList = required(
    vi.mocked(connectSceneGestures).mock.lastCall,
    'gesture options',
  )
  const [options] = argumentsList

  expect(options.acceptsTouch()).toBe(false)
  expect(options.acceptsTouch()).toBe(true)
  expect(paintPortrait).toHaveBeenCalledTimes(1)
  expect(options.canPinch()).toBe(false)
  expect(options.canPinch()).toBe(true)
  expect(options.canDrag()).toBe(true)
})

it('keeps the previous mode and warms or cancels pending town assets on engine transitions', () => {
  const warmTown = vi.fn()
  const cancelTown = vi.fn()
  const receiveState = vi.fn()
  const stop = watchMobileEngine({
    currentMode: mapMode,
    warmTown,
    cancelTown,
    receiveState,
  })

  try {
    announceState(window, null)
    announceState(window, {})
    announceState(window, { mode: 'town' })
    announceState(window, { mode: 'fort' })
    announceState(window, { mode: 'battle' })
    announceState(window, { mode: 'menu' })
  } finally {
    stop()
  }

  expect(warmTown).toHaveBeenCalledExactlyOnceWith({ mode: 'town' })
  expect(cancelTown.mock.calls).toEqual([[false], [true]])
  expect(receiveState.mock.calls).toEqual([
    [{ mode: 'town' }, 'map'],
    [{ mode: 'fort' }, 'map'],
    [{ mode: 'battle' }, 'map'],
    [{ mode: 'menu' }, 'map'],
  ])
})

it('forwards only text from the native notice channel', () => {
  const notify = vi.fn()
  const stop = watchMobileNotice(notify)

  announceGameEvent('goonk-notice', 43)
  announceGameEvent('goonk-notice', 'Test notice')
  stop()
  announceGameEvent('goonk-notice', 'After unsubscribe')

  expect(notify).toHaveBeenCalledExactlyOnceWith('Test notice')
})

it('keeps a native battle camera in control during a scene drag', () => {
  const focus = vi.fn()
  const exploreBattle = vi.fn()
  const closeBattle = vi.fn(() => true)
  const actions = createMobileSceneActions({
    current: vi.fn(() => ACTIVE_CAMERA),
    getLayout: vi.fn(() => LAYOUT),
    getVertical: vi.fn(() => null),
    getFocus: vi.fn(() => null),
    getSelected: vi.fn(() => null),
    select: vi.fn(),
    focus,
    exploreBattle,
    townWhole: vi.fn(() => false),
    dualBattle: vi.fn(() => false),
    closeBattle,
    panMap: vi.fn(),
    battleTap: vi.fn(),
    building: { pressScene: vi.fn() },
    heroMove: { begin: vi.fn(), forget: vi.fn() },
    pointer: { send: vi.fn(), hold: vi.fn() },
    command: vi.fn(),
  })

  actions.drag(10, 20)

  expect(focus).not.toHaveBeenCalled()
  expect(exploreBattle).not.toHaveBeenCalled()
  expect(closeBattle).not.toHaveBeenCalled()
})

it('does not send a map drag before the scene is painted', () => {
  const panMap = vi.fn()
  const actions = createMobileSceneActions({
    current: vi.fn(() => ({ mode: 'map' })),
    getLayout: vi.fn(() => null),
    getVertical: vi.fn(() => null),
    getFocus: vi.fn(() => null),
    getSelected: vi.fn(() => null),
    select: vi.fn(),
    focus: vi.fn(),
    exploreBattle: vi.fn(),
    townWhole: vi.fn(() => false),
    dualBattle: vi.fn(() => false),
    closeBattle: vi.fn(() => false),
    panMap,
    battleTap: vi.fn(),
    building: { pressScene: vi.fn() },
    heroMove: { begin: vi.fn(), forget: vi.fn() },
    pointer: { send: vi.fn(), hold: vi.fn() },
    command: vi.fn(),
  })

  actions.drag(10, 20)

  expect(panMap).not.toHaveBeenCalled()
})

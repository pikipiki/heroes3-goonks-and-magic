import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { setupUser, touchGestures } from './mobile-user-fixtures.mjs'
import { protectBattleControls } from '../../web/battle-controls.mjs'
import { connectSceneGestures } from '../../web/scene-gestures.mjs'
import { touchGeometry } from '../../web/touch-geometry.mjs'

const stage = {}

beforeEach(() => {
  vi.useFakeTimers()

  const scene = document.createElement('canvas')

  document.body.replaceChildren(scene)

  const box = { left: 0, top: 0, right: 400, bottom: 300 }

  scene.getBoundingClientRect = () => ({ ...box, width: 400, height: 300 })
  Object.defineProperty(scene, 'clientWidth', { value: 400 })
  Object.defineProperty(scene, 'clientHeight', { value: 300 })

  const captured = new Set()

  scene.setPointerCapture = (finger) => captured.add(finger)
  scene.hasPointerCapture = (finger) => captured.has(finger)
  scene.releasePointerCapture = (finger) => captured.delete(finger)

  const allowed = {
    acceptsTouch: true,
    isPainted: true,
    canPinch: true,
    canDrag: true,
  }
  const calls = []

  const record =
    (name) =>
    (...values) =>
      calls.push([name, ...values])

  const painted = { geometry: touchGeometry(scene) }
  const gestures = connectSceneGestures({
    scene,
    getPaintedGeometry: () => painted.geometry,
    acceptsTouch: () => allowed.acceptsTouch,
    isPainted: () => allowed.isPainted,
    canPinch: () => allowed.canPinch,
    canDrag: () => allowed.canDrag,
    onPinch: record('pinch'),
    onDrag: record('drag'),
    onTap: record('tap'),
    onLost: record('lost'),
  })

  Object.assign(stage, {
    scene,
    box,
    captured,
    allowed,
    calls,
    painted,
    gestures,
    touches: touchGestures(setupUser(), scene),
  })
})

afterEach(() => vi.useRealTimers())

const fingersByNumber = ['', 'TouchA', 'TouchB', 'TouchC']

const down = (across, downward, finger = 1) =>
  stage.touches.press(across, downward, fingersByNumber[finger])

const move = (across, downward, finger = 1) =>
  stage.touches.move(across, downward, fingersByNumber[finger])

const lift = (across, downward, finger = 1) =>
  stage.touches.release(across, downward, fingersByNumber[finger])

test('separates a tap, a hold and a drag', async () => {
  await down(100, 100)
  await move(104, 100)
  await lift(104, 100)
  await down(100, 100)
  vi.advanceTimersByTime(551)
  await lift(100, 100)
  await down(100, 100)
  await move(120, 105)
  await move(125, 105)
  await lift(125, 105)

  expect(stage.calls).toEqual([
    ['tap', { x: 104, y: 100 }, false],
    ['tap', { x: 100, y: 100 }, true],
    ['drag', 20, 5],
    ['drag', 5, 0],
  ])
})

test('does not drag a fixed view but does not press it either', async () => {
  stage.allowed.canDrag = false
  await down(100, 100)
  await move(140, 100)
  await lift(140, 100)

  expect(stage.calls).toEqual([])
})

test('zooms with two fingers and ignores a third one', async () => {
  await down(100, 100, 1)
  await down(200, 100, 2)
  await down(300, 100, 3)
  await move(250, 100, 2)
  await move(150, 100, 3)
  stage.allowed.canPinch = false
  await move(300, 100, 2)
  await lift(300, 100, 2)
  await move(110, 100, 1)

  expect(stage.calls).toEqual([['pinch', 150, 100], ['lost']])
})

test('starts to zoom only when the fingers are apart', async () => {
  await down(100, 100, 1)
  await down(100, 100, 2)
  await move(140, 100, 2)
  await move(180, 100, 2)

  expect(stage.calls).toEqual([['pinch', 80, 40]])
})

test('forgets a gesture when the scene moved under the finger', async () => {
  stage.painted.geometry = null
  await down(100, 100)

  expect(stage.captured.size).toBe(0)

  stage.painted.geometry = touchGeometry(stage.scene)
  await down(100, 100)
  stage.painted.geometry = null
  await move(110, 100)
  await lift(110, 100)

  expect(stage.calls).toEqual([['lost'], ['lost']])
})

test('waits for a drawn scene', async () => {
  stage.allowed.acceptsTouch = false
  await down(100, 100)
  await lift(100, 100)
  stage.allowed.acceptsTouch = true
  await down(100, 100)
  stage.allowed.isPainted = false
  await move(140, 100)
  await lift(140, 100)

  expect(stage.calls).toEqual([['lost']])
})

test('cancels a touch and releases every finger', async () => {
  await down(100, 100)
  stage.touches.cancel()
  await lift(100, 100)

  const held = await down(100, 100, 1)
  const second = await down(200, 100, 2)

  stage.scene.hasPointerCapture = (finger) => {
    if (finger === held) throw new Error('This finger has left.')

    return stage.captured.has(finger)
  }
  stage.gestures.release()
  await lift(200, 100, 2)

  expect(stage.captured.has(held)).toBe(true)
  expect(stage.captured.has(second)).toBe(false)
  expect(stage.calls).toEqual([])
})

test('does not press the scene after a second finger on a control', async () => {
  const other = document.createElement('div')

  document.body.dataset.mode = 'battle'
  document.body.append(other)
  protectBattleControls(document.body)

  const elsewhere = touchGestures(setupUser(), other)

  await elsewhere.press(300, 200, 'TouchB')
  await down(100, 100)
  await elsewhere.press(300, 200, 'TouchC')
  await lift(100, 100)
  delete document.body.dataset.mode

  expect(stage.calls).toEqual([])
})

import { afterEach, expect, test, vi } from 'vitest'
import { fitBattleDetail } from '../../web/battle-dual-geometry.mjs'
import {
  paintBattleMarks,
  paintBattlePreviews,
} from '../../web/battle-marks.mjs'
import { fitRegion } from '../../web/mobile-layout.mjs'
import {
  createDetailCamera,
  followTarget,
  limitZoom,
  mapZoom,
} from '../../web/scene-camera.mjs'
import {
  paintMapPicture,
  paintScene,
  paintTownPicture,
} from '../../web/scene-overview.mjs'

const region = { x: 0, y: 0, w: 600, h: 560 }
const original = { width: 1600, height: 1200 }

function createRecorder(width = 300, height = 150) {
  const calls = []
  const picture = { canvas: { width, height }, calls }

  return new Proxy(picture, {
    get: (target, name) =>
      name in target
        ? target[name]
        : (...values) => {
            calls.push([name, ...values])

            return { width: 20 }
          },
  })
}

afterEach(() => {
  document.body.replaceChildren()
  delete window.goonkBattleAtlas
  delete window.goonkBattleAtlasIds
})

test('keeps the zoom within its limits', () => {
  expect([0.1, 2, 9].map(limitZoom)).toEqual([0.5, 2, 4])
})

test('fills a landscape screen and keeps readable tiles in portrait', () => {
  expect(mapZoom({ width: 1200, height: 560 }, region, 1, true)).toBe(2)
  expect(mapZoom({ width: 600, height: 560 }, region, 1, false)).toBeCloseTo(
    560 / 420,
  )
  expect(mapZoom({ width: 160, height: 600 }, region, 2, false)).toBeCloseTo(6)
})

test('follows a target smoothly unless motion is reduced', () => {
  const target = { x: 200, y: 100 }
  const camera = followTarget(null, { x: 100, y: 100 }, false)

  expect(followTarget(camera, target, false)).toBe(camera)
  expect(camera).toEqual({ x: 128, y: 100 })

  followTarget(camera, target, true)

  expect(camera).toEqual(target)
})

test('approaches the detailed battle scale step by step', () => {
  const size = { width: 800, height: 555 }
  const points = [
    { x: 300, y: 300 },
    { x: 340, y: 300 },
  ]
  const wanted = fitBattleDetail(800, 555, points[0], points).scale
  const camera = createDetailCamera()
  const first = camera(size, points[0], points, false).scale

  expect(first).toBeCloseTo(1 + (wanted - 1) * 0.18)
  expect(camera(size, points[0], points, true).scale).toBeCloseTo(wanted)
})

test('draws the visible part of the engine picture', () => {
  const ctx = createRecorder()

  paintScene(ctx, original, fitRegion(600, 560, region))

  expect(ctx.calls).toEqual([
    ['drawImage', original, 0, 0, 1200, 1120, 0, 0, 600, 560],
  ])
})

test('sizes the town and map pictures once', () => {
  const layout = fitRegion(400, 187, { x: 0, y: 0, w: 800, h: 374 })
  const ctx = createRecorder()

  paintTownPicture(ctx, original, layout)
  paintTownPicture(ctx, original, layout)

  expect(ctx.canvas).toEqual({ width: 240, height: 112 })
  expect(ctx.calls[1]).toEqual(['strokeRect', 0, 0, 240, 112])

  paintMapPicture(ctx, original, null, layout)

  expect(ctx.canvas).toEqual({ width: 240, height: 240 })
})

test('marks the battle in the drawn scene', () => {
  const ctx = createRecorder()
  const enemy = { x: 300, y: 322, stackId: 2, enemy: true, canShootAt: true }
  const actor = { x: 146, y: 322, stackId: 1 }
  const state = {
    mode: 'battle',
    round: 1,
    canAct: true,
    manualControl: true,
    activeStack: 1,
    battleUnits: [actor, enemy],
    battleCells: [{ x: 344, y: 154, siegeTarget: true, actionLabel: 'Attack' }],
  }
  const view = {
    state,
    effective: state,
    layout: fitRegion(800, 600, { x: 0, y: 0, w: 800, h: 600 }),
    selected: enemy,
    moving: false,
  }

  paintBattleMarks(ctx, { ...view, tracking: { preview: true } })

  const marks = ctx.calls.length

  expect(ctx.calls).toContainEqual(['arc', 344, 154, 11, 0, Math.PI * 2])

  paintBattleMarks(ctx, {
    ...view,
    tracking: { kind: 'attack', actor, targets: [enemy], destination: actor },
  })

  expect(ctx.calls.length).toBeGreaterThan(marks * 2)
})

test.each([
  ['the touched unit', { x: 305, y: 322 }, {}, 3],
  ['the acting stack', null, { activeStack: 2 }, 2],
  ['the acting creature', null, { activeUnit: { id: 30 } }, 3],
  ['the first friendly unit', null, {}, 1],
])('previews %s', (_name, selected, state, stack) => {
  const detail = document.createElement('canvas')

  detail.id = 'battle-creature-detail'

  const listed = document.createElement('canvas')

  listed.dataset.unitPreview = '146,322'

  const empty = document.createElement('canvas')

  empty.dataset.unitPreview = '1,1'

  const blind = document.createElement('canvas')

  blind.dataset.unitPreview = '146,322'
  document.body.append(detail, listed, empty, blind)

  const contexts = [detail, listed, empty].map((canvas) => {
    const ctx = createRecorder()

    canvas.getContext = () => ctx

    return ctx
  })

  blind.getContext = vi.fn(() => null)

  const battleUnits = [
    { x: 100, y: 322, stackId: 5, id: 50, enemy: true },
    { x: 102, y: 322, stackId: 1, id: 10 },
    { x: 146, y: 322, stackId: 2, id: 20 },
    { x: 300, y: 322, stackId: 3, id: 30 },
  ]
  const atlas = new Image()

  window.goonkBattleAtlas = atlas
  window.goonkBattleAtlasIds = new Map(
    [1, 2, 3].map((stackId) => [stackId, stackId]),
  )
  paintBattlePreviews(
    document.body,
    { mode: 'battle', battleUnits, ...state },
    selected,
  )

  expect(contexts[0].calls[0]).toEqual(['clearRect', 0, 0, 128, 128])
  expect(contexts[0].calls[1].slice(1, 3)).toEqual([atlas, stack * 128 + 8])
  expect(contexts[1].calls.map(([name]) => name)).toEqual([
    'clearRect',
    'drawImage',
  ])
  expect(contexts[2].calls).toEqual([['clearRect', 0, 0, 90, 90]])
})

test('previews nothing without a battle panel or units', () => {
  expect(() =>
    paintBattlePreviews(document.body, { mode: 'battle' }, null),
  ).not.toThrow()
})

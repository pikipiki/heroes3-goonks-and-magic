import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const overlays = vi.hoisted(() => ({
  losses: vi.fn(),
  siegeTargets: vi.fn(),
  fortifications: vi.fn(),
  action: vi.fn(),
  guidance: vi.fn(),
}))

vi.mock('../../web/ui/battle-losses.mjs', () => ({
  paintEnemyLosses: overlays.losses,
}))
vi.mock('../../web/battle-siege.mjs', () => ({
  paintSiegeTargets: overlays.siegeTargets,
  paintVerticalFortifications: overlays.fortifications,
}))
vi.mock('../../web/battle-director.mjs', () => ({
  paintBattleAction: overlays.action,
}))
vi.mock('../../web/battle-guidance.mjs', () => ({
  battleGuidance: overlays.guidance,
}))

const { paintVerticalBattle, resetVerticalBattle } =
  await import('../../web/battle-vertical.mjs')

function fakeContext(canvas) {
  const calls = []
  const target = { canvas, calls, getTransform: () => ({ a: 2, d: 2 }) }

  return new Proxy(target, {
    get: (object, property) =>
      property in object
        ? object[property]
        : (...args) => calls.push([property, ...args]),
    set: (object, property, value) => {
      object[property] = value

      return true
    },
  })
}

const allTargets = (units) => ({
  shotTargets: [units[1]],
  meleeTargets: [units[1]],
  beneficialTargets: [units[0]],
  spellTargets: [units[0], units[1]],
  invalidSpellTargets: [units[1]],
})

const units = [
  { stackId: 1, x: 100, y: 200, count: 12, occupied: [5, 4] },
  { stackId: 2, x: 400, y: 300, enemy: true, amount: 7 },
  { stackId: 3, x: 600, y: 300 },
]
const cells = [
  { hex: 5, x: 100, y: 200, reachable: true },
  { hex: 6, x: 144, y: 200, reachable: true },
  { hex: 7, x: 188, y: 200 },
  { hex: 8, x: 400, y: 300 },
]

const bound = (stackId, extra = {}) => ({
  stackId,
  x: 90,
  y: 150,
  w: 40,
  h: 60,
  renderX: 100,
  renderY: 200,
  ...extra,
})

const planes = { ground: { width: 800, height: 600 } }
const atlas = { width: 1024, height: 1024 }
const ids = new Map([
  [1, 0],
  [2, 9],
])

let now = 1000

beforeEach(() => {
  resetVerticalBattle()
  overlays.guidance.mockReturnValue(allTargets(units))
  vi.spyOn(performance, 'now').mockImplementation(() => now)
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('returns nothing until planes, atlas, ids and bounds are ready', () => {
  const ctx = fakeContext()

  expect(
    paintVerticalBattle(ctx, 300, 600, {}, null, null, atlas, ids, [bound(1)]),
  ).toBeNull()
  expect(
    paintVerticalBattle(ctx, 300, 600, {}, null, planes, null, ids, [bound(1)]),
  ).toBeNull()
  expect(
    paintVerticalBattle(ctx, 300, 600, {}, null, planes, atlas, null, [
      bound(1),
    ]),
  ).toBeNull()
  expect(
    paintVerticalBattle(ctx, 300, 600, {}, null, planes, atlas, ids, []),
  ).toBeNull()
  expect(
    paintVerticalBattle(ctx, 300, 600, {}, null, planes, atlas, ids, undefined),
  ).toBeNull()
})

it('paints the board, selection, active stack, markers and counters', () => {
  const ctx = fakeContext()
  const state = { battleCells: cells, battleUnits: units, activeStack: 1 }
  const bounds = [
    bound(1),
    bound(2, { renderX: 400, renderY: 300 }),
    bound(3),
    bound(4, { w: 0 }),
  ]
  const geometry = paintVerticalBattle(
    ctx,
    300,
    600,
    state,
    { x: 401, y: 301 },
    planes,
    atlas,
    ids,
    bounds,
    'tracking',
  )

  expect(geometry.units.map((entry) => entry.unit.stackId).sort()).toEqual([
    1, 2,
  ])
  expect(geometry.markers).toHaveLength(6)
  expect(overlays.action).toHaveBeenCalledWith(
    expect.anything(),
    'tracking',
    expect.objectContaining({ dx: 0 }),
  )
  expect(
    overlays.losses.mock.calls
      .at(-1)[3]
      .counters.map((counter) => counter.stackId)
      .sort(),
  ).toEqual([1, 2])
  expect(
    ctx.calls.filter(([name]) => name === 'fillText').map(([, label]) => label),
  ).toEqual(['7', '12'])
  expect(ctx.calls.some(([name]) => name === 'ellipse')).toBe(true)
  expect(geometry.pick(geometry.markers[0])).toBe(geometry.markers[0].unit)

  for (const selected of [
    { x: 101, y: 201 },
    { x: 700, y: 500 },
    { x: 144, y: 200 },
  ]) {
    paintVerticalBattle(
      ctx,
      300,
      600,
      state,
      selected,
      planes,
      atlas,
      ids,
      bounds,
    )
  }

  expect(ctx.fillStyle).toBe('#fff4cd')

  paintVerticalBattle(
    ctx,
    300,
    600,
    { battleUnits: units },
    { x: 1, y: 1 },
    planes,
    atlas,
    ids,
    bounds,
  )
})

it('uses backdrop, effects and siege planes and animates moved stacks', () => {
  const ctx = fakeContext()

  vi.stubGlobal('window', {
    goonkSiegeAtlas: 'atlas',
    goonkSiegePieces: ['wall'],
  })

  const full = {
    ...planes,
    background: { width: 400, height: 300 },
    effects: { width: 800, height: 600 },
  }
  const state = {
    battleUnits: [{ stackId: 1, x: 100, y: 200 }],
    animating: true,
  }

  overlays.guidance.mockReturnValue(
    allTargets([
      { x: 1, y: 2 },
      { x: 3, y: 4, enemy: true },
    ]),
  )
  paintVerticalBattle(ctx, 300, 600, state, null, full, atlas, ids, [bound(1)])

  expect(overlays.fortifications).toHaveBeenCalledWith(
    expect.anything(),
    state,
    expect.any(Function),
    expect.any(Number),
    'atlas',
    ['wall'],
  )

  now = 1030

  const moved = [bound(1, { renderX: 160, renderY: 260 })]

  paintVerticalBattle(ctx, 300, 600, state, null, full, atlas, ids, moved)
  paintVerticalBattle(ctx, 300, 600, state, null, full, atlas, ids, moved)
  now = 1500
  paintVerticalBattle(ctx, 300, 600, state, null, full, atlas, ids, [bound(2)])
  vi.stubGlobal('window', undefined)

  const geometry = paintVerticalBattle(
    ctx,
    300,
    600,
    {},
    null,
    planes,
    atlas,
    ids,
    [bound(2)],
  )

  expect(geometry.units).toEqual([])
  expect(overlays.fortifications).toHaveBeenLastCalledWith(
    expect.anything(),
    {},
    expect.any(Function),
    expect.any(Number),
    undefined,
    [],
  )
})

it('caches the grid layer at the backing resolution and refreshes it on change', () => {
  const layers = []

  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
    function context() {
      const layer = fakeContext(this)

      layers.push(layer)

      return layer
    },
  )

  const ctx = fakeContext(document.createElement('canvas'))
  const state = { battleCells: cells, battleUnits: units }

  paintVerticalBattle(ctx, 300, 600, state, null, planes, atlas, ids, [
    bound(1),
  ])

  expect(layers).toHaveLength(1)
  expect(layers[0].canvas.width).toBe(600)

  paintVerticalBattle(ctx, 300, 600, state, null, planes, atlas, ids, [
    bound(1),
  ])

  expect(layers).toHaveLength(1)

  paintVerticalBattle(
    ctx,
    300,
    600,
    { ...state, battleCells: [...cells] },
    null,
    planes,
    atlas,
    ids,
    [bound(1)],
  )

  expect(layers).toHaveLength(1)

  paintVerticalBattle(
    ctx,
    300,
    600,
    { battleCells: cells.slice(1), battleUnits: units },
    null,
    planes,
    atlas,
    ids,
    [bound(1)],
  )

  expect(layers).toHaveLength(2)

  paintVerticalBattle(
    ctx,
    320,
    600,
    { battleCells: cells.slice(1), battleUnits: units },
    null,
    planes,
    atlas,
    ids,
    [bound(1)],
  )

  expect(layers[2].canvas.width).toBe(640)

  paintVerticalBattle(ctx, 320, 640, {}, null, planes, atlas, ids, [bound(1)])

  expect(layers).toHaveLength(4)
})

import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import {
  paintVerticalBattle,
  resetVerticalBattle,
} from '../../web/battle-vertical.mjs'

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

beforeEach(() => {
  resetVerticalBattle()

  const context = fakeContext()

  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context)
})
afterEach(() => vi.restoreAllMocks())

it('keeps painting a stack selected before its cells and picture arrive', () => {
  const view = paintVerticalBattle(
    fakeContext(),
    300,
    600,
    { battleUnits: units },
    { x: 100, y: 200 },
    planes,
    atlas,
    ids,
    [bound(1), bound(3, { renderX: 600, renderY: 300 })],
  )

  expect(view.units.map((entry) => entry.unit.stackId)).toEqual([1])

  const sprites = [bound(2)]

  const paintWith = (known) =>
    paintVerticalBattle(
      fakeContext(),
      300,
      600,
      { battleUnits: units },
      null,
      planes,
      atlas,
      known,
      sprites,
    )

  expect(paintWith(ids).units).toHaveLength(1)
  expect(paintWith(new Map()).units).toEqual([])

  const empty = paintVerticalBattle(
    fakeContext(),
    300,
    600,
    { battleCells: cells },
    { x: 100, y: 200 },
    planes,
    atlas,
    ids,
    [bound(7)],
  )

  expect(empty.units).toEqual([])
})

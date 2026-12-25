import { expect, it } from 'vitest'
import {
  battleOverviewPoint,
  fitBattleDetail,
  overviewCreature,
  portraitBattleSplit,
} from '../../web/battle-dual-view.mjs'

it('fits the detail camera at native scale or zooms out to frame both units', () => {
  const plain = fitBattleDetail(390, 300, { x: 400, y: 300 })

  expect(plain.scale).toBe(1)
  expect(plain.w).toBeCloseTo(390)

  const single = fitBattleDetail(390, 300, null, [{ x: 100, y: 100 }])

  expect(single.scale).toBe(1)

  const framed = fitBattleDetail(390, 300, { x: 400, y: 200 }, [
    { x: 100, y: 200 },
    { x: 700, y: 260 },
    { x: Number.NaN, y: 0 },
  ])

  expect(framed.scale).toBeLessThan(1)
  expect(framed.x).toBeLessThanOrEqual(40)
  expect(framed.x + framed.w).toBeGreaterThanOrEqual(760)

  const wide = fitBattleDetail(1600, 1110, null)

  expect(wide.scale).toBe(2)
})

it('honours a scale override without cropping and keeps a panned camera on both units', () => {
  const points = [
    { x: 300, y: 300 },
    { x: 420, y: 330 },
  ]
  const zoomed = fitBattleDetail(390, 300, { x: 0, y: 0 }, points, 5)

  expect(zoomed.scale).toBe(1)
  expect(zoomed.x).toBeLessThanOrEqual(240)
  expect(zoomed.x + zoomed.w).toBeGreaterThanOrEqual(480)

  const tiny = fitBattleDetail(390, 300, { x: 800, y: 555 }, points, 0.01)

  expect(tiny.scale).toBeCloseTo(Math.min(390 / 800, 300 / 555))

  const right = fitBattleDetail(200, 150, { x: 0, y: 0 }, [
    { x: 700, y: 500 },
    { x: 720, y: 520 },
  ])

  expect(right.x + right.w).toBeGreaterThanOrEqual(780)
  expect(right.y + right.h).toBeGreaterThanOrEqual(544)
})

it('maps overview touches to battlefield points, optionally clamped to the field', () => {
  expect(battleOverviewPoint(400, 277, 800, 555)).toEqual({ x: 400, y: 277 })
  expect(battleOverviewPoint(400, 10, 800, 700)).toBeNull()
  expect(battleOverviewPoint(-50, 10, 800, 700, true)).toEqual({ x: 0, y: 0 })
  expect(battleOverviewPoint(900, 690, 800, 700, true)).toEqual({
    x: 800,
    y: 555,
  })
})

it('picks the nearest creature sprite within reach', () => {
  const units = [
    { id: 1, x: 100, y: 130 },
    { id: 2, x: 110, y: 160 },
    { id: 3, x: 500, y: 300 },
  ]

  expect(overviewCreature(null, units, 1)).toBeNull()
  expect(overviewCreature({ x: 101, y: 101 }, units, 1)?.id).toBe(1)
  expect(overviewCreature({ x: 300, y: 300 }, units, 1)).toBeNull()
  expect(overviewCreature({ x: 120, y: 100 }, undefined, 1)).toBeNull()
  expect(overviewCreature({ x: 300, y: 100 }, units, 0.1)).toBeNull()
  expect(overviewCreature({ x: 110, y: 112 }, units, 0.1)?.id).toBe(1)
})

it('splits a portrait battle between overview and follow camera', () => {
  expect(portraitBattleSplit(0, 600)).toBeNull()
  expect(portraitBattleSplit(390, 279)).toBeNull()
  expect(portraitBattleSplit(390, 700)).toEqual({ overview: 271, detail: 429 })
  expect(portraitBattleSplit(1000, 600)).toEqual({ overview: 460, detail: 140 })
})

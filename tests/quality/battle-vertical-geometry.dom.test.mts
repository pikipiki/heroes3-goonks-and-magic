import { expect, it } from 'vitest'
import {
  animatedBattlePosition,
  pickVerticalUnit,
  verticalBattleGeometry,
} from '../../generated/web/battle-vertical.mjs'

it('projects the native board upright and back', () => {
  const geometry = verticalBattleGeometry(500, 812)

  expect(geometry.scale).toBe(1)
  expect(geometry.left).toBe(4)

  const point = { x: 300, y: 200 }
  const projected = geometry.project(point)

  expect(projected).toEqual({ x: 4 + 134, y: geometry.top + 500 })

  const back = geometry.unproject(projected)

  expect(back.x).toBeCloseTo(300)
  expect(back.y).toBeCloseTo(200)

  const tall = verticalBattleGeometry(500, 1200)

  expect(tall.top - (1200 - 800 * tall.scale) / 2).toBe(32)

  const tight = verticalBattleGeometry(2000, 300)

  expect(tight.top).toBe((300 - 800 * tight.scale) / 2)
})

it('interpolates animation positions with a clamped progress', () => {
  const from = { x: 0, y: 10 }
  const target = { x: 100, y: 20 }

  expect(animatedBattlePosition(from, target, 25)).toEqual({ x: 50, y: 15 })
  expect(animatedBattlePosition(from, target, -5, 10)).toEqual(from)
  expect(animatedBattlePosition(from, target, 99, 10)).toEqual(target)
})

it('picks markers first, then the top-most sprite', () => {
  const units = [
    { unit: 'back', left: 0, right: 50, top: 0, bottom: 50 },
    { unit: 'front', left: 20, right: 70, top: 20, bottom: 70 },
  ]
  const markers = [
    { unit: 'far', x: 30, y: 30, r: 3 },
    { unit: 'near', x: 32, y: 31, r: 5 },
  ]

  expect(pickVerticalUnit({ x: 31, y: 31 }, units, markers)).toBe('near')
  expect(pickVerticalUnit({ x: 40, y: 40 }, units, markers)).toBe('front')
  expect(pickVerticalUnit({ x: 10, y: 10 }, units)).toBe('back')
  expect(pickVerticalUnit({ x: 90, y: 90 }, units, [])).toBeUndefined()
})

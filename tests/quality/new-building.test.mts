import { expect, test } from 'vitest'
import { createNewBuilding } from '../../generated/web/new-building.mjs'

const rect = { x: 10, y: 20, w: 30, h: 40 }

function build(
  details: { rect?: { x: number; y: number; w: number; h: number } } = { rect },
): {
  building: ReturnType<typeof createNewBuilding>
  highlights: (number | null)[]
} {
  const highlights: (number | null)[] = []
  const building = createNewBuilding((shown: number | null) =>
    highlights.push(shown),
  )

  building.show(2, { id: 7, ...details })

  return { building, highlights }
}

test('highlights the building until it is forgotten', () => {
  const { building, highlights } = build()

  expect(building.shown).toBe(true)

  building.forget()

  expect(building.shown).toBe(false)
  expect(highlights).toEqual([7, null])
})

test('stops when its card is pressed', () => {
  const { building, highlights } = build()

  building.pressCard(Number.NaN)
  building.pressCard(8)

  expect(highlights).toEqual([7])

  building.pressCard(7)
  building.pressCard(7)

  expect(highlights).toEqual([7, null])
})

test.each([
  [{ x: 10, y: 20 }, true],
  [{ x: 40, y: 60 }, true],
  [{ x: 9, y: 30 }, false],
  [{ x: 41, y: 30 }, false],
  [{ x: 20, y: 19 }, false],
  [{ x: 20, y: 61 }, false],
])('answers a press at %o in the town', (point, stops) => {
  const { building } = build()

  building.pressScene(point)

  expect(building.shown).toBe(!stops)
})

test('ignores a press when the building has no place in the town', () => {
  const { building } = build({})

  building.pressScene({ x: 20, y: 30 })

  expect(building.shown).toBe(true)

  building.forget()
  building.pressScene({ x: 20, y: 30 })

  expect(building.shown).toBe(false)
})

test('stops when another town opens', () => {
  const { building, highlights } = build()

  building.enterTown(2)

  expect(highlights).toEqual([7])

  building.enterTown(3)
  building.enterTown(4)

  expect(highlights).toEqual([7, null])
})

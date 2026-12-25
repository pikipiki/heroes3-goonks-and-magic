import { expect, it } from 'vitest'
import {
  recruitMaximum,
  recruitmentFamilies,
} from '../../generated/web/recruitment-stock.mjs'

const PIKEMAN = { id: 1, level: 0 }

it('lists the dwellings of a town that has no evolution family', () => {
  const recruit = { ...PIKEMAN, name: 'Pikeman' }
  const emptyRow = { id: 4, level: 1, count: 0 }

  expect(
    recruitmentFamilies({
      fortRows: [{ ...PIKEMAN, count: 5 }, emptyRow],
      recruits: [recruit],
    }),
  ).toEqual([
    { level: 0, count: 5, variants: [{ ...recruit, rank: 0, built: true }] },
    { level: 1, count: 0, variants: [emptyRow] },
  ])
  expect(recruitmentFamilies({})).toEqual([])
})

it.each([
  [{ built: true }, 0],
  [{ built: false, count: 5 }, 0],
  [{ built: true, count: 5 }, 5],
  [{ built: true, count: 5, cost: [0, 3] }, 0],
  [{ built: true, count: 5, cost: [2] }, 4],
])('never offers more creatures than the player can pay: %o', (unit, most) => {
  expect(recruitMaximum(unit, [9])).toBe(most)
})

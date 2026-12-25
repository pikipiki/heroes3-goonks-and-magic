import { expect, it } from 'vitest'
import { weeklyRecruitsView } from './weeklyRecruitsView'
import type { WeeklyRecruitsState } from '../browser/engine/weekly-recruits-schema.mjs'

const PIKEMAN = { id: 0, key: 'core:pikeman', name: 'Pikeman', built: true }
const CASTLE = { id: 1, name: 'Castle' }
const RAMPART = { id: 2, name: 'Rampart' }

function screenOf(recruits: WeeklyRecruitsState, townId?: number) {
  return { recruits, daysLeft: 5, townId }
}

it('waits until the engine has prepared the forecast', () => {
  expect(weeklyRecruitsView(screenOf({ towns: [CASTLE] }))).toEqual({
    kind: 'loading',
  })
})

it('keeps the special week when the player owns no town', () => {
  const recruits = { weeklyRecruitsReady: true, monsterWeekDetails: 'Week' }

  expect(weeklyRecruitsView(screenOf(recruits))).toEqual({
    kind: 'empty',
    week: 'Week',
  })
})

it('shows the chosen town and falls back to the first one', () => {
  const recruits = { weeklyRecruitsReady: true, towns: [CASTLE, RAMPART] }

  expect(weeklyRecruitsView(screenOf(recruits, RAMPART.id))).toMatchObject({
    kind: 'town',
    town: RAMPART,
    towns: [CASTLE, RAMPART],
    week: '',
    lines: [],
  })
  expect(weeklyRecruitsView(screenOf(recruits, 99))).toMatchObject({
    town: CASTLE,
  })
})

it('describes each level and skips the ones without creature', () => {
  const recruits = {
    weeklyRecruitsReady: true,
    towns: [
      {
        ...CASTLE,
        weeklyRecruits: [
          { count: 0 },
          { count: 5, growth: 14, forms: [PIKEMAN] },
          { count: 3, summoned: true, forms: [PIKEMAN] },
        ],
      },
    ],
  }

  const line = { portrait: PIKEMAN, forms: [PIKEMAN] }

  expect(weeklyRecruitsView(screenOf(recruits))).toMatchObject({
    daysLeft: 5,
    lines: [
      { ...line, level: 1, summoned: false, stock: 5, nextWeek: '+14' },
      { ...line, level: 2, summoned: true, stock: 3, nextWeek: '—' },
    ],
  })
})

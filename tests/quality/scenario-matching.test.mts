import { expect, it } from 'vitest'
import {
  computerChoices,
  fitsFilters,
  humanChoices,
  humansFor,
  lobbySeats,
  playerChoices,
  sizeChoices,
} from '../../generated/web/scenario-matching.mjs'

const NO_FILTER = {
  size: '',
  players: '',
  humans: '',
  computers: '',
  faction: '',
}
const DRAGON_PASS = {
  width: 144,
  height: 144,
  players: 5,
  castleChoices: 1,
  humanCounts: [1, 2],
}
const RIVER = {
  width: 72,
  height: 108,
  players: 2,
  castleChoices: 0,
  humans: 1,
}

it('lists each value once and in order', () => {
  const maps = [RIVER, DRAGON_PASS, { ...RIVER, width: 36, height: 36 }, {}]

  expect(sizeChoices(maps)).toEqual(['S', 'XL', '72 × 108'])
  expect(playerChoices(maps)).toEqual([2, 5])
  expect(humanChoices(maps)).toEqual([1, 2])
  expect(computerChoices(maps)).toEqual([1, 3, 4])
})

it.each([
  [{}, true, true],
  [{ size: 'XL' }, true, false],
  [{ players: '2' }, false, true],
  [{ humans: '2' }, true, false],
  [{ humans: '2', computers: '3' }, true, false],
  [{ humans: '2', computers: '4' }, false, false],
  [{ faction: 'choice' }, true, false],
  [{ faction: 'fixed' }, false, true],
])('keeps the maps that fit %o', (change, dragonPass, river) => {
  const filters = { ...NO_FILTER, ...change }
  const fits = [DRAGON_PASS, RIVER].map((scenario) =>
    fitsFilters(scenario, filters, humansFor(scenario, filters)),
  )

  expect(fits).toEqual([dragonPass, river])
})

it('refuses a map that says nothing about its castles', () => {
  const filters = { ...NO_FILTER, faction: 'fixed' }

  expect(fitsFilters({}, filters, humansFor({}, filters))).toBe(false)
})

it('counts the seats and the castles left to the people of the lobby', () => {
  const scenario = { humanSeats: 3, castleChoice: true, humanCastleChoices: 2 }

  expect(lobbySeats(scenario)).toMatchObject({ humans: 1, castleChoices: 1 })
  expect(lobbySeats(scenario, 3)).toMatchObject({ humans: 3, castleChoices: 2 })
  expect(lobbySeats({}, 3)).toMatchObject({ humans: 1, castleChoices: NaN })
  expect(lobbySeats({ humanSeats: 2 }, 2)).toMatchObject({ castleChoices: 0 })
})

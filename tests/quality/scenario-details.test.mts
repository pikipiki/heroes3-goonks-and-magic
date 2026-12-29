import { describe, expect, test } from 'vitest'
import {
  playerBreakdown,
  scenarioDetails,
  scenarioSize,
} from '../../web/scenario-details.mjs'

describe('scenario size labels', () => {
  test.each([
    [36, 'S'],
    [72, 'M'],
    [108, 'L'],
    [144, 'XL'],
    [180, 'H'],
    [216, 'XH'],
    [252, 'G'],
  ])('labels a square map of %i tiles as %s', (side, label) => {
    expect(scenarioSize({ width: side, height: side })).toBe(label)
  })

  test('shows dimensions for nonstandard squares and for rectangles', () => {
    expect(scenarioSize({ width: 48, height: 48 })).toBe('48 × 48')
    expect(scenarioSize({ width: 72, height: 100 })).toBe('72 × 100')
  })

  test.each([{}, { width: 0, height: 36 }, { width: 36, height: 0 }])(
    'omits unavailable dimensions %j',
    (mapSize) => expect(scenarioSize(mapSize)).toBe(''),
  )
})

describe('scenario details in both languages', () => {
  test.each([
    [true, 1, 1, '1 humain · 1 ordinateur'],
    [true, 2, 0, '2 humains · 0 ordinateurs'],
    [false, 1, 1, '1 human · 1 computer'],
    [false, 0, 2, '0 humans · 2 computers'],
  ])(
    'formats player breakdown for French=%s, humans=%i, computers=%i',
    (isFrench, humanCount, computerCount, label) => {
      expect(playerBreakdown(humanCount, computerCount, isFrench)).toBe(label)
    },
  )

  test.each([
    [true, 1, 0, 'M · 1 joueur · 1 humain · 0 ordinateurs · Faction imposée'],
    [false, 1, 0, 'M · 1 player · 1 human · 0 computers · Fixed faction'],
    [true, 3, 2, 'M · 3 joueurs · 2 humains · 1 ordinateur · Faction au choix'],
    [false, 3, 2, 'M · 3 players · 2 humans · 1 computer · Faction choice'],
    [
      true,
      3,
      1,
      'M · 3 joueurs · 2 humains · 1 ordinateur · Faction au choix (1/2)',
    ],
    [
      false,
      3,
      1,
      'M · 3 players · 2 humans · 1 computer · Faction choice (1/2)',
    ],
  ])(
    'shows details for French=%s, %i total players and %i faction choices',
    (isFrench, playerCount, castleChoices, label) => {
      const scenario = {
        width: 72,
        height: 72,
        players: playerCount,
        humans: Math.min(playerCount, 2),
        humanSeats: Math.min(playerCount, 2),
        castleChoices,
      }

      expect(scenarioDetails(scenario, isFrench)).toBe(label)
    },
  )

  test('omits unavailable or inconsistent scenario metadata', () => {
    expect(scenarioDetails({}, true)).toBe('')
    expect(
      scenarioDetails({ players: 1, humans: 2, castleChoices: 0.5 }, false),
    ).toBe('1 player')
    expect(scenarioDetails({ players: 3, humans: 1.5 }, true)).toBe('3 joueurs')
  })
})

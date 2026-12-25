import { afterEach, expect, it, vi } from 'vitest'
import { intactBuildingOffer } from '../../src/browser/cave-builder-intact-offers.mts'
import { readBuilderTown } from '../../src/browser/engine/state-check.mts'

vi.mock('../../src/browser/engine/schema.mts', () => import('zod/mini'))

const BLOCKED_TOWN = {
  caveBuilder: {
    available: true,
    canAct: false,
    buildings: [{ building: 10, gold: 500 }],
    rebuildFactions: 'indisponible',
  },
}

const WRONG_COUNT = { caveBuilder: { ghostRecruitment: [{ count: '2' }] } }

const EMPTY_TOWN = { caveBuilder: null, buildings: null, resourceTypes: null }

afterEach(() => {
  vi.unstubAllGlobals()
})

it('keeps blocked snapshots without a building name or a command target', () => {
  const screen = readBuilderTown({ ...BLOCKED_TOWN, mode: 'town' })

  expect(screen).toEqual(BLOCKED_TOWN)
  expect(readBuilderTown(EMPTY_TOWN)).toEqual(EMPTY_TOWN)
  expect(readBuilderTown({ mode: 'town' })).toEqual({})
})

it('reports a malformed ghost offer at the engine boundary', () => {
  const report = vi.fn()

  vi.stubGlobal('reportError', report)

  expect(readBuilderTown(WRONG_COUNT)).toBeNull()
  expect(report).toHaveBeenCalledOnce()
  expect(report).toHaveBeenCalledWith(
    new TypeError(
      'Unexpected engine state: caveBuilder.ghostRecruitment.#.count (invalid_type)',
    ),
  )
})

it('projects intact costs, ordered salvage and independent occupation actions', () => {
  const occupiedHall = {
    building: 10,
    name: 'Hall',
    gold: 500,
    salvage: [2, 0, 1],
    minimumExperience: 1000,
    minimumArmyHealth: 200,
    reason: 'Blocked',
    occupants: 5,
    evacuationGold: 300,
    enabled: false,
    fightEnabled: true,
  }
  const grailBuilding = {
    building: 26,
    salvage: null,
    recoverGrailAvailable: true,
    recoverGrailGold: 1000,
  }

  const hall = intactBuildingOffer(occupiedHall)
  const grail = intactBuildingOffer(grailBuilding)

  expect(hall).toMatchObject({
    selection: 10,
    name: 'Hall',
    gold: 500,
    salvage: [
      { amount: 2, material: 'Bois' },
      { amount: 1, material: 'Minerai' },
    ],
    minimumExperience: 1000,
    minimumArmyHealth: 200,
    reason: 'Blocked',
    enabled: false,
    occupation: { occupants: 5, evacuationGold: 300, fightEnabled: true },
    grailGold: null,
  })
  expect(grail).toMatchObject({
    selection: 26,
    salvage: [],
    enabled: false,
    occupation: null,
    grailGold: 1000,
  })
})

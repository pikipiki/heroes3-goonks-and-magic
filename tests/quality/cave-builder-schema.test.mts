import { afterEach, expect, it, vi } from 'vitest'
import { ruinOffersView } from '../../generated/web/cave-builder-ruin-view.mjs'
import { intactBuildingOffer } from '../../src/browser/cave-builder-intact-offers.mts'
import { ruinOffer } from '../../src/browser/cave-builder-ruin-offers.mts'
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

it('projects the admitted rebuild factions and the ghost recruitment limit', () => {
  const ruinedTown = {
    ruined: true,
    rebuildReady: false,
    rebuildGold: 2000,
    rebuildReadyDay: 14,
    rebuildReason: 'Blocked',
    rebuildMinimumExperience: 500,
    rebuildMinimumArmyHealth: 200,
    rebuildFactions: [11, 3, 0, '5'],
    goonkFaction: 11,
    ghosts: 6,
    ghostArmySpace: false,
    ghostRecruitment: [{ count: 2, enabled: false, cost: null }],
  }

  const offer = ruinOffer(ruinedTown)
  const view = ruinOffersView({
    snapshot: ruinedTown,
    extensions: [],
    resourceNames: [],
    revision: '',
  })

  expect(offer).toEqual({
    rebuilding: false,
    gold: 2000,
    readyDay: 14,
    reason: 'Blocked',
    minimumExperience: 500,
    minimumArmyHealth: 200,
    factions: [0, 3, 11],
    ghosts: {
      count: 6,
      needsArmySpace: true,
      recruitment: [{ count: 2, enabled: false, cost: null }],
    },
  })
  expect(view.actions).toEqual([
    {
      choice: { offerIndex: 0, operation: 4, selection: 2, option: 0 },
      enabled: false,
      label: {
        key: 'caveBuilder.ghostRecruitMany',
        values: { count: 2, price: { key: 'caveBuilder.free' } },
      },
    },
    {
      choice: { offerIndex: 1, operation: 2, selection: 0, option: 0 },
      enabled: false,
      label: { key: 'caveBuilder.factionCastle' },
    },
    {
      choice: { offerIndex: 2, operation: 2, selection: 3, option: 0 },
      enabled: false,
      label: { key: 'caveBuilder.factionInferno' },
    },
    {
      choice: { offerIndex: 3, operation: 2, selection: 11, option: 0 },
      enabled: false,
      label: { key: 'caveBuilder.factionGoonks' },
    },
  ])
})

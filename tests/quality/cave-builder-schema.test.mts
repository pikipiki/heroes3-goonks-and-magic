import { afterEach, expect, it, vi } from 'vitest'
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

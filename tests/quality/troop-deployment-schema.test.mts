import { afterEach, expect, it, vi } from 'vitest'
import { readTroopDeployment } from '../../generated/web/engine/state-check.mjs'

const FIRST_TROOP = { slot: 0, name: 'Pikeman', count: 5, maximum: 4 }
const LAST_TROOP = { slot: 6, name: 'Archer', count: 1, maximum: 0 }
const NORTH = { direction: 0, x: 4, y: -1, available: false }
const NORTHWEST = { direction: 7, x: 3, y: -1, available: false }
const MINIMAL = { heroId: 0, revision: 0, targets: [] }

afterEach(() => {
  vi.unstubAllGlobals()
})

it('projects the deployment panel data without changing native order or metadata', () => {
  const panel = {
    heroId: 10,
    revision: 2,
    troops: [LAST_TROOP, FIRST_TROOP],
    targets: [NORTHWEST, NORTH],
  }
  const payload = {
    ...panel,
    origin: [4, 0, 0],
    troops: [{ ...LAST_TROOP, key: 'core:archer' }, FIRST_TROOP],
  }

  expect(readTroopDeployment(payload)).toEqual(panel)
  expect(payload.origin).toEqual([4, 0, 0])
  expect(payload.troops[0]).toMatchObject({ key: 'core:archer' })
})

it('accepts absent deployment and absent troops without diagnostics', () => {
  const report = vi.fn()

  vi.stubGlobal('reportError', report)

  expect(readTroopDeployment(undefined)).toBeNull()
  expect(readTroopDeployment(null)).toBeNull()
  expect(readTroopDeployment(MINIMAL)).toEqual(MINIMAL)
  expect(readTroopDeployment({ ...MINIMAL, troops: null })).toEqual({
    ...MINIMAL,
    troops: null,
  })
  expect(readTroopDeployment({ ...MINIMAL, troops: [] })).toEqual({
    ...MINIMAL,
    troops: [],
  })
  expect(report).not.toHaveBeenCalled()
})

it.each([
  { payload: { ...MINIMAL, revision: -1 }, field: 'revision' },
  { payload: { ...MINIMAL, heroId: '10' }, field: 'heroId' },
  {
    payload: { ...MINIMAL, troops: [{ ...FIRST_TROOP, slot: 7 }] },
    field: 'troops.#.slot',
  },
  {
    payload: { ...MINIMAL, troops: [{ ...FIRST_TROOP, maximum: 0.5 }] },
    field: 'troops.#.maximum',
  },
  {
    payload: { ...MINIMAL, targets: [{ ...NORTH, direction: 8 }] },
    field: 'targets.#.direction',
  },
  {
    payload: { ...MINIMAL, targets: [{ ...NORTH, available: 'false' }] },
    field: 'targets.#.available',
  },
])('rejects malformed deployment data at $field', ({ payload, field }) => {
  const report = vi.fn<(warning: Error) => void>()

  vi.stubGlobal('reportError', report)

  expect(readTroopDeployment(payload)).toBeNull()
  expect(report).toHaveBeenCalledOnce()
  expect(report.mock.calls[0]?.[0].message).toContain(field)
})

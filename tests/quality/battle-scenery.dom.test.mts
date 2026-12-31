import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { createBattleScenery } from '../../generated/web/battle-scenery.mjs'
import {
  createObstacles,
  FIELD,
  TRUNK,
  POND,
  ROCK,
} from './battle-obstacle-fixtures.mts'

import type { BattleScenery } from '../../src/browser/battle-scenery.types.mts'
import type { BattleObstacle } from '../../src/browser/engine/engine-battle-obstacles.types.mts'

const share = vi.fn()
const raise = vi.fn()

beforeEach(() => {
  vi.stubGlobal('Module', {
    _vcmiShareObstacles: share,
    _vcmiRaiseObstacles: raise,
  })
})

afterEach(() => {
  vi.clearAllMocks()
  vi.unstubAllGlobals()
})

function publish(pieces: readonly BattleObstacle[]) {
  const obstacles = createObstacles(pieces)

  vi.stubGlobal('goonkBattleObstacles', obstacles)

  return obstacles
}

it('asks once for the obstacles, then raises those that stand', () => {
  const { read }: BattleScenery = createBattleScenery()

  expect(read()).toBeUndefined()
  expect(read()).toBeUndefined()
  expect(share.mock.calls).toEqual([[1]])
  expect(raise).not.toHaveBeenCalled()

  const { picture } = publish([ROCK, POND, TRUNK])
  const scenery = read()

  expect(scenery?.field).toBe(FIELD)
  expect(scenery?.pieces).toHaveLength(4)
  expect(scenery?.picture).toEqual({ picture, version: picture })
  expect(raise.mock.calls).toEqual([[1, 2]])
  expect(read()).toBe(scenery)
  expect(raise).toHaveBeenCalledOnce()
})

it('names the field where nothing stands', () => {
  const { read }: BattleScenery = createBattleScenery()

  read()
  publish([])

  expect(read()).toMatchObject({ field: FIELD, pieces: [] })
})

it('forgets the obstacles that the engine takes back', () => {
  const { read }: BattleScenery = createBattleScenery()

  read()
  publish([ROCK])

  expect(read()?.pieces).toHaveLength(1)

  vi.stubGlobal('goonkBattleObstacles', undefined)

  expect(read()).toBeUndefined()
  expect(raise).toHaveBeenCalledOnce()
})

it('lays the obstacles down again when it closes', () => {
  const { read, close }: BattleScenery = createBattleScenery()

  close()

  expect(share).not.toHaveBeenCalled()

  read()
  publish([ROCK])
  read()
  close()

  expect(share).toHaveBeenLastCalledWith(0)
  expect(read()).toBeUndefined()
  expect(share).toHaveBeenLastCalledWith(1)
})

it('waits for the 3D field after giving up', () => {
  const { read, giveUp, resume }: BattleScenery = createBattleScenery()

  read()
  giveUp()
  share.mockClear()

  expect(read()).toBeUndefined()
  expect(share).not.toHaveBeenCalled()

  resume()
  read()

  expect(share).toHaveBeenCalledWith(1)
})

it('keeps the obstacles on the ground with an older engine', () => {
  vi.stubGlobal('Module', {})

  const { read }: BattleScenery = createBattleScenery()

  expect(read()).toBeUndefined()

  publish([ROCK])

  expect(read()?.pieces).toHaveLength(1)

  vi.stubGlobal('Module', undefined)

  expect(createBattleScenery().read()).toBeUndefined()
})

import { expect, it } from 'vitest'

import { obstacleKind } from '../../generated/web/battle-obstacle-kinds.mjs'
import {
  sceneryPieces,
  solidArea,
} from '../../generated/web/battle-scenery-pieces.mjs'
import {
  createObstacles,
  TRUNK,
  POND,
  ROCK,
} from './battle-obstacle-fixtures.mts'

import type { ObstacleKind } from '../../src/browser/battle-obstacle-kinds.types.mts'
import type {
  BattleObstacle,
  BattleObstacles,
} from '../../src/browser/engine/engine-battle-obstacles.types.mts'
import type { BattleTroop } from '../../src/browser/relief/contracts/battle.types.mts'

const cutPieces: (
  obstacles: BattleObstacles,
  kindOf: (obstacle: BattleObstacle) => ObstacleKind,
  isWide: boolean,
) => readonly BattleTroop[] = sceneryPieces

function piecesOf(
  obstacles: readonly BattleObstacle[],
  isWide: boolean,
): readonly BattleTroop[] {
  return cutPieces(createObstacles(obstacles), obstacleKind, isWide)
}

it.each([
  ['BATTLE/OBGST01.DEF', false, 'whole'],
  ['obdts14.def', false, 'sliced'],
  ['OBDTS14', true, 'sliced'],
  ['OBGRS01', false, 'flat'],
  ['MODTREE', true, 'whole'],
  ['MODPIT', false, 'flat'],
])('knows how %s stands', (name, isForeground, kind) => {
  expect(obstacleKind({ ...ROCK, name, isForeground })).toBe(kind)
})

it('leaves ponds and empty pictures on the ground', () => {
  const unseen = { ...ROCK, left: 270, w: 20 }
  const nowhere = { ...ROCK, cells: [] }

  expect(piecesOf([POND, unseen, nowhere], false)).toEqual([])
})

it('stands a rock on the near side of its cells', () => {
  const [rock] = piecesOf([ROCK], false)

  expect(rock).toEqual({
    name: 'scenery-0',
    foot: { x: 431, y: 290 },
    area: { x: -30, y: -18, w: 60, h: 30 },
    tile: { x: 10, y: 20 },
    cut: { w: 60, h: 30, isRagged: false },
  })
})

it('keeps the drawn place of a rock on a phone held sideways', () => {
  const [rock] = piecesOf([ROCK], true)

  expect(rock?.foot).toEqual({ x: 442, y: 290 })
  expect(rock?.area).toEqual({ x: -32, y: -20, w: 60, h: 30 })
})

it('reduces what is too wide for a tall screen', () => {
  const wide = { ...TRUNK, name: 'OBGST01' }
  const [tall] = piecesOf([wide], false)
  const [sideways] = piecesOf([wide], true)

  expect(tall?.area.w).toBe(120)
  expect(tall?.cut?.w).toBe(160)
  expect(sideways?.area.w).toBe(160)
})

it('cuts a long log into one piece for each cell', () => {
  const pieces = piecesOf([TRUNK], true)
  const [first, , last] = pieces

  expect(pieces.map(({ name }) => name)).toEqual([
    'scenery-33-0',
    'scenery-33-1',
    'scenery-33-2',
  ])
  expect(first?.foot).toEqual(TRUNK.cells[0])
  expect(last?.foot).toEqual(TRUNK.cells[2])
  expect(first?.cut?.isRagged).toBe(true)
  expect(first?.tile.x).toBe(100)

  const drawnLeft = (first?.foot.x ?? 0) + (first?.area.x ?? 0)

  expect(drawnLeft).toBe(TRUNK.x)
})

it('keeps a log in one piece when it lies across a wide screen', () => {
  const across = { ...TRUNK, cells: TRUNK.cells.slice(0, 2) }

  expect(piecesOf([across], true)).toHaveLength(1)
  expect(piecesOf([across], false)).toHaveLength(2)
})

it('forgets the cells where nothing is drawn', () => {
  const longer = { ...TRUNK, cells: [...TRUNK.cells, { x: 700, y: 500 }] }

  expect(piecesOf([longer], false)).toHaveLength(3)
})

it('finds nothing solid outside the picture', () => {
  const { picture } = createObstacles([])
  const outside = { x: 0, y: 79, w: 5, h: 5 }

  expect(solidArea(picture, outside)).toBeUndefined()
})

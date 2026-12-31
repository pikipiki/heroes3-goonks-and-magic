import { createPixels } from './relief/battle-fixtures.mts'

import type {
  BattleObstacle,
  BattleObstacles,
} from '../../src/browser/engine/engine-battle-obstacles.types.mts'

export const FIELD = 'core:grass_hills'
export const SHEET = { width: 300, height: 80 }

export const ROCK: BattleObstacle = {
  id: 0,
  name: 'BATTLE/OBGRK01.DEF',
  isForeground: true,
  x: 400,
  y: 250,
  w: 80,
  h: 60,
  left: 0,
  top: 0,
  cells: [
    { x: 420, y: 290 },
    { x: 464, y: 290 },
  ],
}
export const POND: BattleObstacle = {
  ...ROCK,
  id: 1,
  name: 'BATTLE/OBGRS01.DEF',
  isForeground: false,
}
export const TRUNK: BattleObstacle = {
  id: 33,
  name: 'OBDTS14',
  isForeground: false,
  x: 200,
  y: 200,
  w: 160,
  h: 80,
  left: 100,
  top: 0,
  cells: [
    { x: 230, y: 218 },
    { x: 274, y: 218 },
    { x: 296, y: 260 },
  ],
}

function isWithin(place: number, from: number, until: number): boolean {
  return place >= from && place < until
}

function paintSheet(across: number, down: number): readonly number[] {
  const isRock = isWithin(across, 10, 70) && isWithin(down, 20, 50)
  const isLog = isWithin(across, 100, 260) && isWithin(down, 10, 60)
  const isSolid = isRock || isLog

  return [90, 80, 70, isSolid ? 255 : 0]
}

export function createObstacles(
  pieces: readonly BattleObstacle[],
): BattleObstacles {
  const picture = createPixels(SHEET.width, SHEET.height, paintSheet)

  return { field: FIELD, pieces, picture }
}

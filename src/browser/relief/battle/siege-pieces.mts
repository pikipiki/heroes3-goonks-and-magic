import { KEEP_TILE, TOWER_TILE, WALL_TILE } from '../../battle-siege-space.mjs'
import type { PictureArea, ScreenPoint } from '../contracts/relief.types.mjs'
import type { SiegeCell, SiegePiece } from '../contracts/siege.types.mjs'

const PARTS = { lowerTower: 1, upperTower: 6, gate: 7, gateOuter: -3 }
const WALL_FRONT = 9
const TOWER_FRONT = 14
const LOWER_TOWER_FRONT = 38
const HALF_ROW = 21
const WALL_HEIGHT = 100
const SMALL_TOWER_SIZE = 0.95
const CORNER_TOWER_SIZE = 1.25
const GATE_TOWER_SIZE = 1.1
const KEEP_SIZE = 0.85
const KEEP_FOOT: ScreenPoint = { x: 792, y: 312 }
const DOOR_HEIGHT = 66
const BRIDGE_LENGTH = 46
const STANDING = { ruined: 0.3, damaged: 0.72, whole: 1 }
const SMALL_TOWER_ROWS = [238, 448]

function standingOf({ strength }: SiegeCell): number {
  if (strength <= 0) {
    return STANDING.ruined
  }

  return strength === 1 ? STANDING.damaged : STANDING.whole
}

function towerAt(
  name: string,
  foot: ScreenPoint,
  size: number,
  standing: number,
  tile: PictureArea = TOWER_TILE,
): SiegePiece {
  const half = (tile.w * size) / 2
  const height = tile.h * size
  const origin = { x: foot.x, y: foot.y - half }
  const finish = { x: foot.x, y: foot.y + half }

  return { name, kind: 'tower', origin, finish, height, standing, tile }
}

function wallLine(cells: readonly SiegeCell[]): readonly SiegeCell[] {
  const { lowerTower, gateOuter } = PARTS
  const line = cells.filter(
    ({ part }) => part !== lowerTower && part !== gateOuter,
  )

  return line.sort((first, second) => first.y - second.y)
}

function between(first: ScreenPoint, second: ScreenPoint): ScreenPoint {
  const across = (first.x + second.x) / 2 - WALL_FRONT
  const away = (first.y + second.y) / 2

  return { x: across, y: away }
}

function beyond(cell: ScreenPoint, neighbour = cell): ScreenPoint {
  const across = cell.x + (cell.x - neighbour.x) / 2 - WALL_FRONT
  const away = cell.y + (cell.y - neighbour.y) / 2

  return { x: across, y: away }
}

function gatePieces(
  cell: SiegeCell,
  origin: ScreenPoint,
  finish: ScreenPoint,
): readonly SiegePiece[] {
  const standing = standingOf(cell)
  const front = Math.min(origin.x, finish.x)
  const left = { x: front, y: origin.y }
  const right = { x: front, y: finish.y }
  const span = { origin: left, finish: right, standing, tile: WALL_TILE }
  const isDown = cell.isOpen || standing === STANDING.ruined
  const door: SiegePiece = {
    ...span,
    name: 'door',
    kind: isDown ? 'bridge' : 'door',
    height: isDown ? BRIDGE_LENGTH : DOOR_HEIGHT,
  }
  const { whole } = STANDING

  return [
    door,
    towerAt('gate-left', left, GATE_TOWER_SIZE, whole),
    towerAt('gate-right', right, GATE_TOWER_SIZE, whole),
  ]
}

function linePieces(
  cell: SiegeCell,
  index: number,
  line: readonly SiegeCell[],
): readonly SiegePiece[] {
  const before = line[index - 1]
  const after = line[index + 1]

  const origin = before ? between(before, cell) : beyond(cell, after)
  const finish = after ? between(cell, after) : beyond(cell, before)

  if (cell.part === PARTS.gate) {
    return gatePieces(cell, origin, finish)
  }

  const foot = { x: cell.x - TOWER_FRONT, y: cell.y }

  const isTower = cell.part === PARTS.upperTower
  const wall: SiegePiece = {
    name: `wall-${cell.y}`,
    kind: 'wall',
    origin,
    finish,
    height: WALL_HEIGHT,
    standing: isTower ? STANDING.whole : standingOf(cell),
    tile: WALL_TILE,
  }

  if (isTower) {
    const size = CORNER_TOWER_SIZE

    return [wall, towerAt('upper-tower', foot, size, standingOf(cell))]
  }

  const hasTower = SMALL_TOWER_ROWS.includes(cell.y)

  return hasTower
    ? [wall, towerAt(`tower-${cell.y}`, foot, SMALL_TOWER_SIZE, 1)]
    : [wall]
}

export function siegePieces(
  cells: readonly SiegeCell[],
): readonly SiegePiece[] {
  const line = wallLine(cells)
  const lower = cells.find(({ part }) => part === PARTS.lowerTower)
  const pieces = line.flatMap(linePieces)

  if (lower) {
    const foot = { x: lower.x - LOWER_TOWER_FRONT, y: lower.y + HALF_ROW }
    const size = CORNER_TOWER_SIZE

    pieces.push(towerAt('lower-tower', foot, size, standingOf(lower)))
  }

  return [towerAt('keep', KEEP_FOOT, KEEP_SIZE, 1, KEEP_TILE), ...pieces]
}

export function isBehindWall(
  { x: across, y: away }: ScreenPoint,
  cells: readonly SiegeCell[],
): boolean {
  const line = wallLine(cells)
  const nearest = line.reduce<SiegeCell | undefined>((best, cell) => {
    const isNearer = !best || Math.abs(cell.y - away) < Math.abs(best.y - away)

    return isNearer ? cell : best
  }, undefined)

  return nearest !== undefined && across > nearest.x + WALL_FRONT
}

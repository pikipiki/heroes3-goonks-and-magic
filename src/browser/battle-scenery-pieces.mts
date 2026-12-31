import type {
  BattleObstacle,
  BattleObstacles,
} from './engine/engine-battle-obstacles.types.mjs'
import type { BattlePoint } from './battle-state.mjs'
import type { ObstacleKind } from './battle-obstacle-kinds.types.mjs'
import type { BattleTroop } from './relief/contracts/battle.types.mjs'
import type { PictureArea } from './relief/contracts/relief.types.mjs'

const CHANNELS = 4
const ALPHA = 3
const SOLID = 128
const COLUMN = 44
const LINE = 42
const HALF_COLUMN = COLUMN / 2
const NEAR = HALF_COLUMN + 1
const OVERLAP = 8
const BELOW = 24
const LOWEST = 42
const RISE = 74
const FOOT_DROP = 12
const WIDEST = 120

export function solidArea(
  { data: pixels, width }: ImageData,
  { x: left, y: upper, w: breadth, h: length }: PictureArea,
): PictureArea | undefined {
  let first = Infinity
  let last = -1
  let highest = Infinity
  let lowest = -1

  for (let down = Math.ceil(upper); down < upper + length; down += 1) {
    for (let across = Math.ceil(left); across < left + breadth; across += 1) {
      const solid = pixels[(down * width + across) * CHANNELS + ALPHA] ?? 0

      if (solid >= SOLID) {
        first = Math.min(first, across)
        last = Math.max(last, across)
        highest = Math.min(highest, down)
        lowest = down
      }
    }
  }

  const solidWidth = last - first + 1
  const solidHeight = lowest - highest + 1

  return last < 0
    ? undefined
    : { x: first, y: highest, w: solidWidth, h: solidHeight }
}

function pieceOf(
  { name, foot, area }: Pick<BattleTroop, 'name' | 'foot' | 'area'>,
  { x: across, y: down, w: width, h: height }: PictureArea,
  isRagged: boolean,
): BattleTroop {
  const tile = { x: across, y: down }
  const drawn = { w: width, h: height, isRagged }

  return { name, foot, area, tile, cut: drawn }
}

function middleOf(cells: readonly BattlePoint[]): BattlePoint {
  const total = { x: 0, y: 0 }

  for (const { x: across, y: down } of cells) {
    total.x += across
    total.y += down
  }

  const across = total.x / cells.length
  const down = total.y / cells.length

  return { x: across, y: down }
}

function wholePiece(
  obstacle: BattleObstacle,
  solid: PictureArea,
  isWide: boolean,
): BattleTroop {
  const name = `scenery-${obstacle.id}`
  const middle = middleOf(obstacle.cells)
  const { w: width, h: height } = solid

  if (isWide) {
    const lowest = Math.max(...obstacle.cells.map((cell) => cell.y))
    const foot = { x: middle.x, y: lowest }
    const across = obstacle.x + solid.x - obstacle.left - foot.x
    const down = obstacle.y + solid.y - obstacle.top - foot.y
    const area = { x: across, y: down, w: width, h: height }

    return pieceOf({ name, foot, area }, solid, false)
  }

  const share = Math.min(1, WIDEST / width)
  const breadth = width * share
  const length = height * share
  const across = -breadth / 2
  const nearest = Math.min(...obstacle.cells.map((cell) => cell.x))
  const foot = { x: (middle.x + nearest) / 2, y: middle.y }
  const area = { x: across, y: FOOT_DROP - length, w: breadth, h: length }

  return pieceOf({ name, foot, area }, solid, false)
}

function hasCell(
  cells: readonly BattlePoint[],
  { x: across, y: down }: BattlePoint,
  reach: number,
): boolean {
  return cells.some((cell) => {
    const isAligned = Math.abs(cell.x - across) <= reach

    return isAligned && Math.abs(cell.y - down) <= 1
  })
}

function sliceAt(
  cells: readonly BattlePoint[],
  { x: across, y: down }: BattlePoint,
): PictureArea {
  const hasLeft = hasCell(cells, { x: across - COLUMN, y: down }, 1)
  const hasRight = hasCell(cells, { x: across + COLUMN, y: down }, 1)
  const hasAbove = hasCell(cells, { x: across, y: down - LINE }, NEAR)
  const hasBelow = hasCell(cells, { x: across, y: down + LINE }, NEAR)
  const left = HALF_COLUMN + (hasLeft ? OVERLAP : HALF_COLUMN)
  const right = HALF_COLUMN + (hasRight ? OVERLAP : HALF_COLUMN)
  const upper = hasAbove ? LINE : RISE
  const bottom = hasBelow ? BELOW : LOWEST

  const start = across - left
  const highest = down - upper
  const width = left + right
  const height = upper + bottom

  return { x: start, y: highest, w: width, h: height }
}

function inside(
  { x: left, y: upper, w: width, h: height }: PictureArea,
  limits: PictureArea,
): PictureArea {
  const across = Math.max(left, limits.x)
  const down = Math.max(upper, limits.y)
  const right = Math.min(left + width, limits.x + limits.w)
  const bottom = Math.min(upper + height, limits.y + limits.h)

  const breadth = right - across
  const length = bottom - down

  return { x: across, y: down, w: breadth, h: length }
}

function slicedPieces(
  obstacle: BattleObstacle,
  solid: PictureArea,
  picture: ImageData,
): readonly BattleTroop[] {
  const { cells } = obstacle
  const shiftAcross = obstacle.left - obstacle.x
  const shiftDown = obstacle.top - obstacle.y

  return cells.flatMap((cell, index) => {
    const slice = sliceAt(cells, cell)
    const across = slice.x + shiftAcross
    const down = slice.y + shiftDown
    const tile = solidArea(
      picture,
      inside({ ...slice, x: across, y: down }, solid),
    )

    if (!tile) {
      return []
    }

    const area = {
      ...tile,
      x: tile.x - shiftAcross - cell.x,
      y: tile.y - shiftDown - cell.y,
    }
    const name = `scenery-${obstacle.id}-${index}`

    return [pieceOf({ name, foot: cell, area }, tile, true)]
  })
}

function isOneLine(cells: readonly BattlePoint[]): boolean {
  return cells.every(({ y: down }) => down === cells[0]?.y)
}

export function sceneryPieces(
  { pieces, picture }: BattleObstacles,
  kindOf: (obstacle: BattleObstacle) => ObstacleKind,
  isWide: boolean,
): readonly BattleTroop[] {
  return pieces.flatMap((obstacle) => {
    const { left, top: upper, w: width, h: height, cells } = obstacle
    const kind = kindOf(obstacle)
    const place = { x: left, y: upper, w: width, h: height }
    const solid = kind === 'flat' ? undefined : solidArea(picture, place)

    if (!solid || cells.length === 0) {
      return []
    }

    const isSliced = kind === 'sliced' && !(isWide && isOneLine(cells))

    return isSliced
      ? slicedPieces(obstacle, solid, picture)
      : [wholePiece(obstacle, solid, isWide)]
  })
}

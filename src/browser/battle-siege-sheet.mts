import {
  KEEP_TILE,
  SIEGE_SHEET,
  TOWER_TILE,
  WALL_TILE,
} from './battle-siege-space.mjs'
import type { FortificationPiece } from './battle-siege.mjs'
import type { SheetPiece } from './battle-siege-sheet.types.mjs'

const CELL = 256
const DRAWN = 248
const CELLS_PER_ROW = 4
const KEEP_PIECES = [2, 15]
const TOWER_PIECES = [8, 17]
const WALL_PIECE = 4
const WALL_START = { x: 577, z: 532 }
const WALL_SLOPE = 42 / 22
const WALL_REPEAT = 26
const WALL_FACE = 50
const KEEP_MIDDLE = 797

function placedPieces(
  pieces: readonly FortificationPiece[],
  wanted: readonly number[],
): readonly SheetPiece[] {
  return wanted.flatMap((index) => {
    const piece = pieces.find((candidate) => candidate.index === index)

    if (!piece) {
      return []
    }

    const { x: left = 0, y: upper = 0, w: width, h: height } = piece

    return [{ index, left, top: upper, width, height }]
  })
}

function drawPiece(
  brush: CanvasRenderingContext2D,
  atlas: CanvasImageSource,
  { index, left, top: upper, width, height }: SheetPiece,
): void {
  const share = Math.min(DRAWN / width, DRAWN / height)
  const across = width * share
  const down = height * share
  const cellLeft = (index % CELLS_PER_ROW) * CELL
  const cellTop = Math.floor(index / CELLS_PER_ROW) * CELL

  brush.drawImage(
    atlas,
    cellLeft + (CELL - across) / 2,
    cellTop + (CELL - down) / 2,
    across,
    down,
    left,
    upper,
    width,
    height,
  )
}

function clipTo(
  brush: CanvasRenderingContext2D,
  tile: Readonly<{ x: number; y: number; w: number; h: number }>,
): void {
  brush.save()
  brush.beginPath()
  brush.rect(tile.x, tile.y, tile.w, tile.h)
  brush.clip()
}

function drawWall(
  brush: CanvasRenderingContext2D,
  atlas: CanvasImageSource,
  pieces: readonly FortificationPiece[],
): void {
  const walls = placedPieces(pieces, [WALL_PIECE])
  const { x: left, y: upper, w: width, h: height } = WALL_TILE

  function draw(wall: SheetPiece): void {
    drawPiece(brush, atlas, wall)
  }

  const foot = upper + height - WALL_START.z + WALL_START.x * WALL_SLOPE

  clipTo(brush, WALL_TILE)

  for (const shift of [WALL_REPEAT, 0]) {
    const across = left + shift - WALL_START.x * WALL_SLOPE

    brush.setTransform(WALL_SLOPE, -WALL_SLOPE, 0, 1, across, foot)
    walls.forEach(draw)
  }

  brush.restore()
  clipTo(brush, { ...WALL_TILE, h: height - WALL_FACE })
  brush.clearRect(left, upper, width, height)
  brush.setTransform(
    0,
    -WALL_SLOPE,
    1,
    1,
    left + WALL_FACE - WALL_START.z,
    foot,
  )
  walls.forEach(draw)
  brush.restore()
}

function drawTower(
  brush: CanvasRenderingContext2D,
  atlas: CanvasImageSource,
  pieces: readonly FortificationPiece[],
): void {
  const parts = placedPieces(pieces, TOWER_PIECES)
  const crown = parts.at(-1)

  if (!crown) {
    return
  }

  const { x: left, y: upper, w: width, h: height } = TOWER_TILE
  const foot = Math.max(...parts.map((part) => part.top + part.height))
  const middle = crown.left + crown.width / 2

  clipTo(brush, TOWER_TILE)
  brush.translate(left + width / 2 - middle, upper + height - foot)

  for (const part of parts) {
    drawPiece(brush, atlas, part)
  }

  brush.restore()
}

function drawKeep(
  brush: CanvasRenderingContext2D,
  atlas: CanvasImageSource,
  pieces: readonly FortificationPiece[],
): void {
  const parts = placedPieces(pieces, KEEP_PIECES)
  const foot = Math.max(...parts.map((part) => part.top + part.height))
  const { x: left, y: upper, w: width, h: height } = KEEP_TILE
  const middle = left + width / 2

  clipTo(brush, KEEP_TILE)

  for (const side of [1, -1]) {
    const across = middle - side * KEEP_MIDDLE

    brush.setTransform(side, 0, 0, 1, across, upper + height - foot)

    for (const part of parts) {
      drawPiece(brush, atlas, part)
    }
  }

  brush.restore()
}

export function drawSiegeSheet(
  atlas: CanvasImageSource,
  pieces: readonly FortificationPiece[],
): HTMLCanvasElement | undefined {
  const sheet = document.createElement('canvas')

  sheet.width = SIEGE_SHEET.width
  sheet.height = SIEGE_SHEET.height

  const brush = sheet.getContext('2d')

  if (!brush) {
    return undefined
  }

  drawWall(brush, atlas, pieces)
  drawTower(brush, atlas, pieces)
  drawKeep(brush, atlas, pieces)

  return sheet
}

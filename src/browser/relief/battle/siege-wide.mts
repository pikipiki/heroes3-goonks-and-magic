import type { ScreenPoint } from '../contracts/relief.types.mjs'
import type {
  DrawnPiece,
  SiegeCell,
  SiegePiece,
} from '../contracts/siege.types.mjs'

const KEEP = 2
const FARTHEST_FIRST = [8, 9, 17, 7, 12, 6, 10, 5, KEEP, 15, 11, 4, 3, 16]
const TILE_SIZE = 256
const TILE_COLUMNS = 4
const PICTURE_SIZE = 248
const WALL_REACH = 34
const FIELD_FOOT = 556
const SEAM = 4

function wholePiece({
  index,
  x: left = 0,
  y: upper = 0,
  w: width,
  h: height,
}: DrawnPiece): SiegePiece {
  const scale = Math.min(PICTURE_SIZE / width, PICTURE_SIZE / height)
  const breadth = width * scale
  const length = height * scale
  const column = (index % TILE_COLUMNS) * TILE_SIZE
  const line = Math.floor(index / TILE_COLUMNS) * TILE_SIZE
  const across = column + (TILE_SIZE - breadth) / 2
  const down = line + (TILE_SIZE - length) / 2
  const foot = Math.min(FIELD_FOOT, upper + height)
  const shown = foot - upper

  const name = `drawn-${index}`
  const origin = { x: left, y: foot }
  const finish = { x: left + width, y: foot }
  const tile = { x: across, y: down, w: breadth, h: shown * scale }

  return {
    name,
    kind: 'drawn',
    origin,
    finish,
    height: shown,
    standing: 1,
    tile,
  }
}

function mirrored(piece: SiegePiece): SiegePiece {
  const { origin, finish, tile } = piece
  const breadth = finish.x - origin.x
  const seam = { x: finish.x - SEAM, y: finish.y }
  const farther = { x: seam.x + breadth, y: finish.y }
  const turned = { ...tile, x: tile.x + tile.w, w: -tile.w }

  const name = `${piece.name}-mirrored`

  return {
    ...piece,
    name,
    origin: seam,
    finish: farther,
    tile: turned,
  }
}

export function widePieces(
  drawn: readonly DrawnPiece[],
): readonly SiegePiece[] {
  return FARTHEST_FIRST.flatMap((wanted) => {
    const found = drawn.find(({ index }) => index === wanted)

    if (!found) {
      return []
    }

    const piece = wholePiece(found)

    return wanted === KEEP ? [piece, mirrored(piece)] : [piece]
  })
}

export function isAboveWall(
  { x: across, y: away }: ScreenPoint,
  cells: readonly SiegeCell[],
): boolean {
  return cells.some((cell) => {
    const isBeside = Math.abs(cell.x - across) < WALL_REACH

    return isBeside && cell.y > away
  })
}

import { projectPoint } from '../maths/projection.mjs'
import { fadeOpacity, isCovering, troopBox } from './battle-troops.mjs'
import { NUMBERS_PER_PIECE } from '../../battle-siege-space.mjs'
import type { TroopOpacities } from './battle-drawing.types.mjs'
import type { BattleTroop } from '../contracts/battle.types.mjs'
import type { ScreenBox } from '../contracts/maths.types.mjs'
import type { CameraFrame } from '../contracts/relief.types.mjs'
import type { ShownPiece, SiegePiece } from '../contracts/siege.types.mjs'

const KINDS = { wall: 0, tower: 1, door: 2, bridge: 3, drawn: 4 }
const STATE_PLACE = 4
const TILE_PLACE = 8

function pieceBox(
  { origin, finish, height, standing, kind }: SiegePiece,
  camera: CameraFrame,
): ScreenBox {
  const isLying = kind === 'drawn'
  const rise = isLying ? 0 : height * standing
  const away = isLying ? finish.y - height : finish.y
  const first = projectPoint([origin.x, 0, origin.y], camera)
  const last = projectPoint([finish.x, rise, away], camera)
  const left = Math.min(first.x, last.x)
  const right = Math.max(first.x, last.x)
  const upper = Math.min(first.y, last.y)
  const bottom = Math.max(first.y, last.y)
  const distance = Math.min(first.distance, last.distance)

  return { left, right, top: upper, bottom, distance }
}

function farthestFirst(first: SiegePiece, second: SiegePiece): number {
  const isBridgeFirst = Number(second.kind === 'bridge')
  const isBridgeLast = Number(first.kind === 'bridge')
  const isInOrder = first.kind === 'drawn'
  const depth =
    second.origin.x + second.finish.x - first.origin.x - first.finish.x

  return isInOrder ? 0 : isBridgeFirst - isBridgeLast || depth
}

export function showPieces(
  pieces: readonly SiegePiece[],
  hidden: readonly BattleTroop[],
  camera: CameraFrame,
  opacities: TroopOpacities,
  elapsed: number,
): readonly ShownPiece[] {
  const boxes = hidden.map((troop) => troopBox(troop, camera))
  const sorted = [...pieces].sort(farthestFirst)

  return sorted.map((piece) => {
    const { name, kind } = piece
    const shape = pieceBox(piece, camera)
    const isHiding =
      kind !== 'bridge' && boxes.some((guarded) => isCovering(shape, guarded))
    const opacity = fadeOpacity(opacities, name, isHiding, elapsed)

    return { piece, opacity }
  })
}

export function packPieces(shown: readonly ShownPiece[]): Float32Array {
  const numbers = new Float32Array(shown.length * NUMBERS_PER_PIECE)

  for (const [index, { piece, opacity }] of shown.entries()) {
    const { origin, finish, height, standing, kind, tile } = piece
    const place = index * NUMBERS_PER_PIECE

    numbers.set([origin.x, origin.y, finish.x, finish.y], place)
    numbers.set([height, standing, opacity, KINDS[kind]], place + STATE_PLACE)
    numbers.set([tile.x, tile.y, tile.w, tile.h], place + TILE_PLACE)
  }

  return numbers
}

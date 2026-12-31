import { projectPoint } from '../maths/projection.mjs'
import { LARGEST_CREATURE, TILE_BORDER, TILE_PICTURE } from './battle-space.mjs'
import type { TroopOpacities } from './battle-drawing.types.mjs'
import type {
  BattleTroop,
  SceneryCut,
  ShownTroop,
  TroopLook,
} from '../contracts/battle.types.mjs'
import type { CameraFrame } from '../contracts/relief.types.mjs'
import type { ScreenBox } from '../contracts/maths.types.mjs'

export const NUMBERS_PER_TROOP = 16

const CREATURE = 0
const WHOLE_OBJECT = 1
const RAGGED_OBJECT = 2
const LOOK_PLACE = 12
const PLAIN_LOOK: TroopLook = {
  opacity: 1,
  outline: [0, 0, 0],
  strength: 0,
  isTurned: false,
}
const MIRRORED_FROM = -0.05
const FADED = 0.22
export const COVERED_SHARE = 0.12
const FADE_SPEED = 9

export function isMirrored({ right }: CameraFrame): boolean {
  return right[0] < MIRRORED_FROM
}

export function troopBox(
  { foot, area }: BattleTroop,
  camera: CameraFrame,
): ScreenBox {
  const {
    x: across,
    y: down,
    distance,
  } = projectPoint([foot.x, 0, foot.y], camera)
  const acrossScale = camera.lens.x / (2 * distance)
  const downScale = camera.lens.y / (2 * distance)
  const nearest = isMirrored(camera) ? -(area.x + area.w) : area.x
  const left = across + nearest * acrossScale
  const upper = down + area.y * downScale
  const right = left + area.w * acrossScale
  const bottom = upper + area.h * downScale

  return { left, right, top: upper, bottom, distance }
}

export function isCovering(
  cover: ScreenBox,
  hidden: ScreenBox,
  coveredShare = COVERED_SHARE,
): boolean {
  const across =
    Math.min(cover.right, hidden.right) - Math.max(cover.left, hidden.left)
  const down =
    Math.min(cover.bottom, hidden.bottom) - Math.max(cover.top, hidden.top)
  const isWide = across > (hidden.right - hidden.left) * coveredShare
  const isHigh = down > (hidden.bottom - hidden.top) * coveredShare
  const isInFront = cover.distance < hidden.distance

  return isInFront && isWide && isHigh
}

export function fadeOpacity(
  opacities: TroopOpacities,
  name: string,
  isHiding: boolean,
  elapsed: number,
): number {
  const share = 1 - Math.exp(-elapsed * FADE_SPEED)
  const before = opacities.get(name) ?? 1
  const opacity = before + ((isHiding ? FADED : 1) - before) * share

  opacities.set(name, opacity)

  return opacity
}

export function showTroops(
  troops: readonly BattleTroop[],
  kept: readonly string[],
  camera: CameraFrame,
  opacities: TroopOpacities,
  elapsed: number,
): readonly ShownTroop[] {
  const boxes = new Map(troops.map((troop) => [troop, troopBox(troop, camera)]))
  const keptBoxes = [...boxes].filter(([{ name }]) => kept.includes(name))
  const shown = [...boxes].map(([troop, shape]) => {
    const isKept = kept.includes(troop.name)
    const isHiding =
      !isKept && keptBoxes.some(([, keptBox]) => isCovering(shape, keptBox))
    const wanted = troop.look?.opacity ?? 1
    const opacity =
      fadeOpacity(opacities, troop.name, isHiding, elapsed) * wanted

    return { troop, opacity, distance: shape.distance }
  })

  return shown.sort((first, second) => second.distance - first.distance)
}

function troopNumbers(
  { foot, area, tile, look = PLAIN_LOOK }: BattleTroop,
  opacity: number,
  facing: number,
): readonly number[] {
  const side = look.isTurned ? -facing : facing
  const size = (Math.max(area.w, area.h) * TILE_PICTURE) / LARGEST_CREATURE
  const left = area.x + (area.w - size) / 2
  const bottom = -(area.y + (area.h + size) / 2)
  const place = [foot.x, CREATURE, foot.y, opacity]
  const frame = [left * side, bottom, size * side, size]
  const corner = [tile.x + TILE_BORDER, tile.y + TILE_BORDER]

  return [...place, ...frame, ...corner, TILE_PICTURE, TILE_PICTURE]
}

function sceneryNumbers(
  { foot, area, tile }: BattleTroop,
  { w: width, h: height, isRagged }: SceneryCut,
  opacity: number,
  facing: number,
): readonly number[] {
  const kind = isRagged ? RAGGED_OBJECT : WHOLE_OBJECT
  const bottom = -(area.y + area.h)
  const place = [foot.x, kind, foot.y, opacity]
  const frame = [area.x * facing, bottom, area.w * facing, area.h]

  return [...place, ...frame, tile.x, tile.y, width, height]
}

export function packTroops(
  shown: readonly ShownTroop[],
  camera: CameraFrame,
): Float32Array {
  const facing = isMirrored(camera) ? -1 : 1
  const numbers = new Float32Array(shown.length * NUMBERS_PER_TROOP)

  for (const [index, { troop, opacity }] of shown.entries()) {
    const { cut: slice, look = PLAIN_LOOK } = troop
    const start = index * NUMBERS_PER_TROOP
    const sprite = slice
      ? sceneryNumbers(troop, slice, opacity, facing)
      : troopNumbers(troop, opacity, facing)

    numbers.set(sprite, start)
    numbers.set([...look.outline, look.strength], start + LOOK_PLACE)
  }

  return numbers
}

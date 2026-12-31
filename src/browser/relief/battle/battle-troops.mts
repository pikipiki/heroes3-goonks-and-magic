import { projectPoint } from '../maths/projection.mjs'
import { LARGEST_CREATURE, TILE_BORDER, TILE_PICTURE } from './battle-space.mjs'
import type { TroopOpacities } from './battle-drawing.types.mjs'
import type {
  BattleTroop,
  SceneryCut,
  ShownTroop,
} from '../contracts/battle.types.mjs'
import type { CameraFrame } from '../contracts/relief.types.mjs'
import type { ScreenBox } from '../contracts/maths.types.mjs'

export const NUMBERS_PER_TROOP = 12

const CREATURE = 0
const WHOLE_OBJECT = 1
const RAGGED_OBJECT = 2
const FADED = 0.22
const COVERED_SHARE = 0.12
const FADE_SPEED = 9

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
  const left = across + area.x * acrossScale
  const upper = down + area.y * downScale
  const right = left + area.w * acrossScale
  const bottom = upper + area.h * downScale

  return { left, right, top: upper, bottom, distance }
}

export function isCovering(cover: ScreenBox, hidden: ScreenBox): boolean {
  const across =
    Math.min(cover.right, hidden.right) - Math.max(cover.left, hidden.left)
  const down =
    Math.min(cover.bottom, hidden.bottom) - Math.max(cover.top, hidden.top)
  const isWide = across > (hidden.right - hidden.left) * COVERED_SHARE
  const isHigh = down > (hidden.bottom - hidden.top) * COVERED_SHARE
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
    const opacity = fadeOpacity(opacities, troop.name, isHiding, elapsed)

    return { troop, opacity, distance: shape.distance }
  })

  return shown.sort((first, second) => second.distance - first.distance)
}

function troopNumbers(
  { foot, area, tile }: BattleTroop,
  opacity: number,
): readonly number[] {
  const size = (Math.max(area.w, area.h) * TILE_PICTURE) / LARGEST_CREATURE
  const left = area.x + (area.w - size) / 2
  const bottom = -(area.y + (area.h + size) / 2)
  const place = [foot.x, CREATURE, foot.y, opacity]
  const frame = [left, bottom, size, size]
  const corner = [tile.x + TILE_BORDER, tile.y + TILE_BORDER]

  return [...place, ...frame, ...corner, TILE_PICTURE, TILE_PICTURE]
}

function sceneryNumbers(
  { foot, area, tile }: BattleTroop,
  { w: width, h: height, isRagged }: SceneryCut,
  opacity: number,
): readonly number[] {
  const kind = isRagged ? RAGGED_OBJECT : WHOLE_OBJECT
  const bottom = -(area.y + area.h)
  const place = [foot.x, kind, foot.y, opacity]
  const frame = [area.x, bottom, area.w, area.h]

  return [...place, ...frame, tile.x, tile.y, width, height]
}

export function packTroops(shown: readonly ShownTroop[]): Float32Array {
  const numbers = new Float32Array(shown.length * NUMBERS_PER_TROOP)

  for (const [index, { troop, opacity }] of shown.entries()) {
    const sprite = troop.cut
      ? sceneryNumbers(troop, troop.cut, opacity)
      : troopNumbers(troop, opacity)

    numbers.set(sprite, index * NUMBERS_PER_TROOP)
  }

  return numbers
}

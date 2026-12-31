import { animatedBattlePosition } from './battle-vertical-geometry.mjs'

import type { SpriteBounds } from './battle-sprite-bounds.mjs'
import type { BattlePoint, BattleState } from './battle-state.mjs'
import type { VerticalProjection } from './battle-vertical-geometry.mjs'
import type {
  PlacedSprite,
  Pose,
  Sprite,
} from './battle-vertical-sprites.types.mjs'

const USUAL_STEP = 50
const SHORTEST_STEP = 25
const LONGEST_STEP = 100
const poses = new Map<number, Pose>()
let previousBounds: readonly SpriteBounds[] | null = null
let lastTime = 0

export function forgetSprites(): void {
  previousBounds = null
  poses.clear()
  lastTime = 0
}

function positionOf(
  { from, target, time, duration }: Pose,
  moment: number,
): BattlePoint {
  return animatedBattlePosition(from, target, moment - time, duration)
}

function forgetAbsent(sprites: readonly SpriteBounds[]): void {
  const present = new Set(sprites.map((bounds) => bounds.stackId))

  for (const stackId of poses.keys()) {
    if (!present.has(stackId)) {
      poses.delete(stackId)
    }
  }
}

export function followSprites(
  sprites: readonly SpriteBounds[],
  tiles: ReadonlyMap<number, number>,
  moment: number,
): void {
  if (sprites === previousBounds) {
    return
  }

  forgetAbsent(sprites)

  const elapsed = moment - lastTime || USUAL_STEP
  const duration = Math.max(SHORTEST_STEP, Math.min(LONGEST_STEP, elapsed))

  for (const bounds of sprites) {
    const hasPicture = bounds.w > 0 && bounds.h > 0

    if (hasPicture && tiles.has(bounds.stackId)) {
      const known = poses.get(bounds.stackId)
      const target = { x: bounds.renderX, y: bounds.renderY }
      const from = known ? positionOf(known, moment) : target

      poses.set(bounds.stackId, {
        bounds,
        from,
        target,
        time: moment,
        duration,
      })
    }
  }

  previousBounds = sprites
  lastTime = moment
}

export function placeSprites(
  { battleUnits }: BattleState,
  tiles: ReadonlyMap<number, number>,
  moment: number,
): PlacedSprite[] {
  const known = battleUnits ?? []
  const units = new Map(known.map((unit) => [unit.stackId, unit]))
  const placed: PlacedSprite[] = []

  for (const [stackId, pose] of poses) {
    const index = tiles.get(stackId)

    if (index !== undefined) {
      const { bounds } = pose
      const place = positionOf(pose, moment)

      placed.push({ bounds, index, place, unit: units.get(stackId) })
    }
  }

  return placed
}

export function projectSprites(
  sprites: readonly PlacedSprite[],
  project: VerticalProjection['project'],
): Sprite[] {
  const projected = sprites.map((sprite) => ({
    ...sprite,
    point: project(sprite.place),
  }))

  return projected.sort((first, second) => first.point.y - second.point.y)
}

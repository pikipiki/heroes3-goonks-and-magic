import {
  battleSpriteBounds,
  hasEverySpriteBounds,
} from './engine/engine-pictures.mjs'
import { paintBattleGrid, paintMovementRange } from './battle-scene.mjs'
import { battleGuidance } from './battle-guidance.mjs'
import type { OccludedBox } from './battle-scene.mjs'
import type {
  FloorArguments,
  OcclusionBounds,
  TrackedUnit,
} from './battle-floor.types.mjs'
import type { SpriteBounds } from './battle-sprite-bounds.mjs'
import type { BattleState } from './battle-state.mjs'
import type { FittedLayout } from './mobile-layout.mjs'

export function battleSpriteOcclusion(
  units: readonly TrackedUnit[] | null | undefined,
  bounds: readonly OcclusionBounds[] | null | undefined,
): OccludedBox[] {
  const boxes: OccludedBox[] = []
  for (const sprite of bounds || []) {
    if (!(sprite.w > 0 && sprite.h > 0)) continue

    const box = {
      left: sprite.x - 20,
      right: sprite.x + sprite.w + 20,
      top: sprite.y - 20,
      bottom: sprite.y + sprite.h + 20,
    }
    boxes.push(box)
    const unit = (units || []).find(
      (candidate) => candidate.stackId === sprite.stackId,
    )
    if (
      unit &&
      Number.isFinite(sprite.renderX) &&
      Number.isFinite(sprite.renderY)
    ) {
      const offsetX = unit.x - Number(sprite.renderX)
      const offsetY = unit.y - Number(sprite.renderY)
      boxes.push({
        left: box.left + offsetX,
        right: box.right + offsetX,
        top: box.top + offsetY,
        bottom: box.bottom + offsetY,
      })
    }
  }

  return boxes
}

export function paintBattleFloor<Arguments extends FloorArguments>(
  ...parameters: Arguments
): boolean
export function paintBattleFloor(
  ctx: CanvasRenderingContext2D,
  state: BattleState,
  layout: FittedLayout,
  bounds: readonly SpriteBounds[] | null | undefined = battleSpriteBounds(),
): boolean {
  if (
    !Array.isArray(bounds) ||
    !bounds.length ||
    !hasEverySpriteBounds() ||
    !state.canAct ||
    state.autoCombat ||
    state.battleCamera?.active
  )
    return false

  const units = state.battleUnits || []
  const boxes = battleSpriteOcclusion(units, bounds)
  paintBattleGrid(ctx, state.battleCells, layout, units, boxes)
  paintMovementRange(ctx, battleGuidance(state).cells, layout, units, boxes)

  return true
}

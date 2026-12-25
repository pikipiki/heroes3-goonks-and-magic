import {
  battleSpriteBounds,
  hasEverySpriteBounds,
} from './engine/engine-pictures.mjs'
import { paintBattleGrid, paintMovementRange } from './battle-scene.mjs'
import { battleGuidance } from './battle-guidance.mjs'
export function battleSpriteOcclusion(units, bounds) {
  const boxes = []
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
export function paintBattleFloor(
  ctx,
  state,
  layout,
  bounds = battleSpriteBounds(),
) {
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

import { wideField } from './shown-wide-field.mjs'
import { paintBattleAction } from './battle-action-paint.mjs'
import { paintBattleFloor } from './battle-floor.mjs'
import {
  battleGuidance,
  paintActiveCreature,
  paintSelectedTile,
} from './battle-guidance.mjs'
import { drawUnit } from './battle-scene.mjs'
import { paintSiegeTargets } from './battle-siege.mjs'
import {
  paintMeleeTargets,
  paintShotTargets,
  paintSpellTargets,
} from './battle-target-marks.mjs'
import { battlePictures } from './engine/engine-pictures.mjs'
const detailFrame = { side: 128, center: 64, size: 124 }
const listFrame = { side: 90, center: 45, size: 88 }
const samePlace = 16
export function paintBattleMarks(ctx, view) {
  if (wideField.paint(ctx, view)) {
    return
  }
  const { state, effective, layout, selected, moving, tracking } = view
  paintBattleFloor(ctx, state, layout)
  paintSiegeTargets(ctx, state, (point) => ({
    x: layout.dx + (point.x - layout.x) * layout.scale,
    y: layout.dy + (point.y - layout.y) * layout.scale,
  }))
  const guidance = battleGuidance(effective)
  paintShotTargets(ctx, guidance.shotTargets, layout)
  paintMeleeTargets(ctx, guidance.meleeTargets, layout)
  paintActiveCreature(ctx, guidance, layout)
  if (!tracking.preview) paintBattleAction(ctx, tracking, layout)
  const helped = new Set([
    ...guidance.spellTargets,
    ...guidance.beneficialTargets,
  ])
  paintSpellTargets(ctx, [...helped], layout)
  paintSpellTargets(ctx, guidance.invalidSpellTargets, layout, true)
  paintSelectedTile(ctx, selected, layout, state, moving)
}
function describedUnit(state, selected) {
  const units = state.battleUnits ?? []
  const touched =
    selected &&
    units.find(
      (unit) =>
        Math.hypot(unit.x - selected.x, unit.y - selected.y) < samePlace,
    )
  return (
    touched ||
    units.find((unit) => unit.stackId === state.activeStack) ||
    units.find((unit) => unit.id === state.activeUnit?.id) ||
    units.find((unit) => !unit.enemy)
  )
}
function paintPreview(canvas, unit, { side, center, size }) {
  const context = canvas.getContext('2d')
  if (!context) return
  context.clearRect(0, 0, side, side)
  const { atlas, cells } = battlePictures()
  if (unit) drawUnit(context, unit, atlas, cells, center, center, size)
}
export function paintBattlePreviews(root, state, selected) {
  const detail = root.querySelector('#battle-creature-detail')
  if (detail) paintPreview(detail, describedUnit(state, selected), detailFrame)
  const previews = root.querySelectorAll('[data-unit-preview]')
  for (const canvas of previews) {
    const [across, down] = String(canvas.dataset['unitPreview'])
      .split(',')
      .map(Number)
    const unit = state.battleUnits?.find(
      (candidate) => candidate.x === across && candidate.y === down,
    )
    paintPreview(canvas, unit, listFrame)
  }
}

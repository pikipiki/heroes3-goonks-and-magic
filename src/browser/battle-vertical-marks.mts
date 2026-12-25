import type { BattleGuidance } from './battle-guidance.mjs'
import type { BattlePoint, BattleState, BattleUnit } from './battle-state.mjs'
import type {
  UnitMarker,
  VerticalProjection,
} from './battle-vertical-geometry.mjs'
import { traceCell } from './battle-vertical-grid.mjs'
import type { CoveredArea } from './ui/battle-losses.mjs'

type MarkKind = 'shot' | 'melee' | 'heal' | 'spell' | 'invalid'

const isNear = (point: BattlePoint, selected: BattlePoint) =>
  Math.hypot(point.x - selected.x, point.y - selected.y) < 18

export function paintSelection(
  ctx: CanvasRenderingContext2D,
  state: BattleState,
  selected: BattlePoint | null | undefined,
  project: VerticalProjection['project'],
) {
  if (!selected) return

  const cell = (state.battleCells || []).find((item) => isNear(item, selected))
  if (!cell) return

  const target = (state.battleUnits || []).find((unit) =>
    isNear(unit, selected),
  )
  traceCell(ctx, cell, project)
  ctx.fillStyle = target?.enemy ? '#ff575755' : '#00f0ff66'
  ctx.fill()
  ctx.strokeStyle = '#080c0f'
  ctx.lineWidth = 6
  ctx.stroke()
  const calmColor = target ? '#b4a3ff' : '#00f0ff'
  ctx.strokeStyle = target?.enemy ? '#ff5757' : calmColor
  ctx.lineWidth = 3
  ctx.stroke()
}

export function paintActiveStack(
  ctx: CanvasRenderingContext2D,
  point: BattlePoint,
  scale: number,
) {
  ctx.beginPath()
  ctx.ellipse(point.x, point.y, 24 * scale, 7.5 * scale, 0, 0, Math.PI * 2)
  ctx.fillStyle = '#00f0ff55'
  ctx.fill()
  ctx.strokeStyle = '#000'
  ctx.lineWidth = 6
  ctx.stroke()
  ctx.strokeStyle = '#00f0ff'
  ctx.lineWidth = 3.5
  ctx.stroke()
  ctx.strokeStyle = '#fff'
  ctx.lineWidth = 1
  ctx.stroke()
}

function traceMark(
  ctx: CanvasRenderingContext2D,
  kind: MarkKind,
  { x: left, y: top }: BattlePoint,
  radius: number,
) {
  if (kind === 'invalid') {
    ctx.moveTo(left - radius * 0.7, top + radius * 0.7)
    ctx.lineTo(left + radius * 0.7, top - radius * 0.7)
  } else if (kind === 'spell') {
    ctx.moveTo(left, top - radius * 0.7)
    ctx.lineTo(left + radius * 0.7, top)
    ctx.lineTo(left, top + radius * 0.7)
    ctx.lineTo(left - radius * 0.7, top)
    ctx.closePath()
  } else if (kind === 'heal') {
    ctx.moveTo(left - radius * 0.6, top)
    ctx.lineTo(left + radius * 0.6, top)
    ctx.moveTo(left, top - radius * 0.6)
    ctx.lineTo(left, top + radius * 0.6)
  } else if (kind === 'shot') {
    ctx.arc(left, top, radius * 0.45, 0, Math.PI * 2)
    ctx.moveTo(left - radius, top)
    ctx.lineTo(left + radius, top)
    ctx.moveTo(left, top - radius)
    ctx.lineTo(left, top + radius)
  } else {
    ctx.moveTo(left - radius * 0.5, top + radius * 0.5)
    ctx.lineTo(left + radius * 0.5, top - radius * 0.5)
    ctx.moveTo(left - radius * 0.5, top - radius * 0.5)
    ctx.lineTo(left + radius * 0.5, top + radius * 0.5)
  }
}

export function paintTargetMarkers(
  ctx: CanvasRenderingContext2D,
  guidance: BattleGuidance,
  { project, scale }: Pick<VerticalProjection, 'project' | 'scale'>,
) {
  const markers: UnitMarker[] = []
  const radius = Math.max(7, 10 * scale)

  const paint = (unit: BattleUnit, kind: MarkKind, color: string) => {
    const point = project(unit)
    const center = { x: point.x + 18 * scale, y: point.y - 8 * scale }
    markers.push({ unit, ...center, r: Math.max(14, radius + 4) })
    ctx.save()
    ctx.beginPath()
    ctx.arc(center.x, center.y, radius + 2, 0, Math.PI * 2)
    ctx.fillStyle = '#101418e8'
    ctx.fill()
    ctx.strokeStyle = color
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.beginPath()
    traceMark(ctx, kind, center, radius)
    ctx.stroke()
    ctx.restore()
  }

  for (const unit of guidance.shotTargets) paint(unit, 'shot', '#b2f5ff')

  for (const unit of guidance.meleeTargets) paint(unit, 'melee', '#ff6969')

  for (const unit of guidance.beneficialTargets) paint(unit, 'heal', '#b5f07a')

  for (const unit of guidance.spellTargets)
    if (unit.enemy) paint(unit, 'spell', '#ffc0ff')
    else paint(unit, 'heal', '#b9ff9a')

  for (const unit of guidance.invalidSpellTargets)
    paint(unit, 'invalid', '#c5c5c5')

  return markers
}

export function paintCounter(
  ctx: CanvasRenderingContext2D,
  unit: BattleUnit & { readonly amount?: number },
  point: BattlePoint,
  width: number,
  height: number,
): CoveredArea {
  const label = String(unit.count ?? unit.amount ?? 1)
  const boxWidth = Math.max(20, label.length * 7 + 8)
  const top = Math.max(2, Math.min(height - 16, point.y + 9))
  const left = Math.max(
    1,
    Math.min(width - boxWidth - 1, point.x - boxWidth / 2),
  )
  ctx.fillStyle = unit.enemy ? '#671b26' : '#3b2675'
  ctx.fillRect(left, top, boxWidth, 13)
  ctx.strokeStyle = '#ebd993'
  ctx.lineWidth = 0.8
  ctx.strokeRect(left, top, boxWidth, 13)
  ctx.font = 'bold 11px Georgia'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#fff4cd'
  ctx.fillText(label, left + boxWidth / 2, top + 6.5)

  return {
    stackId: unit.stackId,
    kind: 'count',
    x: left,
    y: top,
    w: boxWidth,
    h: 13,
  }
}

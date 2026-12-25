import { translate } from './i18n.mjs'
import { BATTLE_HEX_VERTICES } from './battle-scene.mjs'
import type {
  BattleCamera,
  BattlePoint,
  BattleTarget,
  BattleUnit,
} from './battle-state.mjs'
import type { FittedLayout } from './mobile-layout.mjs'

export interface PreparedAction extends Omit<BattleCamera, 'destination'> {
  readonly destination?: BattlePoint | null | undefined
  readonly shot?: boolean | undefined
  readonly isRanged?: boolean
  readonly preview?: boolean
  readonly until?: number
}

type ProjectPoint = (point: BattlePoint) => BattlePoint

interface ProjectedField {
  readonly project: ProjectPoint
  readonly scale: number
  readonly dx: number
  readonly dy: number
  readonly w: number
  readonly h: number
}

export type ActionField =
  (FittedLayout & { readonly project?: undefined }) | ProjectedField

interface ActionBrush {
  readonly ctx: CanvasRenderingContext2D
  readonly layout: ActionField
  readonly project: ProjectPoint
}

export const isPlaced = <Point extends BattlePoint>(
  point: Point | null | undefined,
): point is Point =>
  Boolean(point && Number.isFinite(point.x) && Number.isFinite(point.y))

function tracePath(
  { ctx, project }: ActionBrush,
  points: readonly BattlePoint[],
) {
  ctx.beginPath()
  for (const [index, point] of points.entries()) {
    const place = project(point)
    if (index) ctx.lineTo(place.x, place.y)
    else ctx.moveTo(place.x, place.y)
  }
}

function paintSpellArea(brush: ActionBrush, targets: readonly BattleTarget[]) {
  const { ctx } = brush
  for (const cell of targets.flatMap((target) => target.cells || [target])) {
    const corners = BATTLE_HEX_VERTICES.map(([across, down]) => ({
      x: cell.x + across,
      y: cell.y + down,
    }))
    tracePath(brush, corners)
    ctx.closePath()
    ctx.fillStyle = '#d8b3ff55'
    ctx.fill()
    ctx.strokeStyle = '#e4caff'
    ctx.lineWidth = 1.5
    ctx.stroke()
  }
}

function paintLabel(
  { ctx, layout }: ActionBrush,
  place: BattlePoint,
  color: string,
  label: string,
) {
  const { dx: startX, dy: startY, scale } = layout
  const endX = startX + layout.w * scale
  const endY = startY + layout.h * scale
  ctx.font = '12px Georgia'
  const width = ctx.measureText(label).width + 10
  const left = Math.max(startX + 2, Math.min(endX - width - 2, place.x + 12))
  const top = Math.max(startY + 2, Math.min(endY - 20, place.y - 30 * scale))
  ctx.fillStyle = '#231b12'
  ctx.fillRect(left, top, width, 18)
  ctx.fillStyle = color
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillText(label, left + 5, top + 9)
}

function paintMark(
  brush: ActionBrush,
  point: BattlePoint,
  color: string,
  label: string | null,
) {
  const { ctx, project, layout } = brush
  const { dx: startX, dy: startY, scale } = layout
  const endX = startX + layout.w * scale
  const endY = startY + layout.h * scale
  const place = project(point)
  const radius = Math.max(8, 22 * scale)
  if (
    place.x + radius < startX ||
    place.x - radius > endX ||
    place.y + radius < startY ||
    place.y - radius > endY
  )
    return

  ctx.beginPath()
  ctx.ellipse(
    place.x,
    place.y + 8 * scale,
    radius,
    radius * 0.45,
    0,
    0,
    Math.PI * 2,
  )
  ctx.strokeStyle = '#21170d'
  ctx.lineWidth = 5
  ctx.stroke()
  ctx.strokeStyle = color
  ctx.lineWidth = 2.5
  ctx.stroke()
  if (label) paintLabel(brush, place, color, translate(label))
}

function paintArrow(
  brush: ActionBrush,
  view: PreparedAction,
  [start, end]: readonly [BattlePoint, BattlePoint],
) {
  const { ctx, project } = brush
  const color = view.kind === 'move' ? '#ffe19a' : '#ffad91'
  const path =
    view.kind === 'move' && view.path && view.path.length > 1
      ? view.path
      : [start, end]
  tracePath(brush, path)
  ctx.strokeStyle = color
  ctx.lineWidth = 2
  ctx.setLineDash(view.preview ? [4, 4] : [])
  ctx.stroke()
  ctx.setLineDash([])
  let from = project(start)
  let tip = project(end)
  for (const point of path) {
    from = tip
    tip = project(point)
  }

  const angle = Math.atan2(tip.y - from.y, tip.x - from.x)
  ctx.beginPath()
  ctx.moveTo(tip.x, tip.y)
  for (const turn of [angle - 0.5, angle + 0.5])
    ctx.lineTo(tip.x - 9 * Math.cos(turn), tip.y - 9 * Math.sin(turn))

  ctx.closePath()
  ctx.fillStyle = color
  ctx.fill()
}

function paintMarks(
  brush: ActionBrush,
  view: PreparedAction,
  actor: BattleUnit | null,
) {
  const targets = view.targets || []
  if (actor)
    paintMark(
      brush,
      actor,
      '#ffe19a',
      view.kind === 'move' ? null : 'Attaquant',
    )

  for (const [index, target] of targets.entries()) {
    const isAlly = target.enemy === false
    const label = isAlly ? 'Cible alliée' : 'Cible'
    const color = isAlly ? '#91e4e5' : '#ffad91'
    paintMark(brush, target, color, index === 0 ? label : null)
  }

  if (!targets.length && isPlaced(view.destination))
    paintMark(
      brush,
      view.destination,
      '#ffe19a',
      view.kind === 'spell' ? 'Zone du sort' : null,
    )
}

export function paintBattleAction(
  ctx: CanvasRenderingContext2D,
  view: PreparedAction | null | undefined,
  layout: ActionField,
): void {
  if (!view?.kind) return

  const project =
    layout.project ||
    ((point: BattlePoint) => ({
      x: layout.dx + (point.x - layout.x) * layout.scale,
      y: layout.dy + (point.y - layout.y) * layout.scale,
    }))
  const brush = { ctx, layout, project }
  const actor = isPlaced(view.actor) ? view.actor : null
  ctx.save()
  if (view.kind === 'spell') paintSpellArea(brush, view.targets || [])

  const destination = view.targets?.[0] || view.destination
  if (actor && isPlaced(destination))
    paintArrow(brush, view, [actor, destination])

  paintMarks(brush, view, actor)
  ctx.restore()
}

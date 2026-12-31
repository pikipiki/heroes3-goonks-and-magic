import { uiText } from './primitives.mjs'
import type { ShownWound, WoundField } from '../battle-wounds.types.mjs'
import type { BattlePoint } from '../battle-state.mjs'

const LOST_FONT = 'bold 30px Georgia'
const HURT_FONT = 'bold 21px Georgia'
const WOUND_INK = '#ffe3c2'
const EDGE = '#5a0f08'
const EDGE_WIDTH = 6
const RISE = 44
const HEAD = 62
const LINE = 30
const GONE_FROM = 0.6
const SCREEN_EDGE = 34
const SIDE_EDGE = 40

function labelOf({ lost, damage }: ShownWound): string {
  return lost > 0 ? `−${lost}` : `−${damage} ${uiText('HP', 'PV')}`
}

function headOf(
  { stackId, place }: ShownWound,
  { units, project, scale, width }: WoundField,
): BattlePoint {
  const area = units.find(({ unit }) => unit.stackId === stackId)
  const foot = project(place)
  const upper = area?.top ?? foot.y - HEAD * scale

  const across = Math.max(SIDE_EDGE, Math.min(width - SIDE_EDGE, foot.x))

  return { x: across, y: upper }
}

export function paintWounds(
  brush: CanvasRenderingContext2D,
  wounds: readonly ShownWound[],
  field: WoundField,
): void {
  const lines = new Map<number, number>()

  brush.save()
  brush.textAlign = 'center'
  brush.textBaseline = 'middle'
  brush.lineJoin = 'round'
  brush.lineWidth = EDGE_WIDTH
  brush.strokeStyle = EDGE
  brush.fillStyle = WOUND_INK

  for (const wound of wounds) {
    const line = lines.get(wound.stackId) ?? 0
    const { x: across, y: upper } = headOf(wound, field)
    const label = labelOf(wound)
    const height = upper - wound.share * RISE - line * LINE
    const down = Math.max(SCREEN_EDGE, height)

    lines.set(wound.stackId, line + 1)
    brush.globalAlpha = Math.min(1, (1 - wound.share) / (1 - GONE_FROM))
    brush.font = wound.lost > 0 ? LOST_FONT : HURT_FONT
    brush.strokeText(label, across, down)
    brush.fillText(label, across, down)
  }

  brush.restore()
}

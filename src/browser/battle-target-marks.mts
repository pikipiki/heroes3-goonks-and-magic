import type { BattleMarkContext } from './battle-mark-context.types.mts'
import type { BattlePoint } from './battle-state.mjs'
import type { FittedLayout } from './mobile-layout.mjs'

export interface MarkedTarget extends BattlePoint {
  readonly enemy?: boolean
}

interface PlacedTarget<Target> {
  readonly target: Target
  readonly sceneX: number
  readonly sceneY: number
}

function clipToScene(ctx: BattleMarkContext, layout: FittedLayout): void {
  ctx.save()
  ctx.beginPath()
  ctx.rect(
    layout.dx,
    layout.dy,
    layout.w * layout.scale,
    layout.h * layout.scale,
  )
  ctx.clip()
}

function visiblePoints<Target extends MarkedTarget>(
  targets: readonly Target[],
  layout: FittedLayout,
): PlacedTarget<Target>[] {
  const { scale } = layout
  const right = layout.dx + layout.w * scale
  const bottom = layout.dy + layout.h * scale

  return targets
    .map((target) => ({
      target,
      sceneX: layout.dx + (target.x - layout.x) * scale,
      sceneY: layout.dy + (target.y + 14 - layout.y) * scale,
    }))
    .filter(
      ({ sceneX, sceneY }) =>
        !(
          sceneX < layout.dx ||
          sceneX > right ||
          sceneY < layout.dy ||
          sceneY > bottom
        ),
    )
}

export function paintShotTargets(
  ctx: BattleMarkContext,
  targets: readonly MarkedTarget[],
  layout: FittedLayout,
): void {
  if (!targets.length) return

  const radius = Math.max(6, Math.min(10, 9 * layout.scale))
  clipToScene(ctx, layout)
  ctx.beginPath()
  for (const { sceneX, sceneY } of visiblePoints(targets, layout)) {
    ctx.moveTo(sceneX + radius, sceneY)
    ctx.arc(sceneX, sceneY, radius, 0, Math.PI * 2)
    ctx.moveTo(sceneX - radius - 3, sceneY)
    ctx.lineTo(sceneX - radius + 3, sceneY)
    ctx.moveTo(sceneX + radius - 3, sceneY)
    ctx.lineTo(sceneX + radius + 3, sceneY)
    ctx.moveTo(sceneX, sceneY - radius - 3)
    ctx.lineTo(sceneX, sceneY - radius + 3)
    ctx.moveTo(sceneX, sceneY + radius - 3)
    ctx.lineTo(sceneX, sceneY + radius + 3)
  }

  ctx.strokeStyle = '#102735'
  ctx.lineWidth = 4
  ctx.stroke()
  ctx.strokeStyle = '#b2f5ff'
  ctx.lineWidth = 2
  ctx.stroke()
  ctx.restore()
}

function paintSword(ctx: BattleMarkContext, size: number, angle: number): void {
  ctx.save()
  ctx.rotate(angle)
  ctx.beginPath()
  ctx.moveTo(0, size)
  ctx.lineTo(-size * 0.22, 0)
  ctx.lineTo(-size * 0.18, -size * 0.35)
  ctx.lineTo(size * 0.18, -size * 0.35)
  ctx.lineTo(size * 0.22, 0)
  ctx.closePath()
  ctx.fillStyle = '#f5f8fa'
  ctx.strokeStyle = '#1a140e'
  ctx.lineWidth = 0.8
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = '#d4af37'
  ctx.strokeStyle = '#1a140e'
  ctx.beginPath()
  ctx.rect(-size * 0.45, -size * 0.45, size * 0.9, size * 0.16)
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = '#6d1a10'
  ctx.fillRect(-size * 0.1, -size * 0.75, size * 0.2, size * 0.3)
  ctx.beginPath()
  ctx.arc(0, -size * 0.85, size * 0.14, 0, Math.PI * 2)
  ctx.fillStyle = '#d4af37'
  ctx.fill()
  ctx.stroke()
  ctx.restore()
}

export function paintMeleeTargets(
  ctx: BattleMarkContext,
  targets: readonly MarkedTarget[],
  layout: FittedLayout,
): void {
  if (!targets.length) return

  const size = Math.max(7, Math.min(12, 10 * layout.scale))
  clipToScene(ctx, layout)
  for (const { sceneX, sceneY } of visiblePoints(targets, layout)) {
    ctx.save()
    ctx.translate(sceneX, sceneY)
    ctx.beginPath()
    ctx.arc(0, 0, size + 3, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(35,10,10,0.88)'
    ctx.fill()
    ctx.strokeStyle = '#e53935'
    ctx.lineWidth = 2
    ctx.stroke()
    for (const angle of [-Math.PI / 4, Math.PI / 4])
      paintSword(ctx, size, angle)

    ctx.restore()
  }

  ctx.restore()
}

function traceSpellMark(
  ctx: BattleMarkContext,
  sceneX: number,
  sceneY: number,
  radius: number,
  invalid: boolean,
  enemy: boolean | undefined,
): void {
  if (invalid) {
    ctx.arc(sceneX, sceneY, radius, 0, Math.PI * 2)
    ctx.moveTo(sceneX - radius * 0.7, sceneY + radius * 0.7)
    ctx.lineTo(sceneX + radius * 0.7, sceneY - radius * 0.7)
  } else if (enemy) {
    ctx.moveTo(sceneX, sceneY - radius)
    ctx.lineTo(sceneX + radius, sceneY)
    ctx.lineTo(sceneX, sceneY + radius)
    ctx.lineTo(sceneX - radius, sceneY)
    ctx.closePath()
  } else {
    ctx.moveTo(sceneX - radius, sceneY)
    ctx.lineTo(sceneX + radius, sceneY)
    ctx.moveTo(sceneX, sceneY - radius)
    ctx.lineTo(sceneX, sceneY + radius)
  }
}

export function paintSpellTargets(
  ctx: BattleMarkContext,
  targets: readonly MarkedTarget[],
  layout: FittedLayout,
  invalid = false,
): void {
  if (!targets.length) return

  const radius = Math.max(6, Math.min(10, 9 * layout.scale))
  clipToScene(ctx, layout)
  for (const { target, sceneX, sceneY } of visiblePoints(targets, layout)) {
    ctx.beginPath()
    traceSpellMark(ctx, sceneX, sceneY, radius, invalid, target.enemy)
    ctx.lineJoin = 'round'
    ctx.strokeStyle = '#23162b'
    ctx.lineWidth = 5
    ctx.stroke()
    const sideColor = target.enemy ? '#ffc0ff' : '#b9ff9a'
    ctx.strokeStyle = invalid ? '#c5c5c5' : sideColor
    ctx.lineWidth = 2.5
    ctx.stroke()
  }

  ctx.restore()
}

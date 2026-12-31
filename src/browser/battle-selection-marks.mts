import { BATTLE_HEX_VERTICES } from './battle-scene.mjs'
import type { BattleMarkContext } from './battle-mark-context.types.mts'
import type { BattlePoint } from './battle-state.mjs'

export function paintOrderArrow(
  ctx: BattleMarkContext,
  from: BattlePoint,
  point: BattlePoint,
  scale: number,
  color: string,
): void {
  ctx.beginPath()
  ctx.moveTo(from.x, from.y)
  ctx.lineTo(point.x, point.y)
  ctx.strokeStyle = '#000000'
  ctx.lineWidth = Math.max(3, 5 * scale)
  ctx.stroke()
  ctx.strokeStyle = color
  ctx.lineWidth = Math.max(1.5, 2.5 * scale)
  ctx.setLineDash([Math.max(4, 6 * scale), Math.max(3, 4 * scale)])
  ctx.stroke()
  ctx.setLineDash([])
  const angle = Math.atan2(point.y - from.y, point.x - from.x)
  const length = Math.max(8, 12 * scale)
  ctx.beginPath()
  ctx.moveTo(point.x, point.y)
  ctx.lineTo(
    point.x - length * Math.cos(angle - 0.45),
    point.y - length * Math.sin(angle - 0.45),
  )
  ctx.lineTo(
    point.x - length * Math.cos(angle + 0.45),
    point.y - length * Math.sin(angle + 0.45),
  )
  ctx.closePath()
  ctx.fillStyle = color
  ctx.fill()
  ctx.strokeStyle = '#000000'
  ctx.lineWidth = 1
  ctx.stroke()
}

export function paintSelectionHex(
  ctx: BattleMarkContext,
  point: BattlePoint,
  scale: number,
  fillColor: string,
  strokeColor: string,
): void {
  ctx.beginPath()
  BATTLE_HEX_VERTICES.forEach(([offsetX, offsetY], index) => {
    const sceneX = point.x + offsetX * scale
    const sceneY = point.y + offsetY * scale
    index ? ctx.lineTo(sceneX, sceneY) : ctx.moveTo(sceneX, sceneY)
  })
  ctx.closePath()
  ctx.fillStyle = fillColor
  ctx.fill()
  ctx.strokeStyle = '#000000'
  ctx.lineWidth = Math.max(4, 5 * scale)
  ctx.lineJoin = 'round'
  ctx.stroke()
  ctx.strokeStyle = strokeColor
  ctx.lineWidth = Math.max(2, 2.5 * scale)
  ctx.stroke()
}

export function paintReticle(
  ctx: BattleMarkContext,
  point: BattlePoint,
  scale: number,
  strokeColor: string,
): void {
  const radius = Math.max(10, 16 * scale)
  ctx.beginPath()
  ctx.arc(point.x, point.y, radius, 0, Math.PI * 2)
  ctx.strokeStyle = '#000000'
  ctx.lineWidth = Math.max(2.5, 4 * scale)
  ctx.stroke()
  ctx.strokeStyle = strokeColor
  ctx.lineWidth = Math.max(1.5, 2 * scale)
  ctx.stroke()

  ctx.beginPath()
  ctx.arc(point.x, point.y, Math.max(2.5, 4 * scale), 0, Math.PI * 2)
  ctx.fillStyle = strokeColor
  ctx.fill()

  const distance = radius + 1
  const length = Math.max(4, 7 * scale)
  ctx.strokeStyle = strokeColor
  ctx.lineWidth = Math.max(1.5, 2 * scale)
  ctx.beginPath()
  ctx.moveTo(point.x - distance - length, point.y)
  ctx.lineTo(point.x - distance, point.y)
  ctx.moveTo(point.x + distance, point.y)
  ctx.lineTo(point.x + distance + length, point.y)
  ctx.moveTo(point.x, point.y - distance - length)
  ctx.lineTo(point.x, point.y - distance)
  ctx.moveTo(point.x, point.y + distance)
  ctx.lineTo(point.x, point.y + distance + length)
  ctx.stroke()
}

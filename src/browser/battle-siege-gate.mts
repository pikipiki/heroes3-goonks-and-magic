import type { BattleCell, BattlePoint } from './battle-state.mjs'

export interface ProjectedCell extends BattleCell {
  readonly projected: BattlePoint
}

interface GateFrame {
  readonly leftX: number
  readonly leftY: number
  readonly rightX: number
  readonly rightY: number
  readonly deltaX: number
  readonly deltaY: number
  readonly scale: number
  readonly depth: number
  readonly gateHeight: number
  readonly pillarWidth: number
  readonly pillarHeight: number
}

interface FallenBridge {
  readonly startX: number
  readonly startY: number
  readonly endX: number
  readonly endY: number
  readonly length: number
}

type RubbleStone = readonly [
  along: number,
  forward: number,
  width: number,
  height: number,
  color: string,
]

const rubble: readonly RubbleStone[] = [
  [0.15, 0.85, 5, 3, '#6f5d47'],
  [0.45, 1.06, 6, 3, '#3e2412'],
  [0.75, 0.92, 5, 3, '#8a7558'],
  [0.3, 0.18, 4, 3, '#5c4a35'],
  [0.68, 0.15, 5, 3, '#3e2412'],
]

export const isBreached = (cell: BattleCell): boolean =>
  Number(cell.wallState) <= 0

function gateFrame(
  gate: ProjectedCell,
  cells: readonly ProjectedCell[],
  scale: number,
  height: number,
  depth: number,
): GateFrame {
  const center = gate.projected
  const left = cells
    .filter((cell) => cell.wallPart !== 7 && cell.projected.x < center.x)
    .at(-1)
  const right = cells.find(
    (cell) => cell.wallPart !== 7 && cell.projected.x > center.x,
  )
  const halfSpan = 26 * scale
  const reach = 95 * scale
  const leftEnd =
    left && Math.abs(center.x - left.projected.x) < reach
      ? left.projected
      : { x: center.x - halfSpan, y: center.y }
  const rightEnd =
    right && Math.abs(right.projected.x - center.x) < reach
      ? right.projected
      : { x: center.x + halfSpan, y: center.y }

  return {
    leftX: leftEnd.x,
    leftY: leftEnd.y,
    rightX: rightEnd.x,
    rightY: rightEnd.y,
    deltaX: rightEnd.x - leftEnd.x,
    deltaY: rightEnd.y - leftEnd.y,
    scale,
    depth,
    gateHeight: height + 2 * scale,
    pillarWidth: 7 * scale,
    pillarHeight: height + depth + 4 * scale,
  }
}

function paintRubble(
  ctx: CanvasRenderingContext2D,
  bridge: FallenBridge,
  scale: number,
): void {
  const { startX, startY, endX, length } = bridge
  ctx.strokeStyle = '#180c05'
  ctx.lineWidth = Math.max(1.5, 2 * scale)
  ctx.beginPath()
  ctx.moveTo(startX + (endX - startX) * 0.25, startY + length * 0.35)
  ctx.lineTo(startX + (endX - startX) * 0.52, startY + length * 0.52)
  ctx.lineTo(startX + (endX - startX) * 0.78, startY + length * 0.42)
  ctx.stroke()
  for (const [along, forward, width, height, color] of rubble) {
    ctx.fillStyle = color
    ctx.fillRect(
      startX + (endX - startX) * along - (width * scale) / 2,
      startY + length * forward - (height * scale) / 2,
      width * scale,
      height * scale,
    )
  }
}

function paintBridgeCrossing(
  ctx: CanvasRenderingContext2D,
  bridge: FallenBridge,
  scale: number,
  fraction: number,
): void {
  const { startX, startY, endX, endY, length } = bridge
  ctx.beginPath()
  ctx.moveTo(startX - 2 * scale * fraction, startY + length * fraction)
  ctx.lineTo(endX + 2 * scale * fraction, endY + length * fraction)
  ctx.stroke()
}

function paintBridge(
  ctx: CanvasRenderingContext2D,
  frame: GateFrame,
  destroyed: boolean,
): void {
  const { leftX, leftY, deltaX, deltaY, scale } = frame
  const inset = 0.1
  const bridge: FallenBridge = {
    startX: leftX + deltaX * inset,
    startY: leftY + deltaY * inset,
    endX: leftX + deltaX * (1 - inset),
    endY: leftY + deltaY * (1 - inset),
    length: (destroyed ? 30 : 26) * scale,
  }
  const { startX, startY, endX, endY, length } = bridge
  ctx.fillStyle = 'rgba(12,8,4,0.45)'
  ctx.beginPath()
  ctx.moveTo(startX - 2 * scale, startY + 2 * scale)
  ctx.lineTo(endX + 2 * scale, endY + 2 * scale)
  ctx.lineTo(endX + 4 * scale, endY + length + 4 * scale)
  ctx.lineTo(startX - 4 * scale, startY + length + 4 * scale)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = destroyed ? '#4a2c16' : '#6b4222'
  ctx.beginPath()
  ctx.moveTo(startX, startY)
  ctx.lineTo(endX, endY)
  ctx.lineTo(endX + 2 * scale, endY + length)
  ctx.lineTo(startX - 2 * scale, startY + length)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = '#261408'
  ctx.lineWidth = Math.max(1, scale)
  for (let plank = 1; plank <= 5; plank++)
    paintBridgeCrossing(ctx, bridge, scale, plank / 6)

  ctx.strokeStyle = destroyed ? '#5d6469' : '#8d98a1'
  ctx.lineWidth = Math.max(1.5, 2 * scale)
  for (const strap of [0.25, 0.75])
    paintBridgeCrossing(ctx, bridge, scale, strap)

  if (destroyed) paintRubble(ctx, bridge, scale)
}

function paintPillar(
  ctx: CanvasRenderingContext2D,
  frame: GateFrame,
  footX: number,
  footY: number,
): void {
  const { scale, pillarWidth, pillarHeight } = frame
  ctx.fillStyle = '#3a2e24'
  ctx.fillRect(
    footX - pillarWidth / 2,
    footY - pillarHeight,
    pillarWidth,
    pillarHeight,
  )
  ctx.strokeStyle = '#b39b72'
  ctx.lineWidth = 1
  ctx.strokeRect(
    footX - pillarWidth / 2,
    footY - pillarHeight,
    pillarWidth,
    pillarHeight,
  )
  ctx.fillStyle = '#a08d67'
  ctx.fillRect(
    footX - pillarWidth / 2 - 1 * scale,
    footY - pillarHeight - 4 * scale,
    pillarWidth + 2 * scale,
    5 * scale,
  )
}

function paintDoorFace(
  ctx: CanvasRenderingContext2D,
  frame: GateFrame,
  damaged: boolean,
): void {
  const { leftX, leftY, rightX, rightY, deltaX, deltaY, scale } = frame
  const { depth, gateHeight } = frame
  ctx.fillStyle = damaged ? '#4e2e16' : '#623b1c'
  ctx.beginPath()
  ctx.moveTo(leftX, leftY)
  ctx.lineTo(rightX, rightY)
  ctx.lineTo(rightX, rightY - gateHeight)
  ctx.lineTo(leftX, leftY - gateHeight)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = '#291609'
  ctx.lineWidth = Math.max(1, scale)
  for (let plank = 1; plank < 6; plank++) {
    const fraction = plank / 6
    ctx.beginPath()
    ctx.moveTo(leftX + deltaX * fraction, leftY + deltaY * fraction)
    ctx.lineTo(
      leftX + deltaX * fraction,
      leftY + deltaY * fraction - gateHeight,
    )
    ctx.stroke()
  }

  ctx.strokeStyle = '#8e99a2'
  ctx.lineWidth = Math.max(1.5, 2.2 * scale)
  for (const band of [0.28, 0.72]) {
    const offsetY = -gateHeight * band
    ctx.beginPath()
    ctx.moveTo(leftX, leftY + offsetY)
    ctx.lineTo(rightX, rightY + offsetY)
    ctx.stroke()
  }

  ctx.fillStyle = '#8b7857'
  ctx.beginPath()
  ctx.moveTo(leftX, leftY - gateHeight)
  ctx.lineTo(rightX, rightY - gateHeight)
  ctx.lineTo(rightX, rightY - gateHeight - depth * 0.75)
  ctx.lineTo(leftX, leftY - gateHeight - depth * 0.75)
  ctx.closePath()
  ctx.fill()
}

function paintDoorChains(
  ctx: CanvasRenderingContext2D,
  frame: GateFrame,
  damaged: boolean,
): void {
  const { leftX, leftY, rightX, rightY, deltaX, deltaY, scale } = frame
  const { gateHeight, pillarHeight } = frame
  ctx.strokeStyle = '#aeb7be'
  ctx.lineWidth = Math.max(1, 1.2 * scale)
  ctx.beginPath()
  ctx.moveTo(leftX + 2 * scale, leftY - pillarHeight + 3 * scale)
  ctx.lineTo(leftX + deltaX * 0.18, leftY + deltaY * 0.18 - gateHeight * 0.55)
  ctx.stroke()
  if (!damaged) {
    ctx.beginPath()
    ctx.moveTo(rightX - 2 * scale, rightY - pillarHeight + 3 * scale)
    ctx.lineTo(leftX + deltaX * 0.82, leftY + deltaY * 0.82 - gateHeight * 0.55)
    ctx.stroke()

    return
  }

  ctx.strokeStyle = '#140a04'
  ctx.lineWidth = Math.max(1.8, 2.4 * scale)
  ctx.beginPath()
  ctx.moveTo(leftX + deltaX * 0.25, leftY + deltaY * 0.25 - gateHeight * 0.88)
  ctx.lineTo(leftX + deltaX * 0.48, leftY + deltaY * 0.48 - gateHeight * 0.5)
  ctx.lineTo(leftX + deltaX * 0.36, leftY + deltaY * 0.36 - gateHeight * 0.15)
  ctx.moveTo(leftX + deltaX * 0.72, leftY + deltaY * 0.72 - gateHeight * 0.78)
  ctx.lineTo(leftX + deltaX * 0.55, leftY + deltaY * 0.55 - gateHeight * 0.32)
  ctx.stroke()
}

function paintLoweredChains(
  ctx: CanvasRenderingContext2D,
  frame: GateFrame,
): void {
  const { leftX, leftY, rightX, rightY, deltaX, deltaY, scale } = frame
  const { pillarHeight } = frame
  const length = 26 * scale
  ctx.strokeStyle = '#aeb7be'
  ctx.lineWidth = Math.max(1, 1.2 * scale)
  ctx.beginPath()
  ctx.moveTo(leftX + 2 * scale, leftY - pillarHeight + 4 * scale)
  ctx.lineTo(leftX + deltaX * 0.1, leftY + deltaY * 0.1 + length * 0.85)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(rightX - 2 * scale, rightY - pillarHeight + 4 * scale)
  ctx.lineTo(leftX + deltaX * 0.9, leftY + deltaY * 0.9 + length * 0.85)
  ctx.stroke()
}

export function paintVerticalGate(
  ctx: CanvasRenderingContext2D,
  gate: ProjectedCell,
  cells: readonly ProjectedCell[],
  scale: number,
  height: number,
  depth: number,
): void {
  const frame = gateFrame(gate, cells, scale, height, depth)
  const destroyed = isBreached(gate)
  const opened = !destroyed && gate.kind === 0
  const damaged = gate.wallState === 1
  if (destroyed || opened) paintBridge(ctx, frame, destroyed)

  paintPillar(ctx, frame, frame.leftX, frame.leftY)
  paintPillar(ctx, frame, frame.rightX, frame.rightY)
  if (opened) paintLoweredChains(ctx, frame)
  else if (!destroyed) {
    paintDoorFace(ctx, frame, damaged)
    paintDoorChains(ctx, frame, damaged)
  }
}

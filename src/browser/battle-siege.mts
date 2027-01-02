import { isBreached, paintVerticalGate } from './battle-siege-gate.mjs'
import type { ProjectedCell } from './battle-siege-gate.mjs'
import type { BattleCell, BattlePoint } from './battle-state.mjs'

import type {
  SiegeBrush,
  TowerBrush,
  SiegeCell,
  CellState,
  PickerState,
} from './battle-siege.types.mts'

export type SiegeTarget<Cell extends SiegeCell = BattleCell> = Cell & {
  readonly enemy: true
  readonly name: string
  readonly count: ''
  readonly siege: true
}

export interface FortificationPiece {
  readonly index: number
  readonly x?: number
  readonly y?: number
  readonly w: number
  readonly h: number
}

export type CellProjection<Cell extends SiegeCell = BattleCell> = (
  cell: Cell,
) => BattlePoint

const towerParts: readonly (readonly [piece: number, wallPart: number])[] = [
  [2, 0],
  [3, 1],
  [8, 6],
]

export function siegeTargets<Cell extends SiegeCell = BattleCell>(
  state: CellState<Cell>,
): SiegeTarget<Cell>[] {
  return (state.battleCells || [])
    .filter((cell) => cell.siegeTarget && cell.actionLabel === 'Attack')
    .map<SiegeTarget<Cell>>((cell, index) => ({
      ...cell,
      enemy: true,
      name: 'Wall section ' + (index + 1),
      count: '',
      siege: true,
    }))
}

export function siegePickerTargets<Unit, Cell extends SiegeCell = BattleCell>(
  state: PickerState<Cell>,
  units: readonly Unit[],
  { allies = false }: { readonly allies?: boolean } = {},
): readonly (Unit | SiegeTarget<Cell>)[] {
  const walls =
    allies || state.spellTargeting || state.creatureSpellTargeting
      ? []
      : siegeTargets(state)
  if (!walls.length) return units

  return state.activeUnit?.key === 'core:catapult'
    ? walls
    : [...units, ...walls]
}

export function paintSiegeTargets<Cell extends SiegeCell = BattleCell>(
  ctx: SiegeBrush,
  state: CellState<Cell>,
  project: CellProjection<Cell>,
): void {
  for (const target of siegeTargets(state)) {
    const center = project(target)
    ctx.save()
    ctx.strokeStyle = '#05090c'
    ctx.lineWidth = 6
    ctx.beginPath()
    ctx.arc(center.x, center.y, 11, 0, Math.PI * 2)
    ctx.stroke()
    ctx.strokeStyle = '#ff7465'
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(center.x - 16, center.y)
    ctx.lineTo(center.x + 16, center.y)
    ctx.moveTo(center.x, center.y - 16)
    ctx.lineTo(center.x, center.y + 16)
    ctx.stroke()
    ctx.restore()
  }
}

function paintMasonry(
  ctx: SiegeBrush,
  origin: BattlePoint,
  deltaX: number,
  deltaY: number,
  height: number,
): void {
  ctx.strokeStyle = '#b39b72'
  ctx.lineWidth = 1
  for (let row = 0; row < 3; row++) {
    const offsetY = -height + (row * height) / 3
    ctx.beginPath()
    ctx.moveTo(origin.x, origin.y + offsetY)
    ctx.lineTo(origin.x + deltaX, origin.y + deltaY + offsetY)
    ctx.stroke()
    for (let along = (row % 2) * 0.16; along < 1; along += 0.33) {
      ctx.beginPath()
      ctx.moveTo(origin.x + deltaX * along, origin.y + deltaY * along + offsetY)
      ctx.lineTo(
        origin.x + deltaX * along,
        origin.y + deltaY * along + offsetY + height / 3,
      )
      ctx.stroke()
    }
  }
}

function paintWall(
  ctx: SiegeBrush,
  start: ProjectedCell,
  end: ProjectedCell,
  scale: number,
  height: number,
  depth: number,
): void {
  if (
    isBreached(start) ||
    isBreached(end) ||
    start.wallPart === 7 ||
    end.wallPart === 7
  )
    return

  const origin = start.projected
  const deltaX = end.projected.x - origin.x
  const deltaY = end.projected.y - origin.y
  if (Math.hypot(deltaX, deltaY) > 85 * scale) return

  ctx.fillStyle = '#2b221b'
  ctx.beginPath()
  ctx.moveTo(origin.x, origin.y)
  ctx.lineTo(origin.x + deltaX, origin.y + deltaY)
  ctx.lineTo(origin.x + deltaX, origin.y + deltaY - height)
  ctx.lineTo(origin.x, origin.y - height)
  ctx.closePath()
  ctx.fill()
  paintMasonry(ctx, origin, deltaX, deltaY, height)
  ctx.fillStyle = '#8b7857'
  ctx.beginPath()
  ctx.moveTo(origin.x, origin.y - height)
  ctx.lineTo(origin.x + deltaX, origin.y + deltaY - height)
  ctx.lineTo(origin.x + deltaX, origin.y + deltaY - height - depth)
  ctx.lineTo(origin.x, origin.y - height - depth)
  ctx.closePath()
  ctx.fill()
  for (let along = 0; along < 1; along += 0.2) {
    ctx.fillStyle = '#a08d67'
    ctx.fillRect(
      origin.x + deltaX * along,
      origin.y + deltaY * along - height - depth - 5 * scale,
      7 * scale,
      8 * scale,
    )
  }
}

export function paintVerticalFortifications<
  Cell extends SiegeCell = BattleCell,
  Atlas extends object = CanvasImageSource,
>(
  ctx: TowerBrush<Atlas>,
  state: CellState<Cell>,
  project: CellProjection<Cell>,
  scale: number,
  atlas: Atlas | null | undefined,
  pieces: readonly FortificationPiece[],
): void {
  const cells = (state.battleCells || [])
    .filter((cell) => cell.siegeWall)
    .map((cell): ProjectedCell => ({ ...cell, projected: project(cell) }))
    .sort((first, second) => first.projected.x - second.projected.x)
  const [first, ...rest] = cells
  if (!first) return

  const height = 25 * scale
  const depth = 9 * scale
  ctx.save()
  let previous = first
  for (const cell of rest) {
    paintWall(ctx, previous, cell, scale, height, depth)
    previous = cell
  }

  const gate = cells.find((cell) => cell.wallPart === 7)
  if (gate) paintVerticalGate(ctx, gate, cells, scale, height, depth)

  if (atlas)
    for (const [index, part] of towerParts) {
      const piece = pieces.find((candidate) => candidate.index === index)
      const tower = cells.find((cell) => cell.wallPart === part)
      if (!piece || !tower) continue

      const size =
        (Math.min(125, Math.max(piece.w, piece.h)) * scale * 256) / 248
      ctx.drawImage(
        atlas,
        (index % 4) * 256,
        Math.floor(index / 4) * 256,
        256,
        256,
        tower.projected.x - size / 2,
        tower.projected.y - size * 0.85,
        size,
        size,
      )
    }

  ctx.restore()
}

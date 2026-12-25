import { BATTLE_HEX_VERTICES } from './battle-scene.mjs'
import type { BattleCell, BattleState } from './battle-state.mjs'
import type { VerticalProjection } from './battle-vertical-geometry.mjs'
import { required } from './required-value.mjs'

type Project = VerticalProjection['project']

interface GridLayer {
  readonly canvas: HTMLCanvasElement
  readonly key: string
  readonly signature: string
}

export function traceCell(
  ctx: CanvasRenderingContext2D,
  cell: BattleCell,
  project: Project,
) {
  ctx.beginPath()
  for (const [index, [shiftX, shiftY]] of BATTLE_HEX_VERTICES.entries()) {
    const point = project({ x: cell.x + shiftX, y: cell.y + shiftY })
    if (index) ctx.lineTo(point.x, point.y)
    else ctx.moveTo(point.x, point.y)
  }

  ctx.closePath()
}

function drawCells(
  ctx: CanvasRenderingContext2D,
  cells: readonly BattleCell[],
  occupied: ReadonlySet<number>,
  project: Project,
) {
  for (const cell of cells) {
    traceCell(ctx, cell, project)
    const reachable = cell.reachable && !occupied.has(cell.hex)
    ctx.fillStyle = reachable ? '#f7d77430' : '#00000008'
    ctx.fill()
    ctx.strokeStyle = reachable ? '#ffe082' : '#e6d89975'
    ctx.lineWidth = reachable ? 1.5 : 0.7
    ctx.stroke()
  }
}

export function createVerticalGrid() {
  let layer: GridLayer | null = null
  let knownCells: BattleState['battleCells']
  let knownUnits: BattleState['battleUnits']
  let signature = ''

  return {
    reset() {
      layer = null
      knownCells = undefined
      knownUnits = undefined
    },
    paint(
      ctx: CanvasRenderingContext2D,
      width: number,
      height: number,
      state: BattleState,
      project: Project,
    ) {
      const cells = state.battleCells || []
      const units = state.battleUnits || []
      const occupied = new Set(units.flatMap((unit) => unit.occupied || []))
      const page = ctx.canvas?.ownerDocument
      if (!page) {
        drawCells(ctx, cells, occupied, project)

        return
      }

      if (cells !== knownCells || units !== knownUnits) {
        signature = JSON.stringify([
          cells.map((cell) => [cell.hex, cell.x, cell.y, !!cell.reachable]),
          [...occupied].sort((first, second) => first - second),
        ])
        knownCells = cells
        knownUnits = units
      }

      const density = ctx.getTransform()
      const pixelWidth = Math.max(1, Math.round(width * density.a))
      const pixelHeight = Math.max(1, Math.round(height * density.d))
      const key = [width, height, pixelWidth, pixelHeight].join(':')
      if (!layer || layer.key !== key || layer.signature !== signature) {
        const canvas = layer?.canvas || page.createElement('canvas')
        if (canvas.width !== pixelWidth) canvas.width = pixelWidth

        if (canvas.height !== pixelHeight) canvas.height = pixelHeight

        const target = required(canvas.getContext('2d'), 'battle grid canvas')
        target.setTransform(density.a, 0, 0, density.d, 0, 0)
        target.clearRect(0, 0, width, height)
        drawCells(target, cells, occupied, project)
        layer = { canvas, key, signature }
      }

      ctx.drawImage(layer.canvas, 0, 0, width, height)
    },
  }
}

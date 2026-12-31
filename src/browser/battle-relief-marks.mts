import { createVerticalGrid, traceCell } from './battle-vertical-grid.mjs'
import { paintSelection } from './battle-vertical-marks.mjs'
import { required } from './required-value.mjs'
import type { BattleReliefMarks } from './battle-relief.types.mjs'
import type { BattlePoint, BattleState } from './battle-state.mjs'
import type { LivePicture } from './relief/contracts/battle.types.mjs'

const FIELD = { width: 800, height: 600 }
const SHARPNESS = 2
const ACTIVE_FILL = '#6fe3ff66'
const ACTIVE_EDGE = '#d5f8ff'
const ACTIVE_OUTLINE = '#0b2a33'
const ACTIVE_WIDTHS = { outline: 5, edge: 2.5 }

function samePlace(point: BattlePoint): BattlePoint {
  return point
}

function paintActiveCells(
  brush: CanvasRenderingContext2D,
  { battleCells = [], battleUnits = [], activeStack }: BattleState,
): void {
  const active = battleUnits.find(({ stackId }) => stackId === activeStack)
  const occupied = new Set(active?.occupied)
  const cells = battleCells.filter(({ hex: cell }) => occupied.has(cell))

  for (const cell of cells) {
    traceCell(brush, cell, samePlace)
    brush.fillStyle = ACTIVE_FILL
    brush.fill()
    brush.strokeStyle = ACTIVE_OUTLINE
    brush.lineWidth = ACTIVE_WIDTHS.outline
    brush.stroke()
    brush.strokeStyle = ACTIVE_EDGE
    brush.lineWidth = ACTIVE_WIDTHS.edge
    brush.stroke()
  }
}

function signatureOf(
  { battleCells, battleUnits, activeStack }: BattleState,
  selected: BattlePoint | null | undefined,
): string {
  const cells = battleCells?.map(({ hex: cell, reachable }) => [
    cell,
    reachable,
  ])
  const units = battleUnits?.map(({ stackId, occupied, enemy }) => [
    stackId,
    occupied,
    enemy,
  ])

  return JSON.stringify([cells, units, activeStack, selected])
}

export function createBattleReliefMarks(): BattleReliefMarks {
  const canvas = document.createElement('canvas')
  const grid = createVerticalGrid()
  let version = ''
  let shownState: BattleState | undefined
  let shownPoint: BattlePoint | null | undefined

  canvas.width = FIELD.width * SHARPNESS
  canvas.height = FIELD.height * SHARPNESS

  function paint(
    state: BattleState,
    selected: BattlePoint | null | undefined,
  ): void {
    const brush = required(canvas.getContext('2d'), 'battle marks canvas')
    const { width, height } = FIELD

    brush.setTransform(SHARPNESS, 0, 0, SHARPNESS, 0, 0)
    brush.clearRect(0, 0, width, height)
    grid.paint(brush, width, height, state, samePlace)
    paintActiveCells(brush, state)
    paintSelection(brush, state, selected, samePlace)
  }

  return (state, selected): LivePicture => {
    if (state !== shownState || selected !== shownPoint) {
      const next = signatureOf(state, selected)

      shownState = state
      shownPoint = selected

      if (next !== version) {
        version = next
        paint(state, selected)
      }
    }

    return { picture: canvas, version }
  }
}

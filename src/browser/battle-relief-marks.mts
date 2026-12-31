import { createVerticalGrid, traceCell } from './battle-vertical-grid.mjs'
import { paintSelection } from './battle-vertical-marks.mjs'
import { chosenSide } from './battle-duel.mjs'
import { required } from './required-value.mjs'
import type { BattleReliefMarks } from './battle-relief.types.mjs'
import type { BattleAim, CellPaint } from './battle-aim.types.mjs'
import type { BattleCell, BattlePoint, BattleState } from './battle-state.mjs'
import type { LivePicture } from './relief/contracts/battle.types.mjs'

const FIELD = { width: 800, height: 600 }
const SHARPNESS = 2
const EDGE_WIDTHS = { outline: 5, edge: 2.5 }
const ACTIVE: CellPaint = {
  fill: '#6fe3ff66',
  edge: '#d5f8ff',
  outline: '#0b2a33',
}
const POSSIBLE: CellPaint = {
  fill: '#ffd75a88',
  edge: '#fff0b0',
  outline: '#3a2600',
}
const TARGETED: CellPaint = {
  fill: '#ff3c2a88',
  edge: '#ff9a8a',
  outline: '#3a0500',
}

function samePlace(point: BattlePoint): BattlePoint {
  return point
}

function paintCell(
  brush: CanvasRenderingContext2D,
  cell: BattleCell,
  { fill, edge, outline }: CellPaint,
): void {
  traceCell(brush, cell, samePlace)
  brush.fillStyle = fill
  brush.fill()
  brush.strokeStyle = outline
  brush.lineWidth = EDGE_WIDTHS.outline
  brush.stroke()
  brush.strokeStyle = edge
  brush.lineWidth = EDGE_WIDTHS.edge
  brush.stroke()
}

function paintAim(
  brush: CanvasRenderingContext2D,
  { battleCells = [] }: BattleState,
  duel: BattleAim,
): void {
  const struck = new Set(duel.target.occupied)
  const chosen = chosenSide(duel)

  for (const { cells } of duel.sides) {
    for (const cell of cells) {
      paintCell(brush, cell, POSSIBLE)
    }
  }

  const targets = battleCells.filter(({ hex: place }) => struck.has(place))

  for (const cell of targets) {
    paintCell(brush, cell, TARGETED)
  }

  for (const cell of chosen?.cells ?? []) {
    paintCell(brush, cell, ACTIVE)
  }
}

function paintActiveCells(
  brush: CanvasRenderingContext2D,
  { battleCells = [], battleUnits = [], activeStack }: BattleState,
): void {
  const active = battleUnits.find(({ stackId }) => stackId === activeStack)
  const occupied = new Set(active?.occupied)
  const cells = battleCells.filter(({ hex: cell }) => occupied.has(cell))

  for (const cell of cells) {
    paintCell(brush, cell, ACTIVE)
  }
}

function signatureOf(
  { battleCells, battleUnits, activeStack }: BattleState,
  selected: BattlePoint | null | undefined,
  duel: BattleAim | undefined,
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
  const sides = duel?.sides.map(({ place }) => place)

  return JSON.stringify([
    cells,
    units,
    activeStack,
    selected,
    sides,
    duel?.rank,
  ])
}

export function createBattleReliefMarks(): BattleReliefMarks {
  const canvas = document.createElement('canvas')
  const grid = createVerticalGrid()
  let version = ''
  let shownState: BattleState | undefined
  let shownPoint: BattlePoint | null | undefined
  let shownAim: BattleAim | undefined

  canvas.width = FIELD.width * SHARPNESS
  canvas.height = FIELD.height * SHARPNESS

  function paint(
    state: BattleState,
    selected: BattlePoint | null | undefined,
    duel: BattleAim | undefined,
  ): void {
    const brush = required(canvas.getContext('2d'), 'battle marks canvas')
    const { width, height } = FIELD

    brush.setTransform(SHARPNESS, 0, 0, SHARPNESS, 0, 0)
    brush.clearRect(0, 0, width, height)
    grid.paint(brush, width, height, state, samePlace)
    paintActiveCells(brush, state)

    if (duel) {
      paintAim(brush, state, duel)
    } else {
      paintSelection(brush, state, selected, samePlace)
    }
  }

  return (state, selected, duel): LivePicture => {
    const isSameField = state === shownState && selected === shownPoint

    if (!isSameField || duel !== shownAim) {
      const next = signatureOf(state, selected, duel)

      shownState = state
      shownPoint = selected
      shownAim = duel

      if (next !== version) {
        version = next
        paint(state, selected, duel)
      }
    }

    return { picture: canvas, version }
  }
}

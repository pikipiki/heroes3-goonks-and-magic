import { createVerticalGrid, traceCell } from './battle-vertical-grid.mjs'
import { paintSelection } from './battle-vertical-marks.mjs'
import { chosenSide } from './battle-duel.mjs'
import { required } from './required-value.mjs'
const FIELD = { width: 800, height: 600 }
const SHARPNESS = 2
const EDGE_WIDTHS = { outline: 5, edge: 2.5 }
const ACTIVE = {
  fill: '#6fe3ff66',
  edge: '#d5f8ff',
  outline: '#0b2a33',
}
const POSSIBLE = {
  fill: '#ffd75a88',
  edge: '#fff0b0',
  outline: '#3a2600',
}
const TARGETED = {
  fill: '#ff3c2a88',
  edge: '#ff9a8a',
  outline: '#3a0500',
}
function samePlace(point) {
  return point
}
function paintCell(brush, cell, { fill, edge, outline }) {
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
function paintAim(brush, { battleCells = [] }, duel) {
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
  brush,
  { battleCells = [], battleUnits = [], activeStack },
) {
  const active = battleUnits.find(({ stackId }) => stackId === activeStack)
  const occupied = new Set(active?.occupied)
  const cells = battleCells.filter(({ hex: cell }) => occupied.has(cell))
  for (const cell of cells) {
    paintCell(brush, cell, ACTIVE)
  }
}
function signatureOf(
  { battleCells, battleUnits, activeStack },
  selected,
  duel,
) {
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
export function createBattleReliefMarks() {
  const canvas = document.createElement('canvas')
  const grid = createVerticalGrid()
  let version = ''
  let shownState
  let shownPoint
  let shownAim
  canvas.width = FIELD.width * SHARPNESS
  canvas.height = FIELD.height * SHARPNESS
  function paint(state, selected, duel) {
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
  return (state, selected, duel) => {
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

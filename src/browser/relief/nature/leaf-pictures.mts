import { FULL_TURN } from './seeded-chance.mjs'
import { grey, MATERIAL_SIZE } from './paper.mjs'
import type { Chance } from './nature.types.mjs'
import type { Leaf } from './material-pictures.types.mjs'

const HALF = MATERIAL_SIZE / 2
const LEAF_LIGHT = 1.22
const LEAF_SHADE = 0.66
const LEAVES = {
  count: 150,
  spread: 96,
  darkest: 105,
  lighter: 120,
  sway: 25,
  least: 24,
  most: 38,
  thin: 8,
  wide: 13,
}
const NEEDLES = {
  rows: 7,
  apart: 9,
  count: 46,
  start: 8,
  length: 215,
  taper: 0.75,
  breadth: 84,
  darkest: 100,
  lighter: 14,
  sway: 50,
  thin: 2.5,
  wide: 4.5,
  rowMiddle: 3,
  near: { least: 0.45, most: 0.7 },
  aside: { least: 0.5, most: 1.25 },
}
const PALM = {
  count: 60,
  start: 6,
  length: 215,
  leaf: 118,
  from: 0.35,
  curve: 2.6,
  least: 0.75,
  most: 1.05,
  breadth: 8,
  darkest: 130,
  lightest: 230,
}
const STEMS = {
  needles: { level: 80, until: 236 },
  palm: { level: 210, until: 240 },
  width: 6,
}

function drawLeaf(
  paper: CanvasRenderingContext2D,
  { across, down, turn, length, breadth, level }: Leaf,
): void {
  const shine = paper.createLinearGradient(0, -breadth, 0, breadth)

  shine.addColorStop(0, grey(level * LEAF_LIGHT))
  shine.addColorStop(1 / 2, grey(level))
  shine.addColorStop(1, grey(level * LEAF_SHADE))
  paper.save()
  paper.translate(across, down)
  paper.rotate(turn)
  paper.fillStyle = shine
  paper.beginPath()
  paper.moveTo(0, 0)
  paper.quadraticCurveTo(length / 2, -breadth, length, 0)
  paper.quadraticCurveTo(length / 2, breadth, 0, 0)
  paper.fill()
  paper.restore()
}

function drawStem(
  paper: CanvasRenderingContext2D,
  { level, until }: { readonly level: number; readonly until: number },
): void {
  paper.strokeStyle = grey(level)
  paper.lineWidth = STEMS.width
  paper.beginPath()
  paper.moveTo(0, HALF)
  paper.lineTo(until, HALF)
  paper.stroke()
}

export function drawLeaves(
  paper: CanvasRenderingContext2D,
  chance: Chance,
): void {
  const { count, spread, darkest, lighter, sway } = LEAVES

  for (let index = 0; index < count; index += 1) {
    const turn = chance(0, FULL_TURN)
    const away = Math.sqrt(chance()) * spread
    const level = darkest + (lighter * index) / count + chance(-sway, sway)

    drawLeaf(paper, {
      across: HALF + Math.cos(turn) * away,
      down: HALF + Math.sin(turn) * away,
      turn: turn + chance(-1, 1),
      length: chance(LEAVES.least, LEAVES.most),
      breadth: chance(LEAVES.thin, LEAVES.wide),
      level,
    })
  }
}

export function drawNeedles(
  paper: CanvasRenderingContext2D,
  chance: Chance,
): void {
  const { near, aside, count, darkest, lighter, sway } = NEEDLES

  for (let line = 0; line < NEEDLES.rows; line += 1) {
    const start = HALF + (line - NEEDLES.rowMiddle) * NEEDLES.apart

    for (let index = 0; index < count; index += 1) {
      const share = index / count
      const across = NEEDLES.start + share * NEEDLES.length
      const breadth = (1 - share * NEEDLES.taper) * NEEDLES.breadth
      const side = index % 2 === 0 ? -1 : 1
      const level = darkest + line * lighter + chance(0, sway)

      paper.strokeStyle = grey(level)
      paper.lineWidth = chance(NEEDLES.thin, NEEDLES.wide)
      paper.beginPath()
      paper.moveTo(across, start + (HALF - start) * share)
      paper.lineTo(
        across + breadth * chance(near.least, near.most),
        HALF + (side * breadth * chance(aside.least, aside.most)) / 2,
      )
      paper.stroke()
    }
  }

  drawStem(paper, STEMS.needles)
}

export function drawPalmLeaf(
  paper: CanvasRenderingContext2D,
  chance: Chance,
): void {
  const { count, start, length, leaf, from, curve, breadth } = PALM

  for (let index = 0; index < count; index += 1) {
    const share = index / count
    const side = index % 2 === 0 ? -1 : 1

    drawLeaf(paper, {
      across: start + share * length,
      down: HALF,
      turn: side * chance(PALM.least, PALM.most),
      length: leaf * Math.sin(from + share * curve),
      breadth,
      level: chance(PALM.darkest, PALM.lightest),
    })
  }

  drawStem(paper, STEMS.palm)
}

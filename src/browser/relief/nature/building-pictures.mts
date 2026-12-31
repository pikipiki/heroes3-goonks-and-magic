import { fill, grey, MATERIAL_SIZE as SIZE, speckle } from './paper.mjs'
import { FULL_TURN } from './seeded-chance.mjs'
import type { Chance } from './nature.types.mjs'
import type { Specks } from './material-pictures.types.mjs'

const HALF = SIZE / 2
const LARGEST = 255
const GRAIN: Specks = { least: 1, most: 9, opacity: 0.17, darkest: 20 }
const BRICKS = {
  level: 112,
  rows: 8,
  columns: 4,
  breadth: 64,
  height: 32,
  joint: 2.5,
  shownBreadth: 59,
  shownHeight: 27,
  darkest: 150,
  lightest: 212,
  shine: { opacity: 0.22, height: 4 },
  shade: { opacity: 0.25, below: 22, height: 5 },
  specks: 1800,
}
const TILES = {
  level: 60,
  rows: 8,
  columns: 9,
  size: 32,
  raised: 8,
  darkest: 125,
  lightest: 225,
  upperShare: 0.55,
  fade: 40,
  edge: 1,
  straight: 26,
  point: 46,
  specks: 900,
}
const PLANKS = {
  level: 60,
  count: 8,
  breadth: 32,
  joint: 1.5,
  darkest: 130,
  lightest: 210,
  veins: 9,
  vein: { darkest: 40, lightest: 110, opacity: 0.35 },
  inset: 3,
  thin: 1,
  wide: 2.5,
  shortest: 30,
  longest: 160,
  specks: 700,
}
const WINDOW = {
  frame: { level: 70, left: 40, right: 216, shoulder: 100, peak: -40 },
  glass: { level: 255, left: 66, right: 190, shoulder: 106, peak: 4 },
  sill: 240,
  bars: { level: 60, breadth: 14, top: 20, tall: 225 },
  cross: { left: 60, top: 130, breadth: 136, height: 12 },
}
const COBBLES = {
  level: 70,
  count: 6,
  darkest: 130,
  lightest: 215,
  share: 0.43,
  specks: 1200,
}
const WATER_LEVEL = 128

export function drawBricks(
  paper: CanvasRenderingContext2D,
  chance: Chance,
): void {
  const { breadth, height, joint, shine, shade } = BRICKS

  function layStone(across: number, down: number, level: number): void {
    const left = across + joint
    const upper = down + joint

    paper.fillStyle = grey(level)
    paper.fillRect(left, upper, BRICKS.shownBreadth, BRICKS.shownHeight)
    paper.fillStyle = grey(LARGEST, shine.opacity)
    paper.fillRect(left, upper, BRICKS.shownBreadth, shine.height)
    paper.fillStyle = grey(0, shade.opacity)
    paper.fillRect(left, upper + shade.below, BRICKS.shownBreadth, shade.height)
  }

  fill(paper, BRICKS.level)

  for (let course = 0; course < BRICKS.rows; course += 1) {
    for (let column = 0; column < BRICKS.columns; column += 1) {
      const level = chance(BRICKS.darkest, BRICKS.lightest)
      const across = column * breadth + (course % 2 ? breadth / 2 : 0)

      layStone(across, course * height, level)
      layStone(across - SIZE, course * height, level)
    }
  }

  speckle(paper, chance, BRICKS.specks, GRAIN)
}

export function drawTiles(
  paper: CanvasRenderingContext2D,
  chance: Chance,
): void {
  const { size, raised, edge, straight, point, fade, upperShare } = TILES

  fill(paper, TILES.level)

  for (let course = TILES.rows; course >= 0; course -= 1) {
    for (let column = -1; column < TILES.columns; column += 1) {
      const left = column * size + (course % 2 ? size / 2 : 0)
      const upper = course * size - raised
      const level = chance(TILES.darkest, TILES.lightest)
      const paint = paper.createLinearGradient(0, upper, 0, upper + fade)

      paint.addColorStop(0, grey(level * upperShare))
      paint.addColorStop(1, grey(level))
      paper.fillStyle = paint
      paper.beginPath()
      paper.moveTo(left + edge, upper)
      paper.lineTo(left + size - edge, upper)
      paper.lineTo(left + size - edge, upper + straight)
      paper.quadraticCurveTo(
        left + size / 2,
        upper + point,
        left + edge,
        upper + straight,
      )
      paper.fill()
    }
  }

  speckle(paper, chance, TILES.specks, GRAIN)
}

export function drawPlanks(
  paper: CanvasRenderingContext2D,
  chance: Chance,
): void {
  const { breadth, joint, vein, inset } = PLANKS

  fill(paper, PLANKS.level)

  for (let plank = 0; plank < PLANKS.count; plank += 1) {
    const left = plank * breadth

    paper.fillStyle = grey(chance(PLANKS.darkest, PLANKS.lightest))
    paper.fillRect(left + joint, 0, breadth - joint * 2, SIZE)

    for (let index = 0; index < PLANKS.veins; index += 1) {
      paper.fillStyle = grey(chance(vein.darkest, vein.lightest), vein.opacity)
      paper.fillRect(
        left + chance(inset, breadth - inset),
        chance(0, SIZE),
        chance(PLANKS.thin, PLANKS.wide),
        chance(PLANKS.shortest, PLANKS.longest),
      )
    }
  }

  speckle(paper, chance, PLANKS.specks, GRAIN)
}

function drawPane(
  paper: CanvasRenderingContext2D,
  { level, left, right, shoulder, peak }: typeof WINDOW.frame,
  foot: number,
): void {
  paper.fillStyle = grey(level)
  paper.beginPath()
  paper.moveTo(left, foot)
  paper.lineTo(left, shoulder)
  paper.quadraticCurveTo(HALF, peak, right, shoulder)
  paper.lineTo(right, foot)
  paper.fill()
}

export function drawWindow(paper: CanvasRenderingContext2D): void {
  const { frame, glass, sill, bars, cross } = WINDOW

  drawPane(paper, frame, SIZE)
  drawPane(paper, glass, sill)
  paper.fillStyle = grey(bars.level)
  paper.fillRect(HALF - bars.breadth / 2, bars.top, bars.breadth, bars.tall)
  paper.fillRect(cross.left, cross.top, cross.breadth, cross.height)
}

export function drawCobbles(
  paper: CanvasRenderingContext2D,
  chance: Chance,
): void {
  const { count, share } = COBBLES
  const size = SIZE / count

  function layStone(across: number, down: number, level: number): void {
    paper.fillStyle = grey(level)
    paper.beginPath()
    paper.ellipse(
      across + size / 2,
      down + size / 2,
      size * share,
      size * share,
      0,
      0,
      FULL_TURN,
    )
    paper.fill()
  }

  fill(paper, COBBLES.level)

  for (let course = 0; course < count; course += 1) {
    for (let column = 0; column < count; column += 1) {
      const level = chance(COBBLES.darkest, COBBLES.lightest)
      const across = column * size + (course % 2 ? size / 2 : 0)

      layStone(across, course * size, level)
      layStone(across - SIZE, course * size, level)
    }
  }

  speckle(paper, chance, COBBLES.specks, GRAIN)
}

export function drawWater(paper: CanvasRenderingContext2D): void {
  fill(paper, WATER_LEVEL)
}

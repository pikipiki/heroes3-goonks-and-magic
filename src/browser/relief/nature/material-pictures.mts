import { createChance, FULL_TURN } from './seeded-chance.mjs'
import { drawLeaves, drawNeedles, drawPalmLeaf } from './leaf-pictures.mjs'
import { fill, grey, MATERIAL_SIZE as SIZE } from './paper.mjs'
import type { Chance, LandMaterial } from './nature.types.mjs'
import type { DrawMaterial } from './material-pictures.types.mjs'

const HALF = SIZE / 2
const FIRST_SEED = 5
const LARGEST = 255
const BARK = {
  level: 150,
  lines: 130,
  darkest: 40,
  lightest: 215,
  opacity: 0.6,
  thin: 2,
  wide: 7,
  stride: 32,
  sway: 6,
}
const ROCK = {
  level: 170,
  specks: 900,
  cracks: 26,
  parts: 7,
  stride: 15,
  sway: 0.9,
  crack: 45,
  opacity: 0.5,
  thin: 1,
  wide: 3.4,
}
const SPECK = { least: 4, most: 26, opacity: 0.16, darkest: 60 }
const GRASS = {
  blades: 46,
  spread: 46,
  spray: 62,
  sway: 0.3,
  least: 120,
  most: 235,
  darkest: 110,
  lightest: 240,
  foot: 6,
  knee: 0.6,
  tipLow: 4,
  tipHigh: 26,
}
const REED = {
  stems: 20,
  spread: 70,
  least: 130,
  most: 235,
  sway: 24,
  darkest: 120,
  lightest: 220,
  thin: 4,
  wide: 7,
  knee: 0.6,
  every: 3,
  head: 75,
  headWidth: 13,
  headLength: 32,
}
const PLAIN = { level: 205, specks: 200 }

function speckle(
  paper: CanvasRenderingContext2D,
  chance: Chance,
  count: number,
): void {
  const { least, most, opacity, darkest } = SPECK

  for (let index = 0; index < count; index += 1) {
    const radius = chance(least, most)

    paper.fillStyle = grey(chance(darkest, LARGEST), opacity)
    paper.beginPath()
    paper.ellipse(
      chance(0, SIZE),
      chance(0, SIZE),
      radius,
      radius * chance(1 / 2, 1),
      chance(0, Math.PI),
      0,
      FULL_TURN,
    )
    paper.fill()
  }
}

function drawBark(paper: CanvasRenderingContext2D, chance: Chance): void {
  const { lines, darkest, lightest, opacity, stride, sway } = BARK

  fill(paper, BARK.level)

  for (let index = 0; index < lines; index += 1) {
    const across = chance(0, SIZE)

    paper.strokeStyle = grey(chance(darkest, lightest), opacity)
    paper.lineWidth = chance(BARK.thin, BARK.wide)
    paper.beginPath()
    paper.moveTo(across, 0)

    for (let down = stride; down <= SIZE; down += stride) {
      paper.lineTo(across + chance(-sway, sway), down)
    }

    paper.stroke()
  }
}

function drawRock(paper: CanvasRenderingContext2D, chance: Chance): void {
  fill(paper, ROCK.level)
  speckle(paper, chance, ROCK.specks)

  for (let index = 0; index < ROCK.cracks; index += 1) {
    let across = chance(0, SIZE)
    let down = chance(0, SIZE)
    let turn = chance(0, FULL_TURN)

    paper.strokeStyle = grey(ROCK.crack, ROCK.opacity)
    paper.lineWidth = chance(ROCK.thin, ROCK.wide)
    paper.beginPath()
    paper.moveTo(across, down)

    for (let part = 0; part < ROCK.parts; part += 1) {
      turn += chance(-ROCK.sway, ROCK.sway)
      across += Math.cos(turn) * ROCK.stride
      down += Math.sin(turn) * ROCK.stride
      paper.lineTo(across, down)
    }

    paper.stroke()
  }
}

function drawGrass(paper: CanvasRenderingContext2D, chance: Chance): void {
  const { spread, spray, sway, foot, knee } = GRASS

  for (let index = 0; index < GRASS.blades; index += 1) {
    const aside = chance(-spread, spread)
    const length = chance(GRASS.least, GRASS.most)

    paper.save()
    paper.translate(HALF + aside, SIZE)
    paper.rotate(aside / spray + chance(-sway, sway) - Math.PI / 2)
    paper.fillStyle = grey(chance(GRASS.darkest, GRASS.lightest))
    paper.beginPath()
    paper.moveTo(0, -foot)
    paper.quadraticCurveTo(
      length * knee,
      -foot,
      length,
      chance(GRASS.tipLow, GRASS.tipHigh),
    )
    paper.quadraticCurveTo(length * knee, foot, 0, foot)
    paper.fill()
    paper.restore()
  }
}

function drawReeds(paper: CanvasRenderingContext2D, chance: Chance): void {
  const { spread, sway, headLength } = REED

  for (let index = 0; index < REED.stems; index += 1) {
    const across = HALF + chance(-spread, spread)
    const height = chance(REED.least, REED.most)
    const peak = across + chance(-sway, sway)

    paper.strokeStyle = grey(chance(REED.darkest, REED.lightest))
    paper.lineWidth = chance(REED.thin, REED.wide)
    paper.beginPath()
    paper.moveTo(across, SIZE)
    paper.quadraticCurveTo(
      across,
      SIZE - height * REED.knee,
      peak,
      SIZE - height,
    )
    paper.stroke()

    if (index % REED.every === 0) {
      paper.strokeStyle = grey(REED.head)
      paper.lineWidth = REED.headWidth
      paper.beginPath()
      paper.moveTo(peak, SIZE - height)
      paper.lineTo(peak, SIZE - height + headLength)
      paper.stroke()
    }
  }
}

function drawPlain(paper: CanvasRenderingContext2D, chance: Chance): void {
  fill(paper, PLAIN.level)
  speckle(paper, chance, PLAIN.specks)
}

const DRAWINGS: Readonly<Record<LandMaterial, DrawMaterial>> = {
  leaves: drawLeaves,
  needles: drawNeedles,
  palm: drawPalmLeaf,
  bark: drawBark,
  rock: drawRock,
  grass: drawGrass,
  reed: drawReeds,
  plain: drawPlain,
}

export function drawMaterial(
  paper: CanvasRenderingContext2D,
  material: LandMaterial,
): void {
  paper.clearRect(0, 0, SIZE, SIZE)
  DRAWINGS[material](paper, createChance(FIRST_SEED))
}

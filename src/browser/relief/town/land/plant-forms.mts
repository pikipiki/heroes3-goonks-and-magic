import { createLandPen } from '../../nature/land-pen.mjs'
import { packLand } from '../../nature/land-pack.mjs'
import { drawFir, drawPalm } from '../../nature/firs-and-palms.mjs'
import {
  drawBush,
  drawCactus,
  drawGrass,
  drawMushroom,
} from '../../nature/low-plants.mjs'
import { drawOak } from '../../nature/oaks.mjs'
import { drawCrystal, drawPeak } from '../../nature/peaks.mjs'
import { drawBoulder, drawCliff } from '../../nature/rocks.mjs'
import type { PlantForm, TownPlant } from './town-land.types.mjs'
import type {
  Flora,
  LandMesh,
  LandPen,
  LandPoint,
  LandSpot,
} from '../../nature/nature.types.mjs'
import type { Vector } from '../../contracts/relief.types.mjs'

const HERE: LandSpot = { across: 0, away: 0 }
const FIRST_SEED = 3571
const VARIANT_STEP = 101
const TUFT = { count: 7, spread: 42, least: 22, most: 44 }
const REEDS = { count: 6, spread: 34, least: 60, most: 104 }
const BOULDER_SIZE = { radius: 50, height: 1 }
const CRAG_SIZE = { radius: 100, height: 200 }
const SPIRE_SIZE = { radius: 42, height: 300 }
const CRYSTALS = [
  { across: 0, away: 0, radius: 17, height: 130 },
  { across: -24, away: 6, radius: 12, height: 84 },
  { across: 22, away: -6, radius: 11, height: 72 },
  { across: 8, away: 22, radius: 9, height: 58 },
]
const GRAVE = { half: 21, height: 52, depth: 9, lean: 0.12 }
const STONE_SHADE = 0.72

function drawTufts(
  brush: LandPen,
  flora: Flora,
  { count, spread, least, most }: typeof TUFT,
  material: 'grass' | 'reed',
): void {
  const { chance } = brush

  for (let index = 0; index < count; index += 1) {
    const across = chance(-spread, spread)
    const away = chance(-spread, spread)

    drawGrass(brush, { across, away }, chance(least, most), flora, material)
  }
}

function drawCrystalGroup(brush: LandPen, flora: Flora): void {
  for (const { across, away, radius, height } of CRYSTALS) {
    drawCrystal(brush, { across, away }, { radius, height }, flora)
  }
}

function drawGrave({ chance, useInk, quad }: LandPen, flora: Flora): void {
  const { half, height, depth, lean } = GRAVE
  const slope = chance(-lean, lean) * height
  const [left, right] = [slope - half, slope + half]
  const front = { facing: [0, 0, -1] } satisfies Pick<LandPoint, 'facing'>
  const roof = {
    facing: [0, 1, 0],
    shade: STONE_SHADE,
  } satisfies Pick<LandPoint, 'facing' | 'shade'>
  const upperLeft: Vector = [left, height, -depth]
  const upperRight: Vector = [right, height, -depth]
  const start = { across: 0, down: 0 }
  const finish = { across: 1, down: 1 }

  useInk({ material: 'rock', colour: flora.rock, cover: 0 })
  quad([
    { ...front, ...start, place: upperLeft },
    { ...front, ...start, place: upperRight, across: 1 },
    { ...front, ...finish, place: [half, -depth, -depth] },
    { ...front, ...finish, place: [-half, -depth, -depth], across: 0 },
  ])
  quad([
    { ...roof, ...start, place: [left, height, depth] },
    { ...roof, ...start, place: [right, height, depth], across: 1 },
    { ...roof, ...finish, place: upperRight },
    { ...roof, ...finish, place: upperLeft, across: 0 },
  ])
}

function drawTuft(brush: LandPen, flora: Flora): void {
  drawTufts(brush, flora, TUFT, 'grass')
}

function drawReeds(brush: LandPen, flora: Flora): void {
  drawTufts(brush, flora, REEDS, 'reed')
}

function drawWholeOak(brush: LandPen, flora: Flora): void {
  drawOak(brush, HERE, 1, flora)
}

function drawBareOak(brush: LandPen, flora: Flora): void {
  drawOak(brush, HERE, 1, flora, { isBare: true })
}

function drawWillow(brush: LandPen, flora: Flora): void {
  drawOak(brush, HERE, 1, flora, { isWeeping: true })
}

function drawOneFir(brush: LandPen, flora: Flora): void {
  drawFir(brush, HERE, 1, flora)
}

function drawOnePalm(brush: LandPen, flora: Flora): void {
  drawPalm(brush, HERE, 1, flora)
}

function drawOneBush(brush: LandPen, flora: Flora): void {
  drawBush(brush, HERE, 1, flora)
}

function drawOneCactus(brush: LandPen, flora: Flora): void {
  drawCactus(brush, HERE, 1, flora)
}

function drawOneMushroom(brush: LandPen, flora: Flora): void {
  drawMushroom(brush, HERE, 1, flora)
}

function drawOneBoulder(brush: LandPen, flora: Flora): void {
  drawBoulder(brush, HERE, BOULDER_SIZE, flora)
}

function drawCrag(brush: LandPen, flora: Flora): void {
  drawCliff(brush, HERE, CRAG_SIZE, flora)
}

function drawSpire(brush: LandPen, flora: Flora): void {
  drawPeak(brush, HERE, SPIRE_SIZE, flora)
}

export const PLANT_FORMS: Readonly<Record<TownPlant, PlantForm>> = {
  oak: { height: 300, breadth: 220, draw: drawWholeOak },
  bareOak: { height: 270, breadth: 200, draw: drawBareOak },
  willow: { height: 280, breadth: 230, draw: drawWillow },
  fir: { height: 350, breadth: 180, draw: drawOneFir },
  palm: { height: 300, breadth: 200, draw: drawOnePalm },
  bush: { height: 56, breadth: 96, draw: drawOneBush },
  grass: { height: 44, breadth: 100, draw: drawTuft },
  reeds: { height: 104, breadth: 110, draw: drawReeds },
  cactus: { height: 146, breadth: 74, draw: drawOneCactus },
  mushroom: { height: 116, breadth: 92, draw: drawOneMushroom },
  boulder: { height: 50, breadth: 100, draw: drawOneBoulder },
  crag: { height: 200, breadth: 260, draw: drawCrag },
  spire: { height: 300, breadth: 90, draw: drawSpire },
  crystals: { height: 130, breadth: 80, draw: drawCrystalGroup },
  grave: { height: 52, breadth: 44, draw: drawGrave },
}

export function createPlantMesh(
  plant: TownPlant,
  variant: number,
  flora: Flora,
): LandMesh {
  const brush = createLandPen(FIRST_SEED + variant * VARIANT_STEP)

  PLANT_FORMS[plant].draw(brush, flora)

  return packLand(brush)
}

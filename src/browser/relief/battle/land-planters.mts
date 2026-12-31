import { drawFir, drawPalm } from '../nature/firs-and-palms.mjs'
import { drawBush, drawCactus, drawMushroom } from '../nature/low-plants.mjs'
import { drawOak } from '../nature/oaks.mjs'
import { drawCrystal, drawPeak } from '../nature/peaks.mjs'
import { drawBoulder, drawCliff } from '../nature/rocks.mjs'
import type {
  Chance,
  Flora,
  LandPen,
  LandSpot,
} from '../nature/nature.types.mjs'
import type { PlantLand, PlantName } from './battle-land.types.mjs'

const SIZES = {
  oak: { least: 0.72, most: 1.15 },
  bareOak: { least: 0.6, most: 1 },
  willow: { least: 0.8, most: 1.15 },
  fir: { least: 0.62, most: 1.05 },
  palm: { least: 0.75, most: 1.2 },
  mushroom: { least: 0.6, most: 1.7 },
  cactus: { least: 0.6, most: 1.1 },
  bush: { least: 0.6, most: 1.25 },
}
const CLIFF = {
  breadth: { least: 110, most: 190 },
  height: { least: 120, most: 270 },
}
const PEAK = {
  breadth: { least: 18, most: 38 },
  height: { least: 70, most: 230 },
}
const CRYSTAL = {
  count: 4,
  spread: 16,
  breadth: { least: 5, most: 10 },
  height: { least: 26, most: 74 },
}
const BOULDER = {
  breadth: { least: 16, most: 44 },
  height: { least: 0.7, most: 1.25 },
}

export function within(
  chance: Chance,
  { least, most }: { readonly least: number; readonly most: number },
): number {
  return chance(least, most)
}

function sizeOf(
  chance: Chance,
  form: Pick<typeof CLIFF, 'breadth' | 'height'>,
): { readonly radius: number; readonly height: number } {
  const radius = within(chance, form.breadth)
  const height = within(chance, form.height)

  return { radius, height }
}

function drawCrystals(brush: LandPen, spot: LandSpot, flora: Flora): void {
  const { chance } = brush
  const { spread } = CRYSTAL

  for (let index = 0; index < CRYSTAL.count; index += 1) {
    const across = spot.across + chance(-spread, spread)
    const away = spot.away + chance(-spread, spread)

    drawCrystal(brush, { across, away }, sizeOf(chance, CRYSTAL), flora)
  }
}

function plantCliff(brush: LandPen, spot: LandSpot, flora: Flora): void {
  drawCliff(brush, spot, sizeOf(brush.chance, CLIFF), flora)
}

function plantOak(brush: LandPen, spot: LandSpot, flora: Flora): void {
  drawOak(brush, spot, within(brush.chance, SIZES.oak), flora)
}

function plantWillow(brush: LandPen, spot: LandSpot, flora: Flora): void {
  const size = within(brush.chance, SIZES.willow)

  drawOak(brush, spot, size, flora, { isWeeping: true })
}

function plantBareOak(brush: LandPen, spot: LandSpot, flora: Flora): void {
  const size = within(brush.chance, SIZES.bareOak)

  drawOak(brush, spot, size, flora, { isBare: true })
}

function plantFir(brush: LandPen, spot: LandSpot, flora: Flora): void {
  drawFir(brush, spot, within(brush.chance, SIZES.fir), flora)
}

function plantPalm(brush: LandPen, spot: LandSpot, flora: Flora): void {
  drawPalm(brush, spot, within(brush.chance, SIZES.palm), flora)
}

function plantPeak(brush: LandPen, spot: LandSpot, flora: Flora): void {
  drawPeak(brush, spot, sizeOf(brush.chance, PEAK), flora)
}

function plantMushroom(brush: LandPen, spot: LandSpot, flora: Flora): void {
  drawMushroom(brush, spot, within(brush.chance, SIZES.mushroom), flora)
}

function plantCactus(brush: LandPen, spot: LandSpot, flora: Flora): void {
  drawCactus(brush, spot, within(brush.chance, SIZES.cactus), flora)
}

function plantBoulder(brush: LandPen, spot: LandSpot, flora: Flora): void {
  drawBoulder(brush, spot, sizeOf(brush.chance, BOULDER), flora)
}

function plantBush(brush: LandPen, spot: LandSpot, flora: Flora): void {
  drawBush(brush, spot, within(brush.chance, SIZES.bush), flora)
}

export const PLANTERS: Readonly<Record<PlantName, PlantLand>> = {
  cliffs: plantCliff,
  oaks: plantOak,
  willows: plantWillow,
  bareOaks: plantBareOak,
  firs: plantFir,
  palms: plantPalm,
  peaks: plantPeak,
  crystals: drawCrystals,
  mushrooms: plantMushroom,
  cacti: plantCactus,
  boulders: plantBoulder,
  bushes: plantBush,
}

import { drawFir, drawPalm } from '../nature/firs-and-palms.mjs'
import { drawBush, drawCactus, drawMushroom } from '../nature/low-plants.mjs'
import { drawOak } from '../nature/oaks.mjs'
import { drawCrystal, drawPeak } from '../nature/peaks.mjs'
import { drawBoulder, drawCliff } from '../nature/rocks.mjs'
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
export function within(chance, { least, most }) {
  return chance(least, most)
}
function sizeOf(chance, form) {
  const radius = within(chance, form.breadth)
  const height = within(chance, form.height)
  return { radius, height }
}
function drawCrystals(brush, spot, flora) {
  const { chance } = brush
  const { spread } = CRYSTAL
  for (let index = 0; index < CRYSTAL.count; index += 1) {
    const across = spot.across + chance(-spread, spread)
    const away = spot.away + chance(-spread, spread)
    drawCrystal(brush, { across, away }, sizeOf(chance, CRYSTAL), flora)
  }
}
function plantCliff(brush, spot, flora) {
  drawCliff(brush, spot, sizeOf(brush.chance, CLIFF), flora)
}
function plantOak(brush, spot, flora) {
  drawOak(brush, spot, within(brush.chance, SIZES.oak), flora)
}
function plantWillow(brush, spot, flora) {
  const size = within(brush.chance, SIZES.willow)
  drawOak(brush, spot, size, flora, { isWeeping: true })
}
function plantBareOak(brush, spot, flora) {
  const size = within(brush.chance, SIZES.bareOak)
  drawOak(brush, spot, size, flora, { isBare: true })
}
function plantFir(brush, spot, flora) {
  drawFir(brush, spot, within(brush.chance, SIZES.fir), flora)
}
function plantPalm(brush, spot, flora) {
  drawPalm(brush, spot, within(brush.chance, SIZES.palm), flora)
}
function plantPeak(brush, spot, flora) {
  drawPeak(brush, spot, sizeOf(brush.chance, PEAK), flora)
}
function plantMushroom(brush, spot, flora) {
  drawMushroom(brush, spot, within(brush.chance, SIZES.mushroom), flora)
}
function plantCactus(brush, spot, flora) {
  drawCactus(brush, spot, within(brush.chance, SIZES.cactus), flora)
}
function plantBoulder(brush, spot, flora) {
  drawBoulder(brush, spot, sizeOf(brush.chance, BOULDER), flora)
}
function plantBush(brush, spot, flora) {
  drawBush(brush, spot, within(brush.chance, SIZES.bush), flora)
}
export const PLANTERS = {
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

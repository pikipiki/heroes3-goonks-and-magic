import { FULL_TURN } from './seeded-chance.mjs'
export const MATERIAL_SIZE = 256
const LARGEST = 255
const LARGE_SPECKS = { least: 4, most: 26, opacity: 0.16, darkest: 60 }
export function grey(level, opacity = 1) {
  const part = Math.round(Math.min(LARGEST, Math.max(0, level)))
  return `rgba(${part}, ${part}, ${part}, ${opacity})`
}
export function fill(paper, level) {
  paper.fillStyle = grey(level)
  paper.fillRect(0, 0, MATERIAL_SIZE, MATERIAL_SIZE)
}
export function speckle(
  paper,
  chance,
  count,
  { least, most, opacity, darkest } = LARGE_SPECKS,
) {
  for (let index = 0; index < count; index += 1) {
    const radius = chance(least, most)
    paper.fillStyle = grey(chance(darkest, LARGEST), opacity)
    paper.beginPath()
    paper.ellipse(
      chance(0, MATERIAL_SIZE),
      chance(0, MATERIAL_SIZE),
      radius,
      radius * chance(1 / 2, 1),
      chance(0, Math.PI),
      0,
      FULL_TURN,
    )
    paper.fill()
  }
}

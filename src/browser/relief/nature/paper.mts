import { FULL_TURN } from './seeded-chance.mjs'
import type { Chance } from './nature.types.mjs'
import type { Specks } from './material-pictures.types.mjs'

export const MATERIAL_SIZE = 256

const LARGEST = 255
const LARGE_SPECKS: Specks = { least: 4, most: 26, opacity: 0.16, darkest: 60 }

export function grey(level: number, opacity = 1): string {
  const part = Math.round(Math.min(LARGEST, Math.max(0, level)))

  return `rgba(${part}, ${part}, ${part}, ${opacity})`
}

export function fill(paper: CanvasRenderingContext2D, level: number): void {
  paper.fillStyle = grey(level)
  paper.fillRect(0, 0, MATERIAL_SIZE, MATERIAL_SIZE)
}

export function speckle(
  paper: CanvasRenderingContext2D,
  chance: Chance,
  count: number,
  { least, most, opacity, darkest }: Specks = LARGE_SPECKS,
): void {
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

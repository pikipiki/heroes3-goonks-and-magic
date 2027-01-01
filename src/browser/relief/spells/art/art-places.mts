import type { Vector } from '../../contracts/relief.types.mjs'
import type { ArtFrames, ArtSheet, StagedArt } from './spell-art.types.mjs'

export const NUMBERS_PER_ART = 16

const FRAMES_PER_SECOND = 13
const SHORTEST = 0.95
const LONGEST = 1.7
const FADE = 0.12
const CHEST_HEIGHT = 62
const TURN = { upright: 1, ground: 0.5, flat: 0 }
const SWAY = { angle: 0.62, speed: 2.1, start: -0.9 }

export function artFrames(
  { count, painted }: ArtSheet,
  elapsed: number,
): ArtFrames | undefined {
  const life = Math.min(LONGEST, Math.max(SHORTEST, count / FRAMES_PER_SECOND))
  const ready = painted()

  const isPlaying = elapsed >= 0 && elapsed < life

  if (!isPlaying || ready === 0) {
    return undefined
  }

  const along = (elapsed / life) * (count - 1)
  const last = ready - 1
  const current = Math.min(last, Math.floor(along))
  const next = Math.min(last, current + 1)
  const blend = along % 1
  const shown = Math.min(1, elapsed / FADE, (life - elapsed) / FADE)

  return { current, next, blend, shown }
}

function middleOf(
  [across, , away]: Vector,
  { drawing }: StagedArt,
  height: number,
): Vector {
  const { stance, thick } = drawing

  if (stance === 'flat') {
    return [across, thick, away]
  }

  const middle = stance === 'ground' ? height / 2 : CHEST_HEIGHT

  return [across, middle, away]
}

export function artNumbers(
  staged: StagedArt,
  sheet: ArtSheet,
  frames: ArtFrames,
): readonly number[] {
  const { drawing, places } = staged
  const { stance, scale, thick, glow } = drawing
  const width = (sheet.width / sheet.detail) * scale
  const height = (sheet.height / sheet.detail) * scale
  const sway = Math.sin(SWAY.start + staged.age * SWAY.speed) * SWAY.angle
  const angle = sway * TURN[stance]
  const isFlat = Number(stance === 'flat')
  const { current, next, blend, shown } = frames

  const look = [angle, width, height, thick, glow, current, next, blend]
  const sheetNumbers = [isFlat, sheet.columns, sheet.rows, shown, 0]
  const numbers = [...look, ...sheetNumbers]
  const middles = places.map((place) => middleOf(place, staged, height))

  const placed = middles.map((middle) => [...middle, ...numbers])

  return placed.flat()
}

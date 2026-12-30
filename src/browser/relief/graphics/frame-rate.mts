import type { FrameCount, FrameReading } from '../contracts/graphics.types.mjs'

const READING_PERIOD = 500
const QUIET_PERIOD = 2000
const MILLISECONDS_PER_SECOND = 1000

export function startCount(moment: number): FrameCount {
  const quietUntil = moment + QUIET_PERIOD

  return { pictures: 0, since: moment, quietUntil }
}

export function countPicture(count: FrameCount, moment: number): FrameReading {
  const pictures = count.pictures + 1
  const elapsed = moment - count.since

  if (elapsed < READING_PERIOD) {
    return { count: { ...count, pictures }, rate: undefined }
  }

  const isQuiet = moment < count.quietUntil
  const measured = (pictures * MILLISECONDS_PER_SECOND) / elapsed
  const rate = isQuiet ? undefined : measured
  const restarted = { ...count, pictures: 0, since: moment }

  return { count: restarted, rate }
}

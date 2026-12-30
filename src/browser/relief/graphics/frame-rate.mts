import type { FrameCount, FrameReading } from '../contracts/graphics.types.mjs'

const READING_PERIOD = 500
const QUIET_PERIOD = 2000
const MILLISECONDS_PER_SECOND = 1000

export function startCount(now: number): FrameCount {
  return { pictures: 0, since: now, quietUntil: now + QUIET_PERIOD }
}

export function countPicture(count: FrameCount, now: number): FrameReading {
  const pictures = count.pictures + 1
  const elapsed = now - count.since

  if (elapsed < READING_PERIOD) {
    return { count: { ...count, pictures }, rate: undefined }
  }

  const isQuiet = now < count.quietUntil
  const measured = (pictures * MILLISECONDS_PER_SECOND) / elapsed
  const rate = isQuiet ? undefined : measured
  const restarted = { ...count, pictures: 0, since: now }

  return { count: restarted, rate }
}

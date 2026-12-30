import type {
  ReliefLoop,
  ReliefLoopOptions,
} from '../contracts/graphics.types.mjs'
import { chooseQuality, START_QUALITY } from '../maths/quality-choice.mjs'
import { pushTilt, START_TILT, stepTilt } from '../maths/tilt.mjs'
import { countPicture, startCount } from './frame-rate.mjs'

const LONGEST_STEP = 0.1
const MILLISECONDS_PER_SECOND = 1000

export function startReliefLoop({
  frames,
  quality: firstQuality,
  readGravity,
  resize,
  paint,
  leave,
}: ReliefLoopOptions): ReliefLoop {
  let state = { ...START_QUALITY, quality: firstQuality }
  let tilt = START_TILT
  let previous = frames.now()
  let count = startCount(previous)
  let time = 0
  let request = 0

  function adapt(rate: number): boolean {
    const { quality, ...choice } = chooseQuality(state, rate)

    if (quality === 'stop') {
      leave()

      return false
    }

    const isResized = quality !== state.quality || choice.scale !== state.scale

    state = { ...choice, quality }

    if (isResized) {
      resize({ quality, scale: choice.scale })
    }

    return true
  }

  function draw(now: number): void {
    const passed = Math.max(0, now - previous) / MILLISECONDS_PER_SECOND
    const elapsed = Math.min(passed, LONGEST_STEP)
    const reading = countPicture(count, now)

    previous = now
    count = reading.count
    time += elapsed

    if (reading.rate !== undefined && !adapt(reading.rate)) {
      return
    }

    tilt = stepTilt(tilt, readGravity(), elapsed)
    paint({ time, elapsed, tilt: tilt.lean, quality: state.quality })
    request = frames.request(draw)
  }

  resize({ quality: state.quality, scale: state.scale })
  request = frames.request(draw)

  return {
    settle: () => {
      previous = frames.now()
      count = startCount(previous)
      tilt = { ...START_TILT, lean: tilt.lean }
    },
    push: (push) => {
      tilt = pushTilt(tilt, push)
    },
    stop: () => {
      frames.cancel(request)
    },
  }
}

import { chooseQuality } from '../maths/quality-choice.mjs'
import { pushTilt, START_TILT, stepTilt } from '../maths/tilt.mjs'
import { countPicture, startCount } from './frame-rate.mjs'
import { knownQuality } from './known-quality.mjs'
const LONGEST_STEP = 0.1
const MILLISECONDS_PER_SECOND = 1000
export function startReliefLoop({
  frames,
  quality: firstQuality,
  readGravity,
  resize,
  paint,
}) {
  let state = knownQuality.start(firstQuality)
  let tilt = START_TILT
  let previous = frames.now()
  let count = startCount(previous)
  let time = 0
  let request = 0
  function adapt(rate) {
    const next = chooseQuality(state, rate)
    const { quality, scale } = next
    const isResized = quality !== state.quality || scale !== state.scale
    state = next
    knownQuality.learn(next)
    if (isResized) {
      resize({ quality, scale })
    }
  }
  function draw(moment) {
    const passed = Math.max(0, moment - previous) / MILLISECONDS_PER_SECOND
    const elapsed = Math.min(passed, LONGEST_STEP)
    const reading = countPicture(count, moment)
    previous = moment
    count = reading.count
    time += elapsed
    if (reading.rate !== undefined) {
      adapt(reading.rate)
    }
    tilt = stepTilt(tilt, readGravity(), elapsed)
    paint({ time, elapsed, tilt: tilt.lean, quality: state.quality })
    request = frames.request(draw)
  }
  resize({ quality: state.quality, scale: state.scale })
  draw(previous)
  function settle() {
    previous = frames.now()
    count = startCount(previous)
    tilt = { ...START_TILT, lean: tilt.lean }
  }
  function push(gesture) {
    tilt = pushTilt(tilt, gesture)
  }
  function stop() {
    frames.cancel(request)
  }
  return { settle, push, stop }
}

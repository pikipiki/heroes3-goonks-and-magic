import { START_QUALITY } from '../maths/quality-choice.mjs'
export function createKnownQuality() {
  let asked
  let known = START_QUALITY
  function start(wanted) {
    if (asked !== wanted) {
      asked = wanted
      known = { ...START_QUALITY, quality: wanted }
    }
    return { ...known, slowReadings: 0 }
  }
  function learn(state) {
    known = state
  }
  function lighten() {
    if (known.quality === 'high') {
      known = { ...START_QUALITY, quality: 'light' }
    }
  }
  return { start, learn, lighten }
}
export const knownQuality = createKnownQuality()

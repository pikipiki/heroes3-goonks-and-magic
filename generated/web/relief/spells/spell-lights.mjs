import { addVector } from '../nature/vectors.mjs'
const LAMP_LIMIT = 5
const BRIGHTENING = 0.08
const FADING = 0.55
const NIGHT_DIM = 0.72
const DIM_TIMES = { before: 0.25, held: 0.9, after: 0.6 }
function clamped(value) {
  return Math.min(1, Math.max(0, value))
}
function lampAt(
  { start, path, arrival = 0, reach, force, birth = 0, life },
  { colour, struck, places },
  time,
) {
  const passed = time - struck - birth
  if (passed <= 0 || passed >= life) {
    return []
  }
  const flown = arrival > 0 ? clamped(passed / arrival) : 1
  const left = path ? 1 - flown * flown : 0
  const offset = path ? addVector(start, path, left) : start
  const rise = clamped(passed / BRIGHTENING)
  const fall = clamped((life - passed) / (life * FADING))
  const strength = force * rise * fall
  const [redPart, green, blue] = colour
  const shown = [redPart * strength, green * strength, blue * strength]
  const lampPlaces = places.map((place) => addVector(place, offset))
  return lampPlaces.map((place) => ({ place, reach, colour: shown }))
}
function powerOf({ reach, colour }) {
  return reach * Math.max(...colour)
}
export function lampsAt(staged, time) {
  const lamps = staged.flatMap((spell) => {
    return spell.shape.lamps.flatMap((recipe) => lampAt(recipe, spell, time))
  })
  lamps.sort((first, second) => powerOf(second) - powerOf(first))
  return lamps.slice(0, LAMP_LIMIT)
}
function shareLeft({ shape, struck }, night, time) {
  const { before, held, after } = DIM_TIMES
  const passed = time - struck
  const entering = clamped((passed + shape.lead) / before)
  const leaving = clamped((held + after - passed) / after)
  const darkest = Math.max(
    shape.dim,
    shape.dim + (NIGHT_DIM - shape.dim) * night,
  )
  return 1 - (1 - darkest) * Math.min(entering, leaving)
}
function dimColour([redPart, green, blue], share) {
  return [redPart * share, green * share, blue * share]
}
export function dimLight(light, staged, time) {
  const shares = staged.map((spell) => shareLeft(spell, light.night, time))
  const share = Math.min(1, ...shares)
  if (share === 1) {
    return light
  }
  const sunColour = dimColour(light.sunColour, share)
  const shadeColour = dimColour(light.shadeColour, share)
  const skyColour = dimColour(light.skyColour, share)
  const hazeColour = dimColour(light.hazeColour, share)
  return { ...light, sunColour, shadeColour, skyColour, hazeColour }
}

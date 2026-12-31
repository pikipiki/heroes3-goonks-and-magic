import { dayLightAt } from '../maths/day-light.mjs'
import { weekHour } from '../maths/week-hour.mjs'
import { hasKind, THING } from './map-space.mjs'
const SUN_AZIMUTH = 4.04
const NIGHT_SHADE = 0.1
const SUN_CALM = 0.55
const SUN_FORCE = 0.86
const LAMP_LIMIT = 6
const LAMP_REACH = 230
const LAMP_HEIGHT = 46
const LAMP_FRONT = 18
const LAMP_COLOUR = [2.6, 1.5, 0.62]
function calmChannel(channel, grey) {
  return (channel + (grey - channel) * SUN_CALM) * SUN_FORCE
}
function calm(colour) {
  const [redPart, green, blue] = colour
  const grey = (redPart + green + blue) / colour.length
  return [
    calmChannel(redPart, grey),
    calmChannel(green, grey),
    calmChannel(blue, grey),
  ]
}
export function mapLightAt(weekday) {
  const light = dayLightAt(weekHour(weekday), SUN_AZIMUTH)
  const [redPart, green, blue] = light.shadeColour
  const help = light.night * NIGHT_SHADE
  const shadeColour = [redPart + help, green + help, blue + help]
  const sunColour = calm(light.sunColour)
  return { ...light, sunColour, shadeColour }
}
export function heroLamps(standing) {
  const heroes = standing.filter(({ kind }) => hasKind(kind, THING.hero))
  const places = new Map()
  for (const { name, foot } of heroes) {
    places.set(name, [foot.x, LAMP_HEIGHT, foot.y + LAMP_FRONT])
  }
  const nearest = [...places.values()].slice(0, LAMP_LIMIT)
  return nearest.map((place) => ({
    place,
    reach: LAMP_REACH,
    colour: LAMP_COLOUR,
  }))
}

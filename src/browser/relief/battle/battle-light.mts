import { dayLightAt } from '../maths/day-light.mjs'
import { FIELD } from './battle-space.mjs'
import type { Glow } from './battle-drawing.types.mjs'
import type {
  Colour,
  DayLight,
  Lamp,
  Vector,
} from '../contracts/relief.types.mjs'

const SUN_AZIMUTH = 2.25
const NIGHT_SHADE = 0.11
const PIXEL_STEP = 6
const CHANNELS = 4
const ZONES = { across: 5, down: 4 }
const LAMP_LIMIT = 4
const LEAST_GLOW = 6
const SOLID = 96
const BYTE = 255
const LAMP_HEIGHT = 34
const LAMP_REACH = 300
const LAMP_FORCE = 3.4
const FULL_GLOW = 60
const UNLIT: Readonly<Glow> = {
  across: 0,
  down: 0,
  redPart: 0,
  green: 0,
  blue: 0,
  force: 0,
}

export function battleLightAt(hour: number): DayLight {
  const light = dayLightAt(hour, SUN_AZIMUTH)
  const [redPart, green, blue] = light.shadeColour
  const help = light.night * NIGHT_SHADE
  const shadeColour: Colour = [redPart + help, green + help, blue + help]

  return { ...light, shadeColour }
}

function addPixel(
  zones: Map<number, Glow>,
  { width, height, data: pixels }: ImageData,
  across: number,
  down: number,
): void {
  const start = (down * width + across) * CHANNELS
  const [redPart = 0, green = 0, blue = 0, solid = 0] = pixels.subarray(
    start,
    start + CHANNELS,
  )

  if (solid < SOLID) {
    return
  }

  const column = Math.floor((across / width) * ZONES.across)
  const line = Math.floor((down / height) * ZONES.down)
  const zone = line * ZONES.across + column
  const glow = zones.get(zone) ?? { ...UNLIT }
  const force = Math.max(redPart, green, blue) / BYTE
  const weight = force * force

  glow.across += across * weight
  glow.down += down * weight
  glow.redPart += redPart * weight
  glow.green += green * weight
  glow.blue += blue * weight
  glow.force += weight
  zones.set(zone, glow)
}

function lampOf(glow: Glow, { width, height }: ImageData): Lamp {
  const { force } = glow
  const strength = LAMP_FORCE * Math.min(1, force / FULL_GLOW + 1 / CHANNELS)
  const share = strength / (force * BYTE)
  const across = ((glow.across / force) * FIELD.w) / width
  const away = ((glow.down / force) * FIELD.h) / height

  const place: Vector = [across, LAMP_HEIGHT, away]
  const colour: Colour = [
    glow.redPart * share,
    glow.green * share,
    glow.blue * share,
  ]

  return { place, reach: LAMP_REACH, colour }
}

export function spellLamps(pixels: ImageData | undefined): readonly Lamp[] {
  if (!pixels) {
    return []
  }

  const zones = new Map<number, Glow>()

  for (let down = 0; down < pixels.height; down += PIXEL_STEP) {
    for (let across = 0; across < pixels.width; across += PIXEL_STEP) {
      addPixel(zones, pixels, across, down)
    }
  }

  const glows = [...zones.values()]
  const visible = glows.filter(({ force }) => force > LEAST_GLOW)

  visible.sort((first, second) => second.force - first.force)

  const strongest = visible.slice(0, LAMP_LIMIT)

  return strongest.map((glow) => lampOf(glow, pixels))
}

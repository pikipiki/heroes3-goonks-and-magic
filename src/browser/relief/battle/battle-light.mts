import { dayLightAt } from '../maths/day-light.mjs'
import { FIELD } from './battle-space.mjs'
import type { Glow, LandMood } from './battle-drawing.types.mjs'
import type { LandKind } from '../contracts/battle.types.mjs'
import type {
  Colour,
  DayLight,
  Lamp,
  Vector,
} from '../contracts/relief.types.mjs'

const SUN_PATHS = {
  field: { dawn: -0.15, dusk: 1.25 },
  siege: { dawn: -1.45, dusk: -0.35 },
}
const MOODS: Partial<Record<LandKind, LandMood>> = {
  swamp: { sun: [0.72, 0.72, 0.72], haze: [0.62, 0.8, 0.66], sky: [1, 1, 1] },
  lava: {
    sun: [0.8, 0.62, 0.55],
    haze: [0.55, 0.32, 0.28],
    sky: [0.42, 0.24, 0.25],
  },
}
const CAVE_SUN = { share: 0.27, lamp: [0.4, 0.24, 0.13] }
const CAVE: Omit<DayLight, 'towardsSun' | 'sunColour' | 'night'> = {
  shadeColour: [0.3, 0.2, 0.15],
  skyColour: [0.05, 0.028, 0.018],
  hazeColour: [0.07, 0.038, 0.022],
}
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

function tinted(
  [redPart, green, blue]: Colour,
  [redShare, greenShare, blueShare]: Colour,
): Colour {
  return [redPart * redShare, green * greenShare, blue * blueShare]
}

function caveLight(light: DayLight): DayLight {
  const { share, lamp } = CAVE_SUN
  const [redLamp = 0, greenLamp = 0, blueLamp = 0] = lamp
  const [redPart, green, blue] = light.sunColour
  const sunColour: Colour = [
    redPart * share + redLamp,
    green * share + greenLamp,
    blue * share + blueLamp,
  ]

  return { ...light, ...CAVE, sunColour }
}

export function battleLightAt(
  hour: number,
  land?: LandKind,
  isSiege = false,
): DayLight {
  const { dawn, dusk } = isSiege ? SUN_PATHS.siege : SUN_PATHS.field
  const light = dayLightAt(hour, dawn + (dusk - dawn) * hour)

  if (land === 'cave') {
    return caveLight(light)
  }

  const [redPart, green, blue] = light.shadeColour
  const help = light.night * NIGHT_SHADE
  const shadeColour: Colour = [redPart + help, green + help, blue + help]
  const mood = land && MOODS[land]

  if (!mood) {
    return { ...light, shadeColour }
  }

  const sunColour = tinted(light.sunColour, mood.sun)
  const hazeColour = tinted(light.hazeColour, mood.haze)
  const skyColour = tinted(light.skyColour, mood.sky)

  return { ...light, shadeColour, sunColour, hazeColour, skyColour }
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

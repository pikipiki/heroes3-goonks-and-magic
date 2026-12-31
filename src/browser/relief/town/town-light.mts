import { dayLightAt } from '../maths/day-light.mjs'
import type { TownAir } from '../contracts/town.types.mjs'
import type { SunStep } from './town-light.types.mjs'
import type { Colour, DayLight, Vector } from '../contracts/relief.types.mjs'

const MORNING: SunStep = { hour: 0, direction: [-0.55, 0.62, -0.55] }
const SUN_STEPS: readonly SunStep[] = [
  { hour: 0.3, direction: [-0.45, 0.85, -0.35] },
  { hour: 0.48, direction: [-0.1, 0.62, 0.55] },
  { hour: 0.6, direction: [0.14, 0.17, 1] },
  { hour: 0.72, direction: [0.165, 0.06, 1] },
  { hour: 0.8, direction: [0.18, -0.03, 1] },
]
const MOON_RISE: SunStep = { hour: 0.8, direction: [-0.02, 0, 1] }
const MOON_STEPS: readonly SunStep[] = [
  { hour: 1, direction: [0.03, 0.205, 1] },
]
const DAY_COLOUR: Colour = [0.92, 1.02, 1.26]
const MOON_SHADE: Colour = [0.078, 0.117, 0.208]
const COOL_UNTIL = 0.35
const WARMING_SPEED = 5
const CHANGE_DURATION = 0.05
const LEAST_SUN = 0.25
const HALF_NIGHT = 0.5
const EVENING_AIR = 0.45

function blend(first: number, second: number, share: number): number {
  return first + (second - first) * share
}

function limit(share: number): number {
  return Math.min(1, Math.max(0, share))
}

function direction(first: Vector, second: Vector, share: number): Vector {
  const across = blend(first[0], second[0], share)
  const upward = blend(first[1], second[1], share)
  const away = blend(first[2], second[2], share)
  const length = Math.hypot(across, upward, away)

  return [across / length, upward / length, away / length]
}

function directionAt(
  hour: number,
  start: SunStep,
  steps: readonly SunStep[],
): Vector {
  let previous = start

  for (const step of steps) {
    if (hour <= step.hour) {
      const share = (hour - previous.hour) / (step.hour - previous.hour)

      return direction(previous.direction, step.direction, share)
    }

    previous = step
  }

  return direction(previous.direction, previous.direction, 0)
}

function sunColourAt(hour: number, [redPart, green, blue]: Colour): Colour {
  const warmth = limit((hour - COOL_UNTIL) * WARMING_SPEED)
  const awayFromChange = limit(
    Math.abs(hour - MOON_RISE.hour) / CHANGE_DURATION,
  )
  const strength = blend(LEAST_SUN, 1, awayFromChange)

  return [
    redPart * blend(DAY_COLOUR[0], 1, warmth) * strength,
    green * blend(DAY_COLOUR[1], 1, warmth) * strength,
    blue * blend(DAY_COLOUR[2], 1, warmth) * strength,
  ]
}

function darken(colour: Colour, share: number): Colour {
  const [redPart, green, blue] = colour

  return [redPart * share, green * share, blue * share]
}

export function townLightAt(hour: number, townAir?: TownAir): DayLight {
  const light = dayLightAt(hour, 0)
  const [redPart, green, blue] = light.shadeColour
  const moon = Math.max(0, light.night - HALF_NIGHT)
  const isDay = hour < MOON_RISE.hour
  const start = isDay ? MORNING : MOON_RISE
  const towardsSun = directionAt(hour, start, isDay ? SUN_STEPS : MOON_STEPS)
  const shadeColour: Colour = [
    redPart + MOON_SHADE[0] * moon,
    green + MOON_SHADE[1] * moon,
    blue + MOON_SHADE[2] * moon,
  ]
  const sunColour = sunColourAt(hour, light.sunColour)

  const usual = { ...light, towardsSun, shadeColour, sunColour }

  if (!townAir) {
    return usual
  }

  const share = 1 - light.night * EVENING_AIR
  const skyColour = darken(townAir.skyColour, share)
  const hazeColour = darken(townAir.hazeColour, share)

  return { ...usual, skyColour, hazeColour }
}

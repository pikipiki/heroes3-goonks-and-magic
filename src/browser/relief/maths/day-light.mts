type LightRow = Omit<DayLight, 'towardsSun'> & {
  readonly hour: number
  readonly elevation: number
}

const FIRST_ROW: LightRow = {
  hour: 0,
  sunColour: [2.45, 1.55, 0.86],
  shadeColour: [0.22, 0.33, 0.47],
  skyColour: [0.6, 0.56, 0.52],
  hazeColour: [0.62, 0.62, 0.6],
  elevation: 0.5,
  night: 0.15,
}

const LIGHT_ROWS: readonly LightRow[] = [
  FIRST_ROW,
  {
    hour: 0.3,
    sunColour: [2.25, 1.9, 1.32],
    shadeColour: [0.24, 0.38, 0.5],
    skyColour: [0.24, 0.5, 0.78],
    hazeColour: [0.46, 0.66, 0.74],
    elevation: 0.82,
    night: 0,
  },
  {
    hour: 0.6,
    sunColour: [2.9, 1.48, 0.62],
    shadeColour: [0.19, 0.27, 0.44],
    skyColour: [0.72, 0.46, 0.3],
    hazeColour: [0.66, 0.48, 0.4],
    elevation: 0.47,
    night: 0.25,
  },
  {
    hour: 0.8,
    sunColour: [1.15, 0.4, 0.3],
    shadeColour: [0.12, 0.12, 0.28],
    skyColour: [0.38, 0.16, 0.3],
    hazeColour: [0.26, 0.14, 0.28],
    elevation: 0.34,
    night: 0.8,
  },
  {
    hour: 1,
    sunColour: [0.15, 0.27, 0.66],
    shadeColour: [0.034, 0.05, 0.135],
    skyColour: [0.014, 0.032, 0.14],
    hazeColour: [0.022, 0.038, 0.13],
    elevation: 0.7,
    night: 1,
  },
]

function mixChannel(
  lowerValue: number,
  upperValue: number,
  blend: number,
): number {
  return lowerValue + (upperValue - lowerValue) * blend
}

function mixColour(
  lowerColour: Colour,
  upperColour: Colour,
  blend: number,
): Colour {
  const [lowerRed, lowerGreen, lowerBlue] = lowerColour
  const [upperRed, upperGreen, upperBlue] = upperColour
  const mixedRed = mixChannel(lowerRed, upperRed, blend)
  const mixedGreen = mixChannel(lowerGreen, upperGreen, blend)
  const mixedBlue = mixChannel(lowerBlue, upperBlue, blend)

  return [mixedRed, mixedGreen, mixedBlue]
}

function sunDirection(azimuth: number, elevation: number): Vector {
  const level = Math.cos(elevation)
  const across = Math.sin(azimuth) * level
  const upward = Math.sin(elevation)
  const away = -Math.cos(azimuth) * level

  return [across, upward, away]
}

function blendAmount(
  lowerHour: number,
  upperHour: number,
  hour: number,
): number {
  if (upperHour === lowerHour) {
    return 0
  }

  return (hour - lowerHour) / (upperHour - lowerHour)
}

function findBracket(hour: number): {
  readonly lowerRow: LightRow
  readonly upperRow: LightRow
} {
  let lowerRow: LightRow = FIRST_ROW
  for (const tableRow of LIGHT_ROWS) {
    if (tableRow.hour > hour) {
      const upperRow = tableRow
      const foundBracket = { lowerRow, upperRow }

      return foundBracket
    }

    lowerRow = tableRow
  }

  const upperRow = lowerRow
  const clampedBracket = { lowerRow, upperRow }

  return clampedBracket
}

export function dayLightAt(hour: number, azimuth: number): DayLight {
  const { lowerRow, upperRow } = findBracket(hour)
  const blend = blendAmount(lowerRow.hour, upperRow.hour, hour)
  const sunColour = mixColour(lowerRow.sunColour, upperRow.sunColour, blend)
  const shadeColour = mixColour(
    lowerRow.shadeColour,
    upperRow.shadeColour,
    blend,
  )
  const skyColour = mixColour(lowerRow.skyColour, upperRow.skyColour, blend)
  const hazeColour = mixColour(lowerRow.hazeColour, upperRow.hazeColour, blend)
  const night = mixChannel(lowerRow.night, upperRow.night, blend)
  const elevation = mixChannel(lowerRow.elevation, upperRow.elevation, blend)
  const towardsSun = sunDirection(azimuth, elevation)
  const light = {
    towardsSun,
    sunColour,
    shadeColour,
    skyColour,
    hazeColour,
    night,
  }

  return light
}

import type { Colour, DayLight, Vector } from '../contracts/relief.types.mjs'

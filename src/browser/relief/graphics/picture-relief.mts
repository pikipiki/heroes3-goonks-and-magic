import type { Field } from './picture-relief.types.mjs'
import type { PixelPicture } from '../contracts/graphics.types.mjs'

const COLOURS = 4
const ALPHA = 3
const FULL = 255
const MARGIN = 20
const REACH = 3
const GREY = { red: 0.3, green: 0.59, blue: 0.11 }
const SWELLINGS = [
  { radius: 2, height: 3 },
  { radius: 5, height: 7 },
  { radius: 11, height: 13 },
]
const DETAIL_RADIUS = 3
const DETAIL_SOFTNESS = 0.7
const DETAIL_HEIGHT = 9
const FINAL_SOFTNESS = 0.6
const HOLLOW_RADIUS = 5
const HOLLOW_STRENGTH = 0.13
const LEAST_HOLLOW = 0.25
const FACING = 1.15
const SMALLEST = 1e-3
const HALF = 0.5

function kernelOf(radius: number): Float32Array {
  const reach = Math.floor(radius * REACH) + 1
  const weights = Float32Array.from(
    { length: 2 * reach + 1 },
    (_empty, index) => Math.exp(-HALF * ((index - reach) / radius) ** 2),
  )
  const total = weights.reduce((current, weight) => current + weight, 0)

  return weights.map((weight) => weight / total)
}

function softenAlong(
  { width, height, values }: Field,
  kernel: Float32Array,
  step: number,
): Field {
  const reach = (kernel.length - 1) / 2
  const softened = new Float32Array(values.length)
  const limit = step === 1 ? width : height

  for (let index = 0; index < values.length; index += 1) {
    const place = step === 1 ? index % width : Math.floor(index / width)
    const first = Math.max(-reach, -place)
    const last = Math.min(reach, limit - 1 - place)
    let total = 0

    for (let offset = first; offset <= last; offset += 1) {
      const weight = Number(kernel[offset + reach])

      total += weight * Number(values[index + offset * step])
    }

    softened[index] = total
  }

  return { width, height, values: softened }
}

function soften(field: Field, radius: number): Field {
  const kernel = kernelOf(radius)

  return softenAlong(softenAlong(field, kernel, field.width), kernel, 1)
}

function combine(
  first: Field,
  second: Field,
  compute: (first: number, second: number) => number,
): Field {
  const values = first.values.map((value, index) =>
    compute(value, Number(second.values[index])),
  )

  return { ...first, values }
}

function multiply(first: number, second: number): number {
  return first * second
}

function softenInside(field: Field, shape: Field, radius: number): Field {
  const inside = soften(combine(field, shape, multiply), radius)

  return combine(
    inside,
    soften(shape, radius),
    (value, weight) => value / Math.max(weight, SMALLEST),
  )
}

function fieldOf(
  { width, height, pixels }: PixelPicture,
  read: (start: number) => number,
): Field {
  const wide = width + 2 * MARGIN
  const tall = height + 2 * MARGIN
  const values = new Float32Array(wide * tall)

  for (let index = 0; index < pixels.length / COLOURS; index += 1) {
    const rowIndex = Math.floor(index / width) + MARGIN
    const column = (index % width) + MARGIN

    values[rowIndex * wide + column] = read(index * COLOURS)
  }

  return { width: wide, height: tall, values }
}

function heightsOf(shape: Field, light: Field): Field {
  let heights: Field = {
    ...shape,
    values: new Float32Array(shape.values.length),
  }

  for (const { radius, height } of SWELLINGS) {
    heights = combine(heights, soften(shape, radius), (current, inside) => {
      const swelling = Math.max(0, (inside - HALF) * 2)

      return current + height * Math.min(1, swelling)
    })
  }

  const around = softenInside(light, shape, DETAIL_RADIUS)
  const detail = combine(
    combine(light, around, (value, mean) => value - mean),
    shape,
    multiply,
  )

  heights = combine(
    heights,
    soften(detail, DETAIL_SOFTNESS),
    (current, value) => current + value * DETAIL_HEIGHT,
  )

  return softenInside(heights, shape, FINAL_SOFTNESS)
}

function toColour(direction: number): number {
  return (direction * HALF + HALF) * FULL
}

export function reliefOf(picture: PixelPicture, force = 1): PixelPicture {
  const { width, height, pixels } = picture
  const shape = fieldOf(picture, (start) =>
    Number(pixels[start + ALPHA]) > 0 ? 1 : 0,
  )
  const light = fieldOf(picture, (start) => {
    const redPart = Number(pixels[start]) * GREY.red
    const green = Number(pixels[start + 1]) * GREY.green

    return (redPart + green + Number(pixels[start + 2]) * GREY.blue) / FULL
  })
  const heights = heightsOf(shape, light)
  const around = softenInside(heights, shape, HOLLOW_RADIUS)
  const relief = new Uint8Array(pixels.length)

  for (let index = 0; index < width * height; index += 1) {
    const rowIndex = Math.floor(index / width) + MARGIN
    const place = rowIndex * heights.width + (index % width) + MARGIN
    const before = Number(heights.values[place - 1])
    const after = Number(heights.values[place + 1])
    const above = Number(heights.values[place - heights.width])
    const below = Number(heights.values[place + heights.width])
    const middle = Number(heights.values[place])
    const across = ((before - after) * force) / 2
    const upward = ((below - above) * force) / 2
    const length = Math.hypot(across, upward, FACING)
    const depth = Math.max(0, Number(around.values[place]) - middle)
    const hollow = Math.max(LEAST_HOLLOW, 1 - depth * HOLLOW_STRENGTH)
    const start = index * COLOURS

    relief[start] = toColour(across / length)
    relief[start + 1] = toColour(upward / length)
    relief[start + 2] = hollow * FULL
    relief[start + ALPHA] = FULL
  }

  return { width, height, pixels: relief }
}

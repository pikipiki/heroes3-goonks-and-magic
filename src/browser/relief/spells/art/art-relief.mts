import type {
  ArtCell,
  ArtFrame,
  ArtStrip,
  PixelGrid,
} from './spell-art.types.mjs'

const CHANNELS = 4
const SWELL_REACH = 5
const SWELL_PASSES = 2
const FULL = 255
const LEAST_HEIGHT = 64
const EDGE_SHARE = 0.45

function gridOf(
  { width, height }: ArtStrip,
  frame: ArtFrame,
  margin: number,
): PixelGrid {
  const across = width + margin * 2
  const tall = height + margin * 2
  const pixels = new Uint8Array(across * tall)

  for (let down = 0; down < frame.height; down += 1) {
    const from = down * frame.width
    const line = frame.pixels.subarray(from, from + frame.width)
    const place = (down + frame.top + margin) * across + frame.left + margin

    pixels.set(line, place)
  }

  return { width: across, height: tall, pixels }
}

function spreadAlong(
  source: Float32Array,
  step: number,
  start: number,
  count: number,
  target: Float32Array,
): void {
  const window = SWELL_REACH * 2 + 1
  let total = 0

  for (let index = -SWELL_REACH; index < count; index += 1) {
    const entering = index + SWELL_REACH
    const leaving = index - SWELL_REACH - 1

    total += entering < count ? Number(source[start + entering * step]) : 0
    total -= leaving < 0 ? 0 : Number(source[start + leaving * step])

    if (index >= 0) {
      target[start + index * step] = total / window
    }
  }
}

function swellOf({ width, height, pixels }: PixelGrid): Float32Array {
  let current = Float32Array.from(pixels, (code) => Number(code > 0))
  let other = new Float32Array(current.length)

  for (let pass = 0; pass < SWELL_PASSES; pass += 1) {
    for (let down = 0; down < height; down += 1) {
      spreadAlong(current, 1, down * width, width, other)
    }

    for (let across = 0; across < width; across += 1) {
      spreadAlong(other, width, across, height, current)
    }
  }

  return current
}

function doubled({ width, height, pixels }: PixelGrid): PixelGrid {
  const wide = width * 2
  const tall = height * 2
  const large = new Uint8Array(wide * tall)

  for (let place = 0; place < pixels.length; place += 1) {
    const centre = Number(pixels[place])
    const above = pixels[place - width] ?? 0
    const below = pixels[place + width] ?? 0
    const before = pixels[place - 1] ?? 0
    const after = pixels[place + 1] ?? 0
    const isCorner = above !== below && before !== after
    const across = place % width
    const first = ((place - across) * 2 + across) * 2

    large.fill(centre, first, first + 2)
    large.fill(centre, first + wide, first + wide + 2)

    if (isCorner) {
      large[first] = before === above ? before : centre
      large[first + 1] = above === after ? after : centre
      large[first + wide] = before === below ? before : centre
      large[first + wide + 1] = below === after ? after : centre
    }
  }

  return { width: wide, height: tall, pixels: large }
}

function nearestColour({ width, pixels }: PixelGrid, place: number): number {
  return (
    pixels[place] ||
    pixels[place - 1] ||
    pixels[place + 1] ||
    pixels[place - width] ||
    pixels[place + width] ||
    0
  )
}

export function paintCell(
  strip: ArtStrip,
  frame: ArtFrame,
  margin: number,
  detail: number,
): ArtCell {
  const grid = gridOf(strip, frame, margin)
  const swell = swellOf(grid)
  const large = detail === 2 ? doubled(grid) : grid
  const { width, height, pixels } = large
  const bytes = new Uint8Array(pixels.length * CHANNELS)

  for (let place = 0; place < pixels.length; place += 1) {
    const colour = nearestColour(large, place) * (CHANNELS - 1)
    const across = place % width
    const down = (place - across) / width
    const sourceAcross = Math.floor(across / detail)
    const sourceDown = Math.floor(down / detail)
    const source = sourceDown * grid.width + sourceAcross
    const inner = Math.max(0, Number(swell[source]) - EDGE_SHARE)
    const rise = Math.sqrt(inner / (1 - EDGE_SHARE))
    const raised = LEAST_HEIGHT + (FULL - LEAST_HEIGHT) * rise
    const target = place * CHANNELS

    bytes[target] = Number(strip.palette[colour])
    bytes[target + 1] = Number(strip.palette[colour + 1])
    bytes[target + 2] = Number(strip.palette[colour + 2])
    bytes[target + CHANNELS - 1] = pixels[place] ? raised : 0
  }

  return { width, height, bytes }
}

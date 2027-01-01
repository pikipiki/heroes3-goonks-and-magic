import type { ArtFrame, ArtStrip } from './spell-art.types.mjs'

const WIDTH_PLACE = 4
const HEIGHT_PLACE = 8
const PALETTE_START = 16
const PALETTE_LENGTH = 768
const GROUP_START = PALETTE_START + PALETTE_LENGTH
const GROUP_HEADER = 16
const NAME_LENGTH = 13
const NUMBER_LENGTH = 4
const FRAME_HEADER = 32
const FORM_PLACE = 4
const FRAME_WIDTH_PLACE = 16
const FRAME_HEIGHT_PLACE = 20
const LEFT_PLACE = 24
const TOP_PLACE = 28
const PACKED_LINES = 1
const PLAIN_RUN = 255
const FIRST_COLOUR = 8
const NO_FRAME: ArtFrame = {
  left: 0,
  top: 0,
  width: 0,
  height: 0,
  pixels: new Uint8Array(0),
}

function viewOf(bytes: Uint8Array): DataView {
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
}

export function readStrip(bytes: Uint8Array): ArtStrip {
  const numbers = viewOf(bytes)
  const width = numbers.getUint32(WIDTH_PLACE, true)
  const height = numbers.getUint32(HEIGHT_PLACE, true)
  const count = numbers.getUint32(GROUP_START + NUMBER_LENGTH, true)
  const table = GROUP_START + GROUP_HEADER + count * NAME_LENGTH
  const palette = bytes.subarray(PALETTE_START, GROUP_START)
  const starts = Array.from({ length: count }, (_none, index) =>
    numbers.getUint32(table + index * NUMBER_LENGTH, true),
  )

  return { width, height, palette, starts, bytes }
}

function unpackLine(bytes: Uint8Array, start: number, line: Uint8Array): void {
  let source = start
  let filled = 0

  while (filled < line.length) {
    const code = Number(bytes[source])
    const length = Number(bytes[source + 1]) + 1
    const finish = Math.min(line.length, filled + length)

    source += 2

    if (code === PLAIN_RUN) {
      line.set(bytes.subarray(source, source + finish - filled), filled)
      source += length
    } else {
      line.fill(code < FIRST_COLOUR ? 0 : code, filled, finish)
    }

    filled = finish
  }
}

export function readFrame(
  { bytes, starts }: ArtStrip,
  index: number,
): ArtFrame {
  const numbers = viewOf(bytes)
  const start = starts[index]

  if (start === undefined) {
    return NO_FRAME
  }

  const width = numbers.getUint32(start + FRAME_WIDTH_PLACE, true)
  const height = numbers.getUint32(start + FRAME_HEIGHT_PLACE, true)
  const left = numbers.getInt32(start + LEFT_PLACE, true)
  const upper = numbers.getInt32(start + TOP_PLACE, true)
  const form = numbers.getUint32(start + FORM_PLACE, true)
  const pixels = new Uint8Array(width * height)
  const lines = start + FRAME_HEADER

  if (form === PACKED_LINES) {
    for (let down = 0; down < height; down += 1) {
      const place = numbers.getUint32(lines + down * NUMBER_LENGTH, true)
      const line = pixels.subarray(down * width, (down + 1) * width)

      unpackLine(bytes, lines + place, line)
    }
  }

  return { left, top: upper, width, height, pixels }
}

import type { PixelSize } from '../contracts/graphics.types.mjs'
import type { PictureArea } from '../contracts/relief.types.mjs'
import type { TownWindows } from '../contracts/town.types.mjs'
import type { OffscreenPen } from '../graphics/picture-loader.types.mjs'

const NUMBER_STEP = 0.618
const FULL = 255
const LOOKS = {
  glass: { force: 1, bars: 1 },
  opening: { force: 0.85, bars: 0 },
  gate: { force: 0.8, bars: 0.6 },
  lamp: { force: 1, bars: 0 },
}

export const WINDOW_DETAIL = 2

export function windowsSize({ width, height }: PixelSize): PixelSize {
  const detailedWidth = width * WINDOW_DETAIL
  const detailedHeight = height * WINDOW_DETAIL

  return { width: detailedWidth, height: detailedHeight }
}

function drawOutlines(
  brush: OffscreenPen,
  outlines: string,
  { force, bars }: (typeof LOOKS)['glass'],
): void {
  const windows = outlines.split('Z').filter((outline) => outline !== '')

  for (const [index, outline] of windows.entries()) {
    const number = (index * NUMBER_STEP) % 1
    const colours = [force, number, bars].map((share) => share * FULL)

    brush.fillStyle = `rgb(${colours.join(' ')})`
    brush.fill(new Path2D(`${outline}Z`))
  }
}

export function drawWindows(
  brush: OffscreenPen,
  area: PictureArea,
  windows: TownWindows,
): void {
  const left = area.x * WINDOW_DETAIL
  const upperEdge = area.y * WINDOW_DETAIL

  brush.setTransform(WINDOW_DETAIL, 0, 0, WINDOW_DETAIL, left, upperEdge)

  for (const kind of [
    'glass',
    'opening',
    'gate',
    'lamp',
  ] satisfies readonly (keyof TownWindows)[]) {
    const outlines = windows[kind]

    if (outlines) {
      drawOutlines(brush, outlines, LOOKS[kind])
    }
  }
}

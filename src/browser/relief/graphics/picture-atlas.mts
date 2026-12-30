import type { PixelPicture, PixelSize } from '../contracts/graphics.types.mjs'
import type { PictureArea } from '../contracts/relief.types.mjs'

const GAP = 4
const ROUNDING = 64
const COLOURS = 4
const ALPHA = 3

export interface AtlasPlan extends PixelSize {
  readonly areas: ReadonlyMap<string, PictureArea>
}

export function planAtlas(
  pictures: ReadonlyMap<string, PixelSize>,
  width: number,
): AtlasPlan {
  const tallestFirst = [...pictures].sort(
    ([, first], [, second]) => second.height - first.height,
  )
  const areas = new Map<string, PictureArea>()
  let left = 0
  let top = 0
  let rowHeight = 0

  for (const [name, picture] of tallestFirst) {
    const across = picture.width + 2 * GAP

    if (left + across > width) {
      left = 0
      top += rowHeight
      rowHeight = 0
    }

    const { width: areaWidth, height: areaHeight } = picture

    areas.set(name, {
      x: left + GAP,
      y: top + GAP,
      w: areaWidth,
      h: areaHeight,
    })
    left += across
    rowHeight = Math.max(rowHeight, areaHeight + 2 * GAP)
  }

  const height = Math.ceil((top + rowHeight) / ROUNDING) * ROUNDING

  return { width, height, areas }
}

function copyInto(
  atlas: PixelPicture,
  area: PictureArea,
  { pixels }: PixelPicture,
): void {
  const rowLength = area.w * COLOURS

  for (let row = 0; row < area.h; row += 1) {
    const start = row * rowLength
    const target = ((area.y + row) * atlas.width + area.x) * COLOURS

    atlas.pixels.set(pixels.subarray(start, start + rowLength), target)
  }
}

export function fillAtlas(
  { width, height, areas }: AtlasPlan,
  pictures: ReadonlyMap<string, PixelPicture>,
): PixelPicture {
  const pixels = new Uint8Array(width * height * COLOURS)
  const atlas = { width, height, pixels }

  for (const [name, picture] of pictures) {
    const area = areas.get(name)

    if (area) {
      copyInto(atlas, area, picture)
    }
  }

  return atlas
}

function spreadOnce({ width, pixels }: PixelPicture, known: Uint8Array): void {
  const before = known.slice()
  const neighbours = [-1, 1, -width, width]

  function average(index: number, colour: number): number | undefined {
    let total = 0
    let count = 0

    for (const step of neighbours) {
      if (before[index + step] === 1) {
        total += Number(pixels[(index + step) * COLOURS + colour])
        count += 1
      }
    }

    return count > 0 ? total / count : undefined
  }

  for (let index = 0; index < before.length; index += 1) {
    const red = before[index] === 0 ? average(index, 0) : undefined

    if (red !== undefined) {
      const start = index * COLOURS

      pixels[start] = red
      pixels[start + 1] = Number(average(index, 1))
      pixels[start + 2] = Number(average(index, 2))
      known[index] = 1
    }
  }
}

export function spreadColours(atlas: PixelPicture): void {
  const known = Uint8Array.from(
    { length: atlas.width * atlas.height },
    (_empty, index) => (atlas.pixels[index * COLOURS + ALPHA] ? 1 : 0),
  )

  for (let turn = 0; turn < GAP; turn += 1) {
    spreadOnce(atlas, known)
  }
}

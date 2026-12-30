import type { PixelPicture, PixelSize } from '../contracts/graphics.types.mjs'

const COLOURS = 4
const ALPHA = 3

export type OpenPen = (size: PixelSize) => OffscreenPen

export type OffscreenPen = Pick<
  CanvasRenderingContext2D,
  | 'canvas'
  | 'clearRect'
  | 'createLinearGradient'
  | 'drawImage'
  | 'fill'
  | 'fillStyle'
  | 'getImageData'
  | 'restore'
  | 'save'
  | 'setTransform'
>

export function openPen({ width, height }: PixelSize): OffscreenPen {
  const canvas = document.createElement('canvas')

  canvas.width = width
  canvas.height = height
  const pen = canvas.getContext('2d', { willReadFrequently: true })

  if (!pen) {
    throw new Error('The browser gave no drawing surface')
  }

  return pen
}

export function pixelsOf(pen: OffscreenPen): PixelPicture {
  const { width, height } = pen.canvas
  const { data: colours } = pen.getImageData(0, 0, width, height)

  return { width, height, pixels: new Uint8Array(colours.buffer) }
}

export async function loadBitmap(address: string): Promise<ImageBitmap> {
  const answer = await fetch(address)

  if (!answer.ok) {
    throw new Error(`Missing 3D picture: ${address}`)
  }

  return createImageBitmap(await answer.blob(), {
    colorSpaceConversion: 'none',
  })
}

export async function loadPixels(address: string): Promise<PixelPicture> {
  const bitmap = await loadBitmap(address)
  const pen = openPen(bitmap)

  pen.drawImage(bitmap, 0, 0)
  bitmap.close()

  return pixelsOf(pen)
}

export function withShape(
  { width, height, pixels }: PixelPicture,
  shape: PixelPicture,
): PixelPicture {
  const shaped = pixels.slice()
  const reduction = width / shape.width

  for (let index = 0; index < width * height; index += 1) {
    const column = Math.floor((index % width) / reduction)
    const row = Math.floor(Math.floor(index / width) / reduction)
    const place = (row * shape.width + column) * COLOURS

    shaped[index * COLOURS + ALPHA] = Number(shape.pixels[place])
  }

  return { width, height, pixels: shaped }
}

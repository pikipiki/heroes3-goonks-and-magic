import type { OffscreenPen } from './picture-loader.types.mjs'
import type { PixelSize } from '../contracts/graphics.types.mjs'

export function openPen({ width, height }: PixelSize): OffscreenPen {
  const canvas = document.createElement('canvas')

  canvas.width = width
  canvas.height = height
  const brush = canvas.getContext('2d')

  if (!brush) {
    throw new Error('The browser gave no drawing surface')
  }

  return brush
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

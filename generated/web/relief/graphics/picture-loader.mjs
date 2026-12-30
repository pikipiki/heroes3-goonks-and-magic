const COLOURS = 4
const ALPHA = 3
export function openPen({ width, height }) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const pen = canvas.getContext('2d', { willReadFrequently: true })
  if (!pen) {
    throw new Error('The browser gave no drawing surface')
  }
  return pen
}
export function pixelsOf(pen) {
  const { width, height } = pen.canvas
  const { data: colours } = pen.getImageData(0, 0, width, height)
  return { width, height, pixels: new Uint8Array(colours.buffer) }
}
export async function loadBitmap(address) {
  const answer = await fetch(address)
  if (!answer.ok) {
    throw new Error(`Missing 3D picture: ${address}`)
  }
  return createImageBitmap(await answer.blob(), {
    colorSpaceConversion: 'none',
  })
}
export async function loadPixels(address) {
  const bitmap = await loadBitmap(address)
  const pen = openPen(bitmap)
  pen.drawImage(bitmap, 0, 0)
  bitmap.close()
  return pixelsOf(pen)
}
export function withShape({ width, height, pixels }, shape) {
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

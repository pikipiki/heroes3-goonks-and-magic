const COLOURS = 4
const ALPHA = 3
export function openPen({ width, height }) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const brush = canvas.getContext('2d', { willReadFrequently: true })
  if (!brush) {
    throw new Error('The browser gave no drawing surface')
  }
  return brush
}
export function pixelsOf(brush) {
  const { width, height } = brush.canvas
  const { data: colours } = brush.getImageData(0, 0, width, height)
  const pixels = new Uint8Array(colours.buffer)
  return { width, height, pixels }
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
  const brush = openPen(bitmap)
  brush.drawImage(bitmap, 0, 0)
  bitmap.close()
  return pixelsOf(brush)
}
export function withShape({ width, height, pixels }, shape) {
  const shaped = pixels.slice()
  const reduction = width / shape.width
  for (let index = 0; index < width * height; index += 1) {
    const column = Math.floor((index % width) / reduction)
    const rowIndex = Math.floor(Math.floor(index / width) / reduction)
    const place = (rowIndex * shape.width + column) * COLOURS
    shaped[index * COLOURS + ALPHA] = Number(shape.pixels[place])
  }
  return { width, height, pixels: shaped }
}

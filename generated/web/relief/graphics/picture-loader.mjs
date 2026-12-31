export function openPen({ width, height }) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const brush = canvas.getContext('2d')
  if (!brush) {
    throw new Error('The browser gave no drawing surface')
  }
  return brush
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

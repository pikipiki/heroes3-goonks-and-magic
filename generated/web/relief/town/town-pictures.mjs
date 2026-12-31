import { loadBitmap, openPen } from '../graphics/picture-loader.mjs'
import { PICTURE_HEIGHT, PICTURE_WIDTH } from './town-space.mjs'
const FAR_SIZE = { width: 1024, height: 256 }
function loadOptional(address) {
  return address === undefined
    ? Promise.resolve(undefined)
    : loadBitmap(address)
}
function groundOf(portrait, backdrop) {
  if (!backdrop) {
    return portrait
  }
  const brush = openPen(portrait)
  brush.drawImage(portrait, 0, 0)
  brush.drawImage(backdrop, 0, 0)
  return brush.canvas
}
function upperPartOf(portrait) {
  const brush = openPen(FAR_SIZE)
  brush.drawImage(portrait, 0, 0, PICTURE_WIDTH, PICTURE_HEIGHT)
  return brush.canvas
}
export async function loadTownPictures(files) {
  const [
    portrait,
    land,
    farShape,
    sheet,
    shape,
    relief,
    windows,
    backdrop,
    distantView,
  ] = await Promise.all([
    loadBitmap(files.portrait),
    loadBitmap(files.land),
    loadBitmap(files.farShape),
    loadBitmap(files.buildings),
    loadBitmap(files.shape),
    loadBitmap(files.relief),
    loadBitmap(files.windows),
    loadOptional(files.backdrop),
    loadOptional(files.far),
  ])
  const ground = { picture: groundOf(portrait, backdrop), shape: land }
  const distant = {
    picture: distantView ?? upperPartOf(portrait),
    shape: farShape,
  }
  const buildings = { picture: sheet, shape }
  return { ground, far: distant, buildings, relief, windows }
}

import { loadBitmap } from '../graphics/picture-loader.mjs'
export async function loadTownPictures(files) {
  const [buildings, shape, relief, windows] = await Promise.all([
    loadBitmap(files.buildings),
    loadBitmap(files.shape),
    loadBitmap(files.relief),
    loadBitmap(files.windows),
  ])
  return { buildings, shape, relief, windows }
}

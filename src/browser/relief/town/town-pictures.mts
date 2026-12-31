import { loadBitmap } from '../graphics/picture-loader.mjs'
import type { TownFiles, TownPictures } from './town-pictures.types.mjs'

export async function loadTownPictures(
  files: TownFiles,
): Promise<TownPictures> {
  const [buildings, shape, relief, windows] = await Promise.all([
    loadBitmap(files.buildings),
    loadBitmap(files.shape),
    loadBitmap(files.relief),
    loadBitmap(files.windows),
  ])

  return { buildings, shape, relief, windows }
}

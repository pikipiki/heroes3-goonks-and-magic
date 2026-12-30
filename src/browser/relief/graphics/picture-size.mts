import type {
  PictureSizes,
  ScreenSize,
  SizedQuality,
} from '../contracts/graphics.types.mjs'

const LARGEST_DENSITY = { light: 2, high: 2.6 }
const LARGEST_SCENE = { light: 1_050_000, high: 2_700_000 }

export function pictureSizes(
  screen: ScreenSize,
  { quality, scale }: SizedQuality,
): PictureSizes {
  const density = Math.min(screen.density, LARGEST_DENSITY[quality])
  const width = Math.max(1, Math.round(screen.width * density))
  const height = Math.max(1, Math.round(screen.height * density))
  const share = Math.min(1, LARGEST_SCENE[quality] / (width * height))
  const reduction = Math.sqrt(share * scale)
  const canvas = { width, height }
  const scene = {
    width: Math.max(1, Math.round(width * reduction)),
    height: Math.max(1, Math.round(height * reduction)),
  }

  return { canvas, scene }
}

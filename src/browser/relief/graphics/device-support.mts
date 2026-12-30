import type { GraphicsAbilities } from '../contracts/graphics.types.mjs'

const SMALLEST_TEXTURE = 4096
const SMALLEST_TEXTURE_COUNT = 10

export function canShowRelief({
  largestTexture,
  sceneTextures,
}: GraphicsAbilities): boolean {
  const hasLargeTextures = largestTexture >= SMALLEST_TEXTURE

  return hasLargeTextures && sceneTextures >= SMALLEST_TEXTURE_COUNT
}

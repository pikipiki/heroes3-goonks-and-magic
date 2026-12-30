const SMALLEST_TEXTURE = 4096
const SMALLEST_TEXTURE_COUNT = 10
export function canShowRelief({ largestTexture, sceneTextures }) {
  const hasLargeTextures = largestTexture >= SMALLEST_TEXTURE
  return hasLargeTextures && sceneTextures >= SMALLEST_TEXTURE_COUNT
}

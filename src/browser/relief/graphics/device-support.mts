import type {
  GraphicsAbilities,
  ReliefObstacle,
} from '../contracts/graphics.types.mjs'

const SMALLEST_TEXTURE = 4096
const SMALLEST_TEXTURE_COUNT = 10

export function reliefObstacle(
  abilities: GraphicsAbilities,
): ReliefObstacle | undefined {
  if (!abilities.webgl) {
    return 'webgl'
  }

  const hasLargeTextures = abilities.largestTexture >= SMALLEST_TEXTURE
  const hasEnoughTextures = abilities.sceneTextures >= SMALLEST_TEXTURE_COUNT
  const isPowerful = hasLargeTextures && hasEnoughTextures

  return isPowerful ? undefined : 'memory'
}

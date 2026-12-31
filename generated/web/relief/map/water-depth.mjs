import { hasKind, TILE_KIND, WINDOW_TILES } from './map-space.mjs'
const { seen, water, river } = TILE_KIND
const NEIGHBOURS = [
  -WINDOW_TILES - 1,
  -WINDOW_TILES,
  1 - WINDOW_TILES,
  -1,
  1,
  WINDOW_TILES - 1,
  WINDOW_TILES,
  WINDOW_TILES + 1,
]
export const WATER_LEVELS = { river: 128, shore: 150, slope: 200, deep: 255 }
export function isSea(kinds) {
  return hasKind(kinds, seen) && hasKind(kinds, water)
}
function isOpen(kinds) {
  const isUnknown = kinds === undefined || !hasKind(kinds, seen)
  return isUnknown || hasKind(kinds, water) || hasKind(kinds, river)
}
function findOpenSea(tiles) {
  return Array.from(tiles, (kinds, index) => {
    const isSurrounded = NEIGHBOURS.every((step) => isOpen(tiles[index + step]))
    return isSurrounded && isSea(kinds)
  })
}
export function waterLevels(tiles) {
  const openSea = findOpenSea(tiles)
  function isFarFromLand(place) {
    const kinds = tiles[place]
    const isKnownSea = kinds !== undefined && isSea(kinds)
    return !isKnownSea || openSea[place] === true
  }
  function levelAt(kinds, index) {
    if (!isSea(kinds)) {
      return hasKind(kinds, river) ? WATER_LEVELS.river : 0
    }
    if (!openSea[index]) {
      return WATER_LEVELS.shore
    }
    const isDeep = NEIGHBOURS.every((step) => isFarFromLand(index + step))
    return isDeep ? WATER_LEVELS.deep : WATER_LEVELS.slope
  }
  return Uint8Array.from(tiles, levelAt)
}

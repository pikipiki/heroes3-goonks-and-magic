export const TILE = 32
export const CHUNK_TILES = 8
export const CHUNKS_ACROSS = 8
export const CHUNK_PIXELS = TILE * CHUNK_TILES
export const GROUND_PIXELS = CHUNK_PIXELS * CHUNKS_ACROSS
export const WINDOW_TILES = CHUNK_TILES * CHUNKS_ACROSS
export const CHUNKS_AT_ONCE = 6
export const THING = { flat: 1, hero: 2, active: 4, path: 8, creature: 16 }
export const TILE_KIND = {
  seen: 1,
  water: 2,
  river: 4,
  lava: 8,
  outOfRange: 16,
  exchange: 32,
}

export function slotOf(chunk: number): number {
  return ((chunk % CHUNKS_ACROSS) + CHUNKS_ACROSS) % CHUNKS_ACROSS
}

export function hasKind(kinds: number, wanted: number): boolean {
  return Math.floor(kinds / wanted) % 2 === 1
}

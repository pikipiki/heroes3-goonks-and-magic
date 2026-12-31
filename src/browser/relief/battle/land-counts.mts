import type { LandKind } from '../contracts/battle.types.mjs'
import type { PlantCounts } from '../nature/nature.types.mjs'

export const LAND_COUNTS: Readonly<Record<LandKind, PlantCounts>> = {
  grass: {
    oaks: 50,
    firs: 24,
    bushes: 34,
    boulders: 9,
    cliffs: 2,
    grass: 900,
  },
  dirt: {
    oaks: 42,
    bareOaks: 8,
    firs: 8,
    bushes: 28,
    boulders: 13,
    cliffs: 4,
    grass: 420,
  },
  sand: {
    palms: 28,
    cacti: 13,
    bushes: 9,
    boulders: 14,
    cliffs: 11,
    grass: 150,
  },
  snow: {
    firs: 66,
    bareOaks: 7,
    bushes: 8,
    boulders: 13,
    cliffs: 7,
    grass: 240,
  },
  swamp: {
    willows: 32,
    oaks: 22,
    bareOaks: 6,
    bushes: 20,
    boulders: 5,
    reeds: 260,
    grass: 620,
  },
  rough: {
    oaks: 28,
    bareOaks: 14,
    bushes: 30,
    boulders: 24,
    cliffs: 8,
    grass: 330,
  },
  cave: {
    boulders: 18,
    cliffs: 16,
    peaks: 44,
    crystals: 20,
    mushrooms: 13,
  },
  lava: { bareOaks: 32, boulders: 26, cliffs: 9, peaks: 18 },
}

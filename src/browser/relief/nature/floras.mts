import type { LandKind } from '../contracts/battle.types.mjs'
import type { Flora } from './nature.types.mjs'
import type { Colour } from '../contracts/relief.types.mjs'

const OAK_TRUNK: Colour = [0.66, 0.54, 0.42]
const MEADOW: Flora = {
  trunk: OAK_TRUNK,
  leaves: [
    [0.45, 0.58, 0.22],
    [0.38, 0.52, 0.2],
    [0.55, 0.6, 0.24],
    [0.72, 0.58, 0.22],
  ],
  needles: [0.3, 0.46, 0.28],
  palm: [0.5, 0.6, 0.26],
  cactus: [0.42, 0.56, 0.34],
  rock: [0.74, 0.7, 0.62],
  crystal: [0.42, 0.72, 0.95],
  cap: [0.75, 0.3, 0.34],
  grass: [0.5, 0.58, 0.2],
  reed: [0.55, 0.58, 0.3],
}

export const FLORAS: Readonly<Record<LandKind, Flora>> = {
  grass: MEADOW,
  dirt: {
    ...MEADOW,
    trunk: [0.62, 0.5, 0.4],
    leaves: [
      [0.74, 0.52, 0.2],
      [0.68, 0.42, 0.18],
      [0.6, 0.54, 0.24],
      [0.5, 0.5, 0.24],
    ],
    needles: [0.32, 0.42, 0.26],
    rock: [0.76, 0.64, 0.52],
    grass: [0.6, 0.5, 0.26],
  },
  sand: {
    ...MEADOW,
    trunk: [0.62, 0.5, 0.36],
    leaves: [[0.56, 0.56, 0.3]],
    rock: [0.95, 0.77, 0.56],
    grass: [0.78, 0.68, 0.38],
  },
  snow: {
    ...MEADOW,
    trunk: [0.58, 0.5, 0.46],
    leaves: [[0.45, 0.5, 0.44]],
    needles: [0.27, 0.42, 0.36],
    rock: [0.7, 0.74, 0.82],
    grass: [0.72, 0.76, 0.78],
  },
  swamp: {
    ...MEADOW,
    trunk: [0.52, 0.48, 0.36],
    leaves: [
      [0.36, 0.46, 0.24],
      [0.32, 0.42, 0.26],
    ],
    rock: [0.42, 0.46, 0.38],
    grass: [0.4, 0.48, 0.22],
  },
  rough: {
    ...MEADOW,
    trunk: [0.66, 0.56, 0.48],
    leaves: [
      [0.62, 0.54, 0.28],
      [0.68, 0.48, 0.24],
      [0.52, 0.52, 0.3],
    ],
    rock: [0.78, 0.74, 0.7],
    grass: [0.64, 0.58, 0.32],
  },
  cave: { ...MEADOW, leaves: [[0.4, 0.4, 0.3]], rock: [0.7, 0.5, 0.38] },
  lava: {
    ...MEADOW,
    trunk: [0.36, 0.3, 0.3],
    leaves: [[0.3, 0.25, 0.2]],
    rock: [0.42, 0.37, 0.39],
    crystal: [0.95, 0.35, 0.12],
  },
}

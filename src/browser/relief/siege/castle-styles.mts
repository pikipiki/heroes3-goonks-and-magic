import type { CastleName } from '../contracts/siege.types.mjs'
import type { CastleStyle } from './castle.types.mjs'

export const CASTLE_STYLES: Readonly<Record<CastleName, CastleStyle>> = {
  castle: {
    stone: [0.93, 0.85, 0.71],
    roof: [0.36, 0.46, 0.72],
    wood: [0.62, 0.48, 0.34],
    water: [0.1, 0.26, 0.38],
    spire: 1,
  },
  rampart: {
    stone: [0.72, 0.73, 0.62],
    roof: [0.46, 0.62, 0.3],
    wood: [0.6, 0.46, 0.3],
    water: [0.1, 0.3, 0.28],
    spire: 1.2,
  },
  tower: {
    stone: [0.86, 0.89, 0.95],
    roof: [0.36, 0.52, 0.84],
    wood: [0.62, 0.54, 0.48],
    water: [0.16, 0.34, 0.48],
    spire: 1.9,
  },
  inferno: {
    stone: [0.6, 0.4, 0.36],
    roof: [0.68, 0.24, 0.16],
    wood: [0.44, 0.3, 0.24],
    water: [0.95, 0.28, 0.04],
    spire: 1.35,
    isBurning: true,
  },
  necropolis: {
    stone: [0.6, 0.64, 0.62],
    roof: [0.38, 0.32, 0.5],
    wood: [0.42, 0.38, 0.34],
    water: [0.16, 0.24, 0.14],
    spire: 1.9,
  },
  dungeon: {
    stone: [0.66, 0.58, 0.62],
    roof: [0.62, 0.32, 0.52],
    wood: [0.52, 0.42, 0.36],
    water: [0.14, 0.16, 0.28],
    spire: 1.5,
  },
  stronghold: {
    stone: [0.76, 0.58, 0.4],
    roof: [0.76, 0.54, 0.3],
    wood: [0.7, 0.52, 0.34],
    water: [0.3, 0.24, 0.14],
    spire: 0.9,
    isWooden: true,
  },
  fortress: {
    stone: [0.66, 0.58, 0.42],
    roof: [0.72, 0.66, 0.4],
    wood: [0.6, 0.48, 0.32],
    water: [0.14, 0.26, 0.14],
    spire: 0.9,
    isWooden: true,
  },
  conflux: {
    stone: [0.84, 0.76, 0.88],
    roof: [0.42, 0.74, 0.88],
    wood: [0.64, 0.54, 0.54],
    water: [0.14, 0.42, 0.58],
    spire: 1.8,
  },
}

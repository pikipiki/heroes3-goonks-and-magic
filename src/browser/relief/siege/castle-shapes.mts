import { CASTLE_KEEPS } from './castle-keeps.mjs'
import type { CastleName } from '../contracts/siege.types.mjs'
import type { CastleShape, TowerForm } from './castle-shape.types.mjs'

const ROUND_KEEP: TowerForm = {
  slope: 0.96,
  crown: 'battlements',
  cap: 'none',
  capInk: 'stone',
  rise: 0,
}
const POINTED_STONE: TowerForm = {
  isSquare: true,
  slope: 1,
  crown: 'plain',
  cap: 'hip',
  capInk: 'stone',
  rise: 2.3,
}
const TIMBER_TOP: TowerForm = {
  isSquare: true,
  slope: 1,
  crown: 'timber',
  cap: 'none',
  capInk: 'timber',
  rise: 0,
}
const FOREST_HUT: TowerForm = {
  ...TIMBER_TOP,
  cap: 'hip',
  capInk: 'roof',
  rise: 1.1,
}
const WOOD_RIM: TowerForm = { ...ROUND_KEEP, crown: 'timber' }
const BLUE_SPIRE: TowerForm = {
  slope: 0.86,
  crown: 'plain',
  cap: 'spire',
  capInk: 'roof',
  rise: 4.6,
}
const DARK_SPIRE: TowerForm = { ...BLUE_SPIRE, slope: 0.96, rise: 2.9 }
const CLAWED: TowerForm = {
  slope: 0.96,
  crown: 'claws',
  cap: 'none',
  capInk: 'trim',
  rise: 0,
}
const CLAWED_BLOCK: TowerForm = { ...CLAWED, isSquare: true, slope: 1 }
const TAPERED: TowerForm = { ...CLAWED, slope: 0.7 }
const STONE_NEEDLE: TowerForm = {
  ...TAPERED,
  slope: 0.74,
  cap: 'spire',
  capInk: 'stone',
  rise: 2.6,
}
const FLAT_TOP: TowerForm = {
  isSquare: true,
  slope: 0.94,
  crown: 'battlements',
  cap: 'none',
  capInk: 'stone',
  rise: 0,
}
const TEMPLE_TOP: TowerForm = { ...FLAT_TOP, slope: 0.76 }
const TEAL_DOME: TowerForm = {
  slope: 0.94,
  crown: 'gallery',
  cap: 'dome',
  capInk: 'roof',
  rise: 1.9,
}
const GOLD_DOME: TowerForm = { ...TEAL_DOME, capInk: 'trim' }

export const CASTLE_SHAPES: Readonly<Record<CastleName, CastleShape>> = {
  castle: {
    forms: { tower: ROUND_KEEP, turret: POINTED_STONE, gate: FLAT_TOP },
    crest: 'merlons',
    moat: 'water',
    house: 'gable',
    keep: CASTLE_KEEPS.castle,
    great: { radius: 26, height: 222 },
    gate: { radius: 17, height: 118 },
  },
  rampart: {
    forms: { tower: TIMBER_TOP, turret: FOREST_HUT, gate: TIMBER_TOP },
    crest: 'timber',
    moat: 'brambles',
    house: 'hip',
    keep: CASTLE_KEEPS.rampart,
    great: { radius: 24, height: 112 },
    gate: { radius: 19, height: 128 },
  },
  tower: {
    forms: { tower: WOOD_RIM, turret: BLUE_SPIRE, gate: BLUE_SPIRE },
    crest: 'merlons',
    moat: 'none',
    house: 'spire',
    keep: CASTLE_KEEPS.tower,
    great: { radius: 25, height: 206 },
    gate: { radius: 14, height: 120 },
  },
  inferno: {
    forms: { tower: CLAWED, turret: CLAWED_BLOCK, gate: CLAWED_BLOCK },
    crest: 'claws',
    moat: 'water',
    house: 'terrace',
    keep: CASTLE_KEEPS.inferno,
    great: { radius: 27, height: 118 },
    gate: { radius: 18, height: 112 },
  },
  necropolis: {
    forms: { tower: ROUND_KEEP, turret: DARK_SPIRE, gate: DARK_SPIRE },
    crest: 'merlons',
    moat: 'bones',
    house: 'gable',
    keep: CASTLE_KEEPS.necropolis,
    great: { radius: 24, height: 158 },
    gate: { radius: 16, height: 122 },
  },
  dungeon: {
    forms: { tower: TAPERED, turret: STONE_NEEDLE, gate: TAPERED },
    crest: 'claws',
    moat: 'water',
    house: 'terrace',
    keep: CASTLE_KEEPS.dungeon,
    great: { radius: 34, height: 172 },
    gate: { radius: 21, height: 126 },
  },
  stronghold: {
    forms: { tower: FLAT_TOP, turret: TIMBER_TOP, gate: TIMBER_TOP },
    crest: 'timber',
    moat: 'stakes',
    house: 'terrace',
    keep: CASTLE_KEEPS.stronghold,
    great: { radius: 27, height: 138 },
    gate: { radius: 18, height: 112 },
  },
  fortress: {
    forms: { tower: FLAT_TOP, turret: TEMPLE_TOP, gate: TEMPLE_TOP },
    crest: 'merlons',
    moat: 'swamp',
    house: 'terrace',
    keep: CASTLE_KEEPS.fortress,
    great: { radius: 27, height: 84 },
    gate: { radius: 22, height: 112 },
  },
  conflux: {
    forms: { tower: CLAWED, turret: TEAL_DOME, gate: GOLD_DOME },
    crest: 'coping',
    moat: 'water',
    house: 'dome',
    keep: CASTLE_KEEPS.conflux,
    great: { radius: 19, height: 118 },
    gate: { radius: 18, height: 110 },
  },
}

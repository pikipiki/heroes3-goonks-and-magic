import type {
  BattleReading,
  BattleScreen,
  BattleSight,
  BattleTroop,
} from '../../../src/browser/relief/contracts/battle.types.mts'
import type { SiegeReading } from '../../../src/browser/relief/contracts/siege.types.mts'

export const PIKEMAN: BattleTroop = {
  name: '1',
  foot: { x: 102, y: 300 },
  area: { x: -20, y: -70, w: 40, h: 76 },
  tile: { x: 0, y: 0 },
}
export const GOBLIN: BattleTroop = {
  name: '2',
  foot: { x: 146, y: 300 },
  area: { x: -20, y: -70, w: 40, h: 76 },
  tile: { x: 128, y: 0 },
}
export const DRAGON: BattleTroop = {
  name: '3',
  foot: { x: 700, y: 480 },
  area: { x: -60, y: -90, w: 120, h: 96 },
  tile: { x: 256, y: 0 },
}

export const SIEGE: SiegeReading = {
  castle: 'castle',
  strengths: {
    keep: 2,
    lowerTower: 2,
    lowerWall: 2,
    belowGate: 2,
    aboveGate: 2,
    upperWall: 2,
    upperTower: 2,
    gate: 2,
  },
  hasMoat: true,
  isGateOpen: false,
}
const PICTURE_BYTES = 'data'

export const WHOLE: BattleSight = {
  x: 416,
  y: 330,
  width: 700,
  facing: 72,
  pitch: 41,
  turn: 0,
  tilt: 0,
}
export const SCREEN: BattleScreen = {
  width: 390,
  height: 656,
  windowWidth: 390,
  windowHeight: 844,
}

export function createPixels(
  width: number,
  height: number,
  paint: (across: number, down: number) => readonly number[],
): ImageData {
  const pixels = new Uint8ClampedArray(width * height * 4)

  for (let index = 0; index < width * height; index += 1) {
    const across = index % width
    const down = Math.floor(index / width)

    pixels.set(paint(across, down), index * 4)
  }

  const picture: ImageData = {
    width,
    height,
    [PICTURE_BYTES]: pixels,
    colorSpace: 'srgb',
  }

  return picture
}

function paintNothing(): readonly number[] {
  return [0, 0, 0, 0]
}

export function createReading(
  changes: Partial<BattleReading> = {},
): BattleReading {
  const picture = createPixels(8, 6, paintNothing)
  const live = { picture, version: 1 }
  const reading: BattleReading = {
    troops: [PIKEMAN, GOBLIN, DRAGON],
    kept: ['1'],
    isFilmed: false,
    weekday: 2,
    sight: WHOLE,
    screen: SCREEN,
    landscape: live,
    obstacles: live,
    marks: live,
    creatures: live,
    effects: undefined,
    effectPixels: undefined,
    spell: undefined,
    strike: undefined,
    siege: undefined,
    scenery: undefined,
    land: 'grass',
    ...changes,
  }

  return reading
}

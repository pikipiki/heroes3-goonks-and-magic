import type {
  BattleReading,
  BattleScreen,
  BattleSight,
  BattleTroop,
} from '../../../src/browser/relief/contracts/battle.types.mts'
import type { SiegeCell } from '../../../src/browser/relief/contracts/siege.types.mts'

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

export const SIEGE_CELLS: readonly SiegeCell[] = [
  { x: 586, y: 112, part: 6, strength: 2, isOpen: false },
  { x: 564, y: 154, part: 5, strength: 0, isOpen: true },
  { x: 520, y: 238, part: -2, strength: 2, isOpen: false },
  { x: 498, y: 280, part: 4, strength: 1, isOpen: false },
  { x: 476, y: 322, part: -3, strength: 2, isOpen: false },
  { x: 520, y: 322, part: 7, strength: 2, isOpen: false },
  { x: 498, y: 364, part: -2, strength: 2, isOpen: false },
  { x: 586, y: 532, part: 2, strength: 3, isOpen: false },
  { x: 630, y: 532, part: 1, strength: 2, isOpen: false },
]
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
    weekday: 2,
    sight: WHOLE,
    screen: SCREEN,
    landscape: live,
    obstacles: live,
    marks: live,
    creatures: live,
    effects: undefined,
    effectPixels: undefined,
    siege: undefined,
    scenery: undefined,
    land: 'grass',
    ...changes,
  }

  return reading
}

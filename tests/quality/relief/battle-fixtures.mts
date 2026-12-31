import type {
  BattleReading,
  BattleTroop,
} from '../../../src/browser/relief/contracts/battle.types.mts'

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
const PICTURE_BYTES = 'data'

export const WHOLE = { scale: 1, x: 0, y: 0 }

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
    zoom: WHOLE,
    landscape: live,
    obstacles: live,
    marks: live,
    creatures: live,
    effects: undefined,
    effectPixels: undefined,
    ...changes,
  }

  return reading
}

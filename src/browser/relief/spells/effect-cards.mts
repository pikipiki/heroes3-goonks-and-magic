import { FIELD } from '../battle/battle-space.mjs'
import type { ScreenPoint } from '../contracts/relief.types.mjs'
import type { BattleStrike } from '../contracts/spells.types.mjs'
import type { EffectBox } from './spells.types.mjs'

export const NUMBERS_PER_CARD = 8

const PIXEL_STEP = 4
const CHANNELS = 4
const SOLID = 40
const MARGIN = 6
const TARGET_BOX = { side: 84, above: 190, below: 34 }

export function effectBox(pixels: ImageData): EffectBox | undefined {
  const { width, height, data: bytes } = pixels
  let firstAcross = width
  let lastAcross = -1
  let firstDown = height
  let lastDown = -1

  for (let down = 0; down < height; down += PIXEL_STEP) {
    const line = down * width * CHANNELS + CHANNELS - 1

    for (let across = 0; across < width; across += PIXEL_STEP) {
      const solid = Number(bytes[line + across * CHANNELS])

      if (solid > SOLID) {
        firstAcross = Math.min(firstAcross, across)
        lastAcross = Math.max(lastAcross, across)
        firstDown = Math.min(firstDown, down)
        lastDown = down
      }
    }
  }

  if (lastAcross < 0) {
    return undefined
  }

  const wide = FIELD.w / width
  const tall = FIELD.h / height
  const fieldLeft = firstAcross * wide - MARGIN
  const fieldRight = lastAcross * wide + MARGIN
  const fieldTop = firstDown * tall - MARGIN
  const fieldBottom = lastDown * tall + MARGIN

  return {
    left: fieldLeft,
    right: fieldRight,
    top: fieldTop,
    bottom: fieldBottom,
  }
}

function footOnLine(
  middle: ScreenPoint,
  start: ScreenPoint,
  finish: ScreenPoint,
): ScreenPoint {
  const across = finish.x - start.x
  const away = finish.y - start.y
  const length = across * across + away * away || 1
  const along = (middle.x - start.x) * across + (middle.y - start.y) * away
  const share = Math.min(1, Math.max(0, along / length))
  const footAcross = start.x + across * share
  const footAway = start.y + away * share

  return { x: footAcross, y: footAway }
}

function cardNumbers(foot: ScreenPoint, frame: EffectBox): readonly number[] {
  const { left, right, top: ceiling, bottom } = frame
  const width = right - left
  const height = bottom - ceiling

  return [foot.x, foot.y, left - foot.x, foot.y - bottom, width, height, 0, 0]
}

function boxAround({ x: across, y: away }: ScreenPoint): EffectBox {
  const { side, above, below } = TARGET_BOX
  const left = across - side
  const right = across + side
  const ceiling = away - above
  const bottom = away + below

  return { left, right, top: ceiling, bottom }
}

export function effectCards(
  frame: EffectBox,
  strike: BattleStrike | undefined,
): Float32Array {
  const middle = {
    x: (frame.left + frame.right) / 2,
    y: (frame.top + frame.bottom) / 2,
  }
  const places = strike?.places ?? []
  const [finish] = places

  if (!finish) {
    return new Float32Array(
      cardNumbers({ x: middle.x, y: frame.bottom }, frame),
    )
  }

  if (places.length > 1) {
    const cards = places.map((place) => cardNumbers(place, boxAround(place)))

    return new Float32Array(cards.flat())
  }

  const foot = footOnLine(middle, strike?.start ?? finish, finish)

  return new Float32Array(cardNumbers(foot, frame))
}

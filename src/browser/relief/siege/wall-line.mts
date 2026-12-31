import { required } from '../../required-value.mjs'
import type { Vector } from '../contracts/relief.types.mjs'

const LINE: readonly (readonly [away: number, across: number])[] = [
  [-614, 1500],
  [-334, 1010],
  [-64, 700],
  [16, 640],
  [112, 596],
  [196, 548],
  [280, 514],
  [322, 504],
  [364, 508],
  [448, 542],
  [532, 592],
  [631, 645],
  [711, 705],
  [976, 1010],
  [1256, 1500],
]
const CUBIC = 3
const LAST_START = LINE.length - CUBIC
const SLOPE_STEP = 2

function knotAt(index: number): readonly [away: number, across: number] {
  return required(LINE[index], 'point of the wall')
}

export function wallAcross(away: number): number {
  let index = 1

  while (index < LAST_START && away > knotAt(index + 1)[0]) {
    index += 1
  }

  const [beforeAway, beforeAcross] = knotAt(index - 1)
  const [startAway, startAcross] = knotAt(index)
  const [finishAway, finishAcross] = knotAt(index + 1)
  const [afterAway, afterAcross] = knotAt(index + 2)
  const length = finishAway - startAway
  const share = Math.min(1, Math.max(0, (away - startAway) / length))
  const leaving =
    ((finishAcross - beforeAcross) / (finishAway - beforeAway)) * length
  const arriving =
    ((afterAcross - startAcross) / (afterAway - startAway)) * length
  const square = share * share
  const cube = square * share
  const towardsFinish = CUBIC * square - 2 * cube

  return (
    startAcross +
    (finishAcross - startAcross) * towardsFinish +
    leaving * (cube - 2 * square + share) +
    arriving * (cube - square)
  )
}

export function wallPoint(
  away: number,
  outward: number,
  height: number,
): Vector {
  const change = wallAcross(away + SLOPE_STEP) - wallAcross(away - SLOPE_STEP)
  const slope = change / (SLOPE_STEP * 2)
  const length = Math.hypot(1, slope)
  const across = wallAcross(away) - outward / length

  return [across, height, away + (outward * slope) / length]
}

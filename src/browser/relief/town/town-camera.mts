import type { CameraFrame, Vector } from '../contracts/relief.types.mjs'
import type { TownView } from '../contracts/town.types.mjs'
import {
  distanceAt,
  EYE_HEIGHT,
  HORIZON,
  PICTURE_HEIGHT,
} from './town-space.mjs'

const HALF_WIDTH = 498
const TURNING_FOOT = 760
const LEAN_ACROSS = 105
const LEAN_UPWARD = 70
const LEAN_LIMIT = 1.2

const PORTRAIT = { top: -150, bottom: PICTURE_HEIGHT, eye: 1, lean: 1 }
const LANDSCAPE = { top: -262, bottom: 1478, eye: 0.56, lean: 0.5 }

const RIGHT: Vector = [1, 0, 0]
const UPWARD: Vector = [0, 1, 0]
const FORWARD: Vector = [0, 0, 1]

function limitLean(lean: number): number {
  return Math.min(LEAN_LIMIT, Math.max(-LEAN_LIMIT, lean))
}

export function townCamera({ aspect, lean }: TownView): CameraFrame {
  const framing = aspect > 1 ? LANDSCAPE : PORTRAIT
  const bottom = HORIZON + (framing.bottom - HORIZON) * framing.eye
  const halfHeight = Math.max(HALF_WIDTH / aspect, (bottom - framing.top) / 2)
  const halfWidth = halfHeight * aspect
  const across = limitLean(lean.x) * LEAN_ACROSS * framing.lean
  const upward = limitLean(lean.y) * LEAN_UPWARD * framing.lean
  const nearness = EYE_HEIGHT / distanceAt(TURNING_FOOT)
  const middle = bottom - halfHeight + upward * nearness
  const place: Vector = [across, EYE_HEIGHT * framing.eye + upward, 0]
  const lens = { x: EYE_HEIGHT / halfWidth, y: EYE_HEIGHT / halfHeight }
  const shift = {
    x: (across * nearness) / halfWidth,
    y: (middle - HORIZON) / halfHeight,
  }

  return { place, right: RIGHT, upward: UPWARD, forward: FORWARD, lens, shift }
}

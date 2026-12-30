const DEGREES_PER_HALF_TURN = 180
const RADIANS_PER_DEGREE = Math.PI / DEGREES_PER_HALF_TURN
const REST_TAU = 20
const LEAN_TAU = 0.1
const PUSH_TAU = 0.35
const ACROSS_GAIN = 4.2
const ACROSS_REACH = 2.4
const TURN_GAIN = 3.4
const UPWARD_REACH = 1.5
const ACROSS_LIMIT = 2.6
const UPWARD_LIMIT = 1.6

export const START_TILT: TiltState = {
  gravity: undefined,
  rest: undefined,
  push: { x: 0, y: 0 },
  lean: { x: 0, y: 0 },
}

export function readGravity(
  beta: number | null,
  gamma: number | null,
): Vector | undefined {
  if (beta === null || gamma === null) {
    return undefined
  }

  const betaAngle = beta * RADIANS_PER_DEGREE
  const gammaAngle = gamma * RADIANS_PER_DEGREE
  const cosBeta = Math.cos(betaAngle)
  const sinGamma = Math.sin(gammaAngle)
  const cosGamma = Math.cos(gammaAngle)
  const across = cosBeta * sinGamma
  const upward = Math.sin(betaAngle)
  const away = cosBeta * cosGamma

  return [across, upward, away]
}

export function pushTilt(state: TiltState, push: ScreenPoint): TiltState {
  const across = state.push.x + push.x
  const upward = state.push.y + push.y
  const nextPush: ScreenPoint = { x: across, y: upward }

  return {
    gravity: state.gravity,
    rest: state.rest,
    push: nextPush,
    lean: state.lean,
  }
}

export function stepTilt(
  state: TiltState,
  reading: Vector | undefined,
  elapsed: number,
): TiltState {
  const gravity = reading ?? state.gravity
  let restResult: Vector | undefined = state.rest
  let rawTarget: ScreenPoint = { x: 0, y: 0 }

  if (gravity !== undefined) {
    const baseRest = state.rest ?? gravity
    const blend = 1 - Math.exp(-elapsed / REST_TAU)
    const updated = blendVector(baseRest, gravity, blend)
    restResult = updated
    rawTarget = leanTarget(gravity, updated)
  }

  const across = clampValue(rawTarget.x + state.push.x, ACROSS_LIMIT)
  const upward = clampValue(rawTarget.y + state.push.y, UPWARD_LIMIT)
  const target: ScreenPoint = { x: across, y: upward }
  const leanBlend = 1 - Math.exp(-elapsed / LEAN_TAU)
  const pushRate = Math.exp(-elapsed / PUSH_TAU)
  const nextLean = blendPoint(state.lean, target, leanBlend)
  const nextPush = scalePoint(state.push, pushRate)

  return {
    gravity: gravity,
    rest: restResult,
    push: nextPush,
    lean: nextLean,
  }
}

function blendVector(from: Vector, towards: Vector, amount: number): Vector {
  const [fromAcross, fromUpward, fromAway] = from
  const [towardsAcross, towardsUpward, towardsAway] = towards
  const across = fromAcross + (towardsAcross - fromAcross) * amount
  const upward = fromUpward + (towardsUpward - fromUpward) * amount
  const away = fromAway + (towardsAway - fromAway) * amount

  return [across, upward, away]
}

function leanTarget(gravity: Vector, rest: Vector): ScreenPoint {
  const offset = gravity[0] - rest[0]
  const across = Math.tanh(offset * ACROSS_GAIN) * ACROSS_REACH
  const gravityAngle = Math.atan2(gravity[1], gravity[2])
  const restAngle = Math.atan2(rest[1], rest[2])
  const difference = gravityAngle - restAngle
  const turn = Math.atan2(Math.sin(difference), Math.cos(difference))
  const upward = -Math.tanh(turn * TURN_GAIN) * UPWARD_REACH

  return { x: across, y: upward }
}

function blendPoint(
  from: ScreenPoint,
  towards: ScreenPoint,
  amount: number,
): ScreenPoint {
  const across = from.x + (towards.x - from.x) * amount
  const upward = from.y + (towards.y - from.y) * amount

  return { x: across, y: upward }
}

function scalePoint(point: ScreenPoint, rate: number): ScreenPoint {
  const across = point.x * rate
  const upward = point.y * rate

  return { x: across, y: upward }
}

function clampValue(value: number, limit: number): number {
  if (value > limit) {
    return limit
  }

  if (value < -limit) {
    return -limit
  }

  return value
}

import type { ScreenPoint, Vector } from '../contracts/relief.types.mjs'
import type { TiltState } from '../contracts/maths.types.mjs'

const HALF_TURN_DEGREES = 180
const DEGREE_TO_RADIAN = Math.PI / HALF_TURN_DEGREES

export function aimCamera(view: CameraView): CameraFrame {
  const yawRadians = view.yaw * DEGREE_TO_RADIAN
  const pitchRadians = view.pitch * DEGREE_TO_RADIAN
  const halfAngleRadians = view.halfAngle * DEGREE_TO_RADIAN
  const tangent = Math.tan(halfAngleRadians)
  const distance = view.width / (2 * tangent * view.aspect)
  const sinYaw = Math.sin(yawRadians)
  const cosYaw = Math.cos(yawRadians)
  const sinPitch = Math.sin(pitchRadians)
  const cosPitch = Math.cos(pitchRadians)
  const rightAcross = cosYaw
  const rightAway = sinYaw
  const forwardAcross = sinYaw * cosPitch
  const forwardUpward = -sinPitch
  const forwardAway = -cosYaw * cosPitch
  const upwardAcross = sinYaw * sinPitch
  const upwardVertical = cosPitch
  const upwardAway = -cosYaw * sinPitch
  const lensAcross = 1 / (tangent * view.aspect)
  const lensUpward = 1 / tangent
  const [targetAcross, targetUpward, targetAway] = view.target
  const offsetAcross = view.offset.x
  const offsetUpward = view.offset.y
  const headroomLift = distance * tangent * view.headroom
  const placeAcross =
    targetAcross -
    forwardAcross * distance +
    rightAcross * offsetAcross +
    upwardAcross * (offsetUpward + headroomLift)
  const placeUpward =
    targetUpward -
    forwardUpward * distance +
    upwardVertical * (offsetUpward + headroomLift)
  const placeAway =
    targetAway -
    forwardAway * distance +
    rightAway * offsetAcross +
    upwardAway * (offsetUpward + headroomLift)
  const shiftAcross = (offsetAcross / distance) * lensAcross + view.centre.x
  const shiftUpward = (offsetUpward / distance) * lensUpward + view.centre.y
  const place: Vector = [placeAcross, placeUpward, placeAway]
  const right: Vector = [rightAcross, 0, rightAway]
  const upward: Vector = [upwardAcross, upwardVertical, upwardAway]
  const forward: Vector = [forwardAcross, forwardUpward, forwardAway]
  const lens = { x: lensAcross, y: lensUpward }
  const shift = { x: shiftAcross, y: shiftUpward }
  const frame: CameraFrame = { place, right, upward, forward, lens, shift }

  return frame
}

import type { CameraFrame, Vector } from '../contracts/relief.types.mjs'
import type { CameraView } from '../contracts/maths.types.mjs'

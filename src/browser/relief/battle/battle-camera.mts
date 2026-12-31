import { aimCamera } from '../maths/camera.mjs'
import { projectPoint } from '../maths/projection.mjs'
import {
  FAR_ROW,
  FIELD_CENTRE,
  HALF_BREADTH,
  NEAR_ROW,
} from './battle-space.mjs'
import type { Framing } from './battle-drawing.types.mjs'
import type { BattleCameraView } from '../contracts/battle.types.mjs'
import type { CameraFrame, Vector } from '../contracts/relief.types.mjs'

const FIELD_TURN = 90
const PITCHES = { lowest: 34, highest: 68 }
const HALF_ANGLE = 18
const RADIANS = Math.PI / 180
const TANGENT = Math.tan(HALF_ANGLE * RADIANS)
const HEAD_ROOM = 100
const LEAN_ACROSS = 62
const LEAN_UPWARD = 34
const LEAN_LIMIT = 1.2
const FIELD_BOTTOM = 0.935
const FIELD_TOP = 0.1
const FITTING_STEPS = 9
const SCREEN_CENTRE = { x: 0, y: 0 }

const TARGET: Vector = [FIELD_CENTRE.x, 0, FIELD_CENTRE.y]
const NEAR_POINT: Vector = [NEAR_ROW, 0, FIELD_CENTRE.y]
const FAR_POINT: Vector = [FAR_ROW, HEAD_ROOM, FIELD_CENTRE.y]

function limitLean(lean: number): number {
  return Math.min(LEAN_LIMIT, Math.max(-LEAN_LIMIT, lean))
}

function frameOf(
  { pitch, width }: Pick<Framing, 'pitch' | 'width'>,
  aspect: number,
  offset = SCREEN_CENTRE,
): CameraFrame {
  return aimCamera({
    target: TARGET,
    width,
    yaw: FIELD_TURN,
    pitch,
    halfAngle: HALF_ANGLE,
    aspect,
    headroom: 0,
    offset,
    centre: SCREEN_CENTRE,
  })
}

function widthAt(pitch: number, aspect: number): number {
  const nearest = (FIELD_CENTRE.x - NEAR_ROW) * Math.cos(pitch * RADIANS)

  return 2 * (HALF_BREADTH + nearest * TANGENT * aspect)
}

function fieldSpan(framing: Omit<Framing, 'lift'>, aspect: number): number {
  const camera = frameOf(framing, aspect)

  return projectPoint(NEAR_POINT, camera).y - projectPoint(FAR_POINT, camera).y
}

export function frameField(aspect: number): Framing {
  const available = FIELD_BOTTOM - FIELD_TOP
  let { lowest, highest } = PITCHES

  for (let step = 0; step < FITTING_STEPS; step += 1) {
    const pitch = (lowest + highest) / 2
    const span = fieldSpan({ pitch, width: widthAt(pitch, aspect) }, aspect)

    if (span > available) {
      highest = pitch
    } else {
      lowest = pitch
    }
  }

  const pitch = lowest
  let width = widthAt(pitch, aspect)

  for (let step = 0; step < FITTING_STEPS; step += 1) {
    width *= Math.max(1, fieldSpan({ pitch, width }, aspect) / available)
  }

  const nearest = projectPoint(NEAR_POINT, frameOf({ pitch, width }, aspect))
  const lift = 2 * (nearest.y - FIELD_BOTTOM)

  return { pitch, width, lift }
}

let knownAspect = 0
let knownFraming: Framing = { pitch: 0, width: 0, lift: 0 }

function framingFor(aspect: number): Framing {
  if (aspect !== knownAspect) {
    knownAspect = aspect
    knownFraming = frameField(aspect)
  }

  return knownFraming
}

export function battleCamera({
  aspect,
  lean,
  zoom,
}: BattleCameraView): CameraFrame {
  const framing = framingFor(aspect)
  const offset = {
    x: limitLean(lean.x) * LEAN_ACROSS,
    y: limitLean(lean.y) * LEAN_UPWARD,
  }
  const camera = frameOf(framing, aspect, offset)
  const lens = {
    x: camera.lens.x * zoom.scale,
    y: camera.lens.y * zoom.scale,
  }
  const shift = {
    x: camera.shift.x * zoom.scale + zoom.x,
    y: (camera.shift.y + framing.lift) * zoom.scale + zoom.y,
  }

  return { ...camera, lens, shift }
}

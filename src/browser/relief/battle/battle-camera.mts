import { aimCamera } from '../maths/camera.mjs'
import { projectPoint } from '../maths/projection.mjs'
import { FIELD_CENTRE } from './battle-space.mjs'
import type { FieldSide, Framing } from './battle-drawing.types.mjs'
import type { BattleCameraView } from '../contracts/battle.types.mjs'
import type { CameraFrame, Vector } from '../contracts/relief.types.mjs'

const HALF_ANGLE = 18
const RADIANS = Math.PI / 180
const TANGENT = Math.tan(HALF_ANGLE * RADIANS)
const LEAN_LIMIT = 1.2
const FIELD_BOTTOM = 0.935
const FIELD_TOP = 0.1
const FITTING_STEPS = 9
const SCREEN_CENTRE = { x: 0, y: 0 }

const TARGET: Vector = [FIELD_CENTRE.x, 0, FIELD_CENTRE.y]
const TALL_FIELD: FieldSide = {
  turn: 90,
  pitches: { lowest: 34, highest: 68 },
  halfBreadth: 254,
  depth: 376,
  nearest: [24, 0, FIELD_CENTRE.y],
  farthest: [752, 100, FIELD_CENTRE.y],
  lean: { x: 62, y: 34 },
}
const WIDE_FIELD: FieldSide = {
  turn: 0,
  pitches: { lowest: 40, highest: 68 },
  halfBreadth: 392,
  depth: 246,
  nearest: [FIELD_CENTRE.x, 0, 558],
  farthest: [FIELD_CENTRE.x, 86, 112],
  lean: { x: 31, y: 17 },
}

function limitLean(lean: number): number {
  return Math.min(LEAN_LIMIT, Math.max(-LEAN_LIMIT, lean))
}

function frameOf(
  { pitch, width }: Pick<Framing, 'pitch' | 'width'>,
  aspect: number,
  { turn }: FieldSide,
  offset = SCREEN_CENTRE,
): CameraFrame {
  return aimCamera({
    target: TARGET,
    width,
    yaw: turn,
    pitch,
    halfAngle: HALF_ANGLE,
    aspect,
    headroom: 0,
    offset,
    centre: SCREEN_CENTRE,
  })
}

function widthAt(
  pitch: number,
  aspect: number,
  { depth, halfBreadth }: FieldSide,
): number {
  const nearest = depth * Math.cos(pitch * RADIANS)

  return 2 * (halfBreadth + nearest * TANGENT * aspect)
}

function fieldSpan(
  framing: Omit<Framing, 'lift'>,
  aspect: number,
  side: FieldSide,
): number {
  const camera = frameOf(framing, aspect, side)
  const nearest = projectPoint(side.nearest, camera)

  return nearest.y - projectPoint(side.farthest, camera).y
}

export function frameField(aspect: number, isWide = false): Framing {
  const side = isWide ? WIDE_FIELD : TALL_FIELD
  const available = FIELD_BOTTOM - FIELD_TOP
  let { lowest, highest } = side.pitches

  for (let step = 0; step < FITTING_STEPS; step += 1) {
    const pitch = (lowest + highest) / 2
    const width = widthAt(pitch, aspect, side)
    const span = fieldSpan({ pitch, width }, aspect, side)

    if (span > available) {
      highest = pitch
    } else {
      lowest = pitch
    }
  }

  const pitch = lowest
  let width = widthAt(pitch, aspect, side)

  for (let step = 0; step < FITTING_STEPS; step += 1) {
    width *= Math.max(1, fieldSpan({ pitch, width }, aspect, side) / available)
  }

  const nearest = projectPoint(
    side.nearest,
    frameOf({ pitch, width }, aspect, side),
  )
  const lift = 2 * (nearest.y - FIELD_BOTTOM)

  return { pitch, width, lift }
}

const framings = new Map<boolean, Framing & { readonly aspect: number }>()

function framingFor(aspect: number, isWide: boolean): Framing {
  const known = framings.get(isWide)

  if (known?.aspect === aspect) {
    return known
  }

  const framing = { ...frameField(aspect, isWide), aspect }

  framings.set(isWide, framing)

  return framing
}

export function battleCamera({
  aspect,
  lean,
  zoom,
  isWide,
}: BattleCameraView): CameraFrame {
  const side = isWide ? WIDE_FIELD : TALL_FIELD
  const framing = framingFor(aspect, isWide)
  const offset = {
    x: limitLean(lean.x) * side.lean.x,
    y: limitLean(lean.y) * side.lean.y,
  }
  const camera = frameOf(framing, aspect, side, offset)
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

import { aimCamera } from '../maths/camera.mjs'
import { projectPoint } from '../maths/projection.mjs'
import { FIELD_CENTRE } from './battle-space.mjs'
import type { FieldSide, FieldSpan, Framing } from './battle-drawing.types.mjs'
import type {
  BattleCameraView,
  BattleSight,
} from '../contracts/battle.types.mjs'
import type { CameraFrame, Vector } from '../contracts/relief.types.mjs'

const LEAN_LIMIT = 1.2
const FIELD_BOTTOM = 0.945
const FITTING_STEPS = 12
const FIRST_WIDTH = 500
const SCREEN_CENTRE = { x: 0, y: 0 }
const WHOLE_FIELD: BattleSight = {
  ...FIELD_CENTRE,
  scale: 1,
  turn: 0,
  tilt: 0,
}
const PITCHES = { lowest: 14, highest: 84 }
const FAR_TROOP = 90
const CORNERS: readonly Vector[] = [
  [14, 0, 86],
  [14, 0, 566],
  [718, FAR_TROOP, 86],
  [718, FAR_TROOP, 566],
]
const TALL_FIELD: FieldSide = {
  turn: 76,
  halfAngle: 27,
  pitches: { lowest: 24, highest: 68 },
  upper: 0.42,
  breadth: 0.97,
  corners: CORNERS,
  lean: { x: 62, y: 34 },
}
const TALL_SIEGE: FieldSide = {
  ...TALL_FIELD,
  turn: 90,
  upper: 0.33,
  corners: [
    [14, 0, 86],
    [14, 0, 566],
    [792, FAR_TROOP, 180],
    [792, FAR_TROOP, 444],
  ],
}
const WIDE_FIELD: FieldSide = {
  turn: 0,
  halfAngle: 18,
  pitches: { lowest: 40, highest: 68 },
  upper: 0.1,
  breadth: 0.97,
  corners: [
    [4, 0, 558],
    [796, 0, 558],
    [4, 86, 112],
    [796, 86, 112],
  ],
  lean: { x: 31, y: 17 },
}

function limitLean(lean: number): number {
  return Math.min(LEAN_LIMIT, Math.max(-LEAN_LIMIT, lean))
}

function frameOf(
  { pitch, width }: Pick<Framing, 'pitch' | 'width'>,
  aspect: number,
  { turn, halfAngle }: FieldSide,
  offset = SCREEN_CENTRE,
  sight = WHOLE_FIELD,
): CameraFrame {
  const target: Vector = [sight.x, 0, sight.y]
  const facing = turn + sight.turn
  const wantedPitch = pitch + sight.tilt
  const heldPitch = Math.max(PITCHES.lowest, wantedPitch)

  return aimCamera({
    target,
    width: width / sight.scale,
    yaw: facing,
    pitch: Math.min(PITCHES.highest, heldPitch),
    halfAngle,
    aspect,
    headroom: 0,
    offset,
    centre: SCREEN_CENTRE,
  })
}

function spanOf(
  framing: Pick<Framing, 'pitch' | 'width'>,
  aspect: number,
  side: FieldSide,
): FieldSpan {
  const camera = frameOf(framing, aspect, side)
  const places = side.corners.map((corner) => projectPoint(corner, camera))
  const acrossPlaces = places.map((place) => place.x)
  const downPlaces = places.map((place) => place.y)
  const left = Math.min(...acrossPlaces)
  const right = Math.max(...acrossPlaces)
  const upper = Math.min(...downPlaces)
  const lower = Math.max(...downPlaces)

  return { left, right, upper, lower }
}

function widthAt(pitch: number, aspect: number, side: FieldSide): number {
  let width = FIRST_WIDTH

  for (let step = 0; step < FITTING_STEPS; step += 1) {
    const { left, right } = spanOf({ pitch, width }, aspect, side)

    width *= (right - left) / side.breadth
  }

  return width
}

export function frameField(aspect: number, side: FieldSide): Framing {
  const available = FIELD_BOTTOM - side.upper
  let { lowest, highest } = side.pitches

  function heightOf(framing: Pick<Framing, 'pitch' | 'width'>): number {
    const { upper, lower } = spanOf(framing, aspect, side)

    return lower - upper
  }

  for (let step = 0; step < FITTING_STEPS; step += 1) {
    const pitch = (lowest + highest) / 2
    const width = widthAt(pitch, aspect, side)

    if (heightOf({ pitch, width }) > available) {
      highest = pitch
    } else {
      lowest = pitch
    }
  }

  const pitch = lowest
  let width = widthAt(pitch, aspect, side)

  for (let step = 0; step < FITTING_STEPS; step += 1) {
    width *= Math.max(1, heightOf({ pitch, width }) / available)
  }

  const { left, right, lower } = spanOf({ pitch, width }, aspect, side)
  const lift = 2 * (lower - FIELD_BOTTOM)
  const slide = 1 - left - right

  return { pitch, width, lift, slide }
}

const framings = new Map<FieldSide, Framing & { readonly aspect: number }>()

function framingFor(aspect: number, side: FieldSide): Framing {
  const known = framings.get(side)

  if (known?.aspect === aspect) {
    return known
  }

  const framing = { ...frameField(aspect, side), aspect }

  framings.set(side, framing)

  return framing
}

export function fieldSide(isWide: boolean, isSiege: boolean): FieldSide {
  if (isWide) {
    return WIDE_FIELD
  }

  return isSiege ? TALL_SIEGE : TALL_FIELD
}

export function battleCamera({
  aspect,
  lean,
  sight,
  isWide,
  isSiege,
}: BattleCameraView): CameraFrame {
  const side = fieldSide(isWide, isSiege)
  const framing = framingFor(aspect, side)
  const offset = {
    x: (limitLean(lean.x) * side.lean.x) / sight.scale,
    y: (limitLean(lean.y) * side.lean.y) / sight.scale,
  }
  const camera = frameOf(framing, aspect, side, offset, sight)
  const shift = {
    x: camera.shift.x + framing.slide,
    y: camera.shift.y + framing.lift,
  }

  return { ...camera, shift }
}

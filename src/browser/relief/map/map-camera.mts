import { aimCamera } from '../maths/camera.mjs'
import type { MapTilt } from '../contracts/map.types.mjs'
import type { CameraFrame } from '../contracts/relief.types.mjs'
import type { MapCameraView, MapPitch } from './map-camera.types.mjs'

const HALF_ANGLE = 18
const PITCHES = { upright: 51, wide: 68 }
const TILTS: Readonly<Record<MapTilt, number>> = {
  low: 0,
  middle: 10,
  high: 20,
}
const STEEPEST = 80
const RISE = 9
const RISE_SPEED = 2.4
const LEAST_SPAN = 120
const LARGEST_SPAN = 1100
const SCREEN_CENTRE = { x: 0, y: 0 }

export function mapCamera({
  centre,
  span,
  aspect,
  pitch,
}: MapCameraView): CameraFrame {
  const width = Math.min(LARGEST_SPAN, Math.max(LEAST_SPAN, span))

  return aimCamera({
    target: [centre.x, 0, centre.y],
    width,
    yaw: 0,
    pitch,
    halfAngle: HALF_ANGLE,
    aspect,
    headroom: 0,
    offset: SCREEN_CENTRE,
    centre: SCREEN_CENTRE,
  })
}

export function createMapPitch(): MapPitch {
  let pitch: number | undefined

  return ({ isWide, isHidden, tilt, elapsed }) => {
    const base = isWide ? PITCHES.wide : PITCHES.upright
    const rest = base + TILTS[tilt]
    const target = Math.min(STEEPEST, isHidden ? rest + RISE : rest)
    const share = 1 - Math.exp(-elapsed * RISE_SPEED)
    const before = pitch ?? target

    pitch = before + (target - before) * share

    return pitch
  }
}

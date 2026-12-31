import { aimCamera } from '../maths/camera.mjs'
import type { BattleCameraView } from '../contracts/battle.types.mjs'
import type { CameraFrame, Vector } from '../contracts/relief.types.mjs'

const HALF_ANGLE = 27
const HALF_TURN_DEGREES = 180
const DEGREE_TO_RADIAN = Math.PI / HALF_TURN_DEGREES
const WINDOW_TANGENT = Math.tan(HALF_ANGLE * DEGREE_TO_RADIAN)
const TARGET_HEIGHT = 26
const HEADROOM = 0.16
const PITCHES = { lowest: 12, highest: 74 }
const NARROW_WINDOW = 0.6
const WIDE = { facing: 0.45, open: 1.75, siege: 1.5, lean: 0.5 }
const LEAN_LIMIT = 1.2
const LEAN_SHARE = { x: 0.12, y: 0.065 }
const SCREEN_CENTRE = { x: 0, y: 0 }

function within(value: number, lowest: number, highest: number): number {
  return Math.min(highest, Math.max(lowest, value))
}

function mixed(broadness: number, wide: number): number {
  return 1 + (wide - 1) * broadness
}

export function battleCamera({
  screen,
  lean,
  sight,
  isSiege,
}: BattleCameraView): CameraFrame {
  const { width, height, windowWidth, windowHeight } = screen
  const windowAspect = windowWidth / windowHeight
  const broadness = within(windowAspect - NARROW_WINDOW, 0, 1)
  const share = height / windowHeight
  const target: Vector = [sight.x, TARGET_HEIGHT, sight.y]
  const breadth =
    sight.width * mixed(broadness, isSiege ? WIDE.siege : WIDE.open)
  const leaning = breadth * mixed(broadness, WIDE.lean)
  const facing = sight.facing * mixed(broadness, WIDE.facing)
  const offset = {
    x: within(lean.x, -LEAN_LIMIT, LEAN_LIMIT) * LEAN_SHARE.x * leaning,
    y: within(lean.y, -LEAN_LIMIT, LEAN_LIMIT) * LEAN_SHARE.y * leaning,
  }
  const radians = Math.atan(WINDOW_TANGENT * share)

  return aimCamera({
    target,
    width: breadth,
    yaw: facing + sight.turn,
    pitch: within(sight.pitch + sight.tilt, PITCHES.lowest, PITCHES.highest),
    halfAngle: radians / DEGREE_TO_RADIAN,
    aspect: width / height,
    headroom: HEADROOM / share,
    offset,
    centre: SCREEN_CENTRE,
  })
}

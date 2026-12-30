import type {
  CameraFrame,
  ScreenPoint,
  Vector,
} from '../contracts/relief.types.mjs'
import type { ProjectedPoint } from '../contracts/maths.types.mjs'
const HALF = 0.5
const MINIMUM_DROP = -0.02

function dotProduct(first: Vector, second: Vector): number {
  return first[0] * second[0] + first[1] * second[1] + first[2] * second[2]
}

function subtract(point: Vector, place: Vector): Vector {
  const across = point[0] - place[0]
  const upward = point[1] - place[1]
  const away = point[2] - place[2]

  return [across, upward, away]
}

export function projectPoint(
  point: Vector,
  camera: CameraFrame,
): ProjectedPoint {
  const offset = subtract(point, camera.place)
  const distance = dotProduct(camera.forward, offset)
  const across = dotProduct(camera.right, offset)
  const rise = dotProduct(camera.upward, offset)
  const acrossScaled = (across * camera.lens.x) / distance
  const acrossShifted = acrossScaled + camera.shift.x
  const screenX = acrossShifted / 2 + HALF
  const riseScaled = (rise * camera.lens.y) / distance
  const riseShifted = riseScaled + camera.shift.y
  const screenY = HALF - riseShifted / 2

  return { x: screenX, y: screenY, distance }
}

export function groundAt(
  point: ScreenPoint,
  camera: CameraFrame,
): Vector | undefined {
  const acrossRay = (point.x * 2 - 1 - camera.shift.x) / camera.lens.x
  const riseRay = (1 - point.y * 2 - camera.shift.y) / camera.lens.y
  const acrossPart = camera.right[0] * acrossRay
  const risePart = camera.upward[0] * riseRay
  const rayAcross = camera.forward[0] + acrossPart + risePart
  const acrossUp = camera.right[1] * acrossRay
  const riseUp = camera.upward[1] * riseRay
  const rayUpward = camera.forward[1] + acrossUp + riseUp
  const acrossAway = camera.right[2] * acrossRay
  const riseAway = camera.upward[2] * riseRay
  const rayAway = camera.forward[2] + acrossAway + riseAway

  if (rayUpward > MINIMUM_DROP) {
    return undefined
  }

  const reach = -camera.place[1] / rayUpward
  const acrossGround = camera.place[0] + rayAcross * reach
  const awayGround = camera.place[2] + rayAway * reach

  return [acrossGround, 0, awayGround]
}

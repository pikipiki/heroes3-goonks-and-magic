import { groundAt, projectPoint } from '../maths/projection.mjs'
import { FIELD_CENTRE } from './battle-space.mjs'
import { hidingTroops, troopBox } from './battle-troops.mjs'
import type {
  BattleArea,
  BattlePlacement,
  BattleTroop,
  PlacedReading,
} from '../contracts/battle.types.mjs'
import type { PixelSize } from '../contracts/graphics.types.mjs'
import type {
  CameraFrame,
  ScreenPoint,
  Vector,
} from '../contracts/relief.types.mjs'

const CENTRE: Vector = [FIELD_CENTRE.x, 0, FIELD_CENTRE.y]
const SCREEN_CENTRE: ScreenPoint = { x: 0.5, y: 0.5 }
const SCALES = { lowest: 0.55, highest: 1.25 }
const OUTSIDE: ScreenPoint = { x: -10_000, y: -10_000 }

function distanceTo(troop: BattleTroop, camera: CameraFrame): number {
  return troopBox(troop, camera).distance
}

export function placeBattle(
  camera: CameraFrame,
  { troops, kept, isFilmed }: PlacedReading,
  { width, height }: PixelSize,
): BattlePlacement {
  const seen = groundAt(SCREEN_CENTRE, camera) ?? CENTRE
  const { distance: centreDistance } = projectPoint(seen, camera)
  const wanted = (camera.lens.x * width) / (2 * centreDistance)
  const hiding = hidingTroops(troops, kept, camera)
  const scale = Math.min(SCALES.highest, Math.max(SCALES.lowest, wanted))

  function project(point: ScreenPoint): ScreenPoint {
    const place = projectPoint([point.x, 0, point.y], camera)
    const across = place.x * width
    const down = place.y * height

    return { x: across, y: down }
  }

  function unproject(point: ScreenPoint): ScreenPoint {
    const share = { x: point.x / width, y: point.y / height }
    const ground = groundAt(share, camera)

    if (!ground) {
      return OUTSIDE
    }

    const [across, , away] = ground

    return { x: across, y: away }
  }

  function areaOf(troop: BattleTroop): BattleArea {
    const shape = troopBox(troop, camera)
    const { name } = troop
    const isHidden = isFilmed && hiding.has(troop)
    const left = shape.left * width
    const right = shape.right * width
    const upper = shape.top * height
    const bottom = shape.bottom * height

    return { name, isHidden, left, right, top: upper, bottom }
  }

  const nearestLast = [...troops].sort(
    (first, second) => distanceTo(second, camera) - distanceTo(first, camera),
  )
  const areas = nearestLast.map(areaOf)

  return { scale, left: 0, top: 0, project, unproject, areas }
}

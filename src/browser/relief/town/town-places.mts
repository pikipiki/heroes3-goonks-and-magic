import type { PictureArea } from '../contracts/relief.types.mjs'
import type {
  NamedBuilding,
  PlacedTargets,
  TargetBox,
  TownItem,
  TownPlacedTarget,
  TownScenery,
} from '../contracts/town.types.mjs'
import { projectPoint } from '../maths/projection.mjs'
import { townCamera } from './town-camera.mjs'
import { byDistance, placeBuilding, pointOn } from './town-plan.mjs'

const SMALLEST_TARGET = 44
const LABEL_HEIGHT = 14
const LABEL_MARGIN = 6
const STILL = { x: 0, y: 0 }

interface PlacedLabel {
  readonly left: number
  readonly top: number
  readonly width: number
}

function limit(place: number, most: number): number {
  return Math.max(0, Math.min(most, place))
}

function boxOf(
  building: TownItem,
  { width, height }: PlacedTargets,
): TargetBox {
  const camera = townCamera({ aspect: width / height, lean: STILL })
  const corner = projectPoint(pointOn(building, { x: 0, y: 1 }), camera)
  const opposite = projectPoint(pointOn(building, { x: 1, y: 0 }), camera)
  const shownWidth = (opposite.x - corner.x) * width
  const shownHeight = (opposite.y - corner.y) * height
  const across = Math.max(SMALLEST_TARGET, shownWidth)
  const down = Math.max(SMALLEST_TARGET, shownHeight)
  const left = corner.x * width + (shownWidth - across) / 2
  const top = corner.y * height + (shownHeight - down) / 2

  return {
    x: limit(left, width - across),
    y: limit(top, height - down),
    w: across,
    h: down,
  }
}

function overlaps(first: PlacedLabel, second: PlacedLabel): boolean {
  const isBeside =
    first.left >= second.left + second.width ||
    second.left >= first.left + first.width

  return !isBeside && Math.abs(first.top - second.top) < LABEL_HEIGHT
}

function placeLabel(
  label: PlacedLabel,
  others: readonly PlacedLabel[],
): PlacedLabel {
  const blocking = others.find((other) => overlaps(label, other))

  if (blocking === undefined || label.top < LABEL_HEIGHT) {
    return label
  }

  return placeLabel({ ...label, top: blocking.top - LABEL_HEIGHT }, others)
}

export function placeTargets<Building extends NamedBuilding>(
  buildings: readonly Building[],
  size: PlacedTargets,
  scenery: TownScenery,
  areas: ReadonlyMap<string, PictureArea>,
): readonly (Building & TownPlacedTarget)[] {
  const labels: PlacedLabel[] = []
  const placed = buildings.flatMap((building) => {
    const shown = placeBuilding(building, scenery, areas)

    return shown ? [{ building, shown }] : []
  })

  placed.sort((first, second) => byDistance(first.shown, second.shown))

  return placed.map(({ building, shown }) => {
    const hit = boxOf(shown, size)
    const labelWidth = size.measure(building.label) + LABEL_MARGIN
    const middle = hit.x + (hit.w - labelWidth) / 2
    const label = placeLabel(
      {
        left: limit(middle, size.width - labelWidth),
        top: hit.y + hit.h - LABEL_HEIGHT,
        width: labelWidth,
      },
      labels,
    )

    labels.push(label)

    return {
      ...building,
      hit,
      labelLines: [building.label],
      labelHeight: LABEL_HEIGHT,
      labelWidth,
      labelLeft: label.left - hit.x,
      labelTop: label.top - hit.y,
    }
  })
}

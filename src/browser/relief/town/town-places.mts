import { projectPoint } from '../maths/projection.mjs'
import { townCamera } from './town-camera.mjs'
import { byDistance, placeBuilding, pointOn } from './town-plan.mjs'
import type { PlacedLabel } from './town-places.types.mjs'
import type { PictureArea } from '../contracts/relief.types.mjs'
import type {
  NamedBuilding,
  PlacedTargets,
  TargetBox,
  TownItem,
  TownPlacedTarget,
  TownScenery,
} from '../contracts/town.types.mjs'

const SMALLEST_TARGET = 44
const LABEL_HEIGHT = 14
const LABEL_MARGIN = 6
const STILL = { x: 0, y: 0 }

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
  const upperEdge = corner.y * height + (shownHeight - down) / 2

  const shownLeft = limit(left, width - across)
  const shownTop = limit(upperEdge, height - down)

  return { x: shownLeft, y: shownTop, w: across, h: down }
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
    const touchBox = boxOf(shown, size)
    const labelWidth = size.measure(building.label) + LABEL_MARGIN
    const middle = touchBox.x + (touchBox.w - labelWidth) / 2
    const label = placeLabel(
      {
        left: limit(middle, size.width - labelWidth),
        top: touchBox.y + touchBox.h - LABEL_HEIGHT,
        width: labelWidth,
      },
      labels,
    )

    labels.push(label)

    const labelLines = [building.label]
    const labelLeft = label.left - touchBox.x
    const labelTop = label.top - touchBox.y

    return {
      ...building,
      hit: touchBox,
      labelLines,
      labelHeight: LABEL_HEIGHT,
      labelWidth,
      labelLeft,
      labelTop,
    }
  })
}

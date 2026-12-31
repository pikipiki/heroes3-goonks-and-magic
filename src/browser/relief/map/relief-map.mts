import { openReliefScreen } from '../graphics/relief-screen.mjs'
import { createMapPainter } from './map-painter.mjs'
import { mapGroundAt, pickMapPlace } from './map-picking.mjs'
import type {
  PixelSize,
  ReliefGraphics,
  ReliefPainter,
} from '../contracts/graphics.types.mjs'
import type {
  MapView,
  ReliefMap,
  ReliefMapOptions,
} from '../contracts/map.types.mjs'
import type { ScreenPoint } from '../contracts/relief.types.mjs'
import type { MapPicture } from './map-painter.types.mjs'

function shareOf(
  point: ScreenPoint,
  { width, height }: PixelSize,
): ScreenPoint {
  const across = point.x / width
  const down = point.y / height

  return { x: across, y: down }
}

export function openReliefMap({
  host,
  quality,
  start,
  read,
  onShown,
  onLeave,
}: ReliefMapOptions): ReliefMap | undefined {
  let picture: MapPicture | undefined

  function onPicture(next: MapPicture): void {
    picture = next
  }

  function prepare(graphics: ReliefGraphics): Promise<ReliefPainter> {
    const painter = createMapPainter(graphics, { read, onPicture })

    start()

    return Promise.resolve(painter)
  }

  function view(): MapView {
    return picture?.view ?? 'loading'
  }

  function centre(): ScreenPoint | undefined {
    return picture?.centre
  }

  function pick(point: ScreenPoint, size: PixelSize): ScreenPoint | undefined {
    if (!picture) {
      return undefined
    }

    const { camera, standing, opacities } = picture

    return pickMapPlace(shareOf(point, size), camera, standing, opacities)
  }

  function ground(
    point: ScreenPoint,
    size: PixelSize,
  ): ScreenPoint | undefined {
    return picture && mapGroundAt(shareOf(point, size), picture.camera)
  }

  const session = openReliefScreen({
    host,
    quality,
    onShown,
    onLeave,
    prepare,
  })

  if (!session) {
    return undefined
  }

  const { isReady, wake, rest, close } = session

  return { view, centre, pick, ground, isReady, wake, rest, close }
}
